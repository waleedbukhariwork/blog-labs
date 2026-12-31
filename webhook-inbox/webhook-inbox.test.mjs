import assert from "node:assert/strict";
import { test } from "node:test";
import pg from "pg";

const { Pool } = pg;
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("Set DATABASE_URL to an empty PostgreSQL database");
}

const pool = new Pool({ connectionString, max: 24 });

async function applyEvent({ provider, id, type, accountId, amountCents }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const receipt = await client.query(
      `INSERT INTO webhook_receipts (provider, event_id, event_type, payload)
       VALUES ($1, $2, $3, $4::jsonb)
       ON CONFLICT (provider, event_id) DO NOTHING
       RETURNING event_id`,
      [provider, id, type, JSON.stringify({ accountId, amountCents })],
    );

    if (receipt.rowCount === 0) {
      await client.query("ROLLBACK");
      return "duplicate";
    }

    await client.query(
      `INSERT INTO account_credits
         (provider, event_id, account_id, amount_cents)
       VALUES ($1, $2, $3, $4)`,
      [provider, id, accountId, amountCents],
    );
    await client.query(
      `UPDATE webhook_receipts
       SET processed_at = clock_timestamp()
       WHERE provider = $1 AND event_id = $2`,
      [provider, id],
    );
    await client.query("COMMIT");
    return "applied";
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

test.before(async () => {
  await pool.query("TRUNCATE account_credits, webhook_receipts");
});

test.after(async () => {
  await pool.end();
});

test("twenty concurrent deliveries commit one receipt and one effect", async () => {
  const event = {
    provider: "test-provider",
    id: "evt-concurrent-1",
    type: "account.credited",
    accountId: "acct-7",
    amountCents: 500,
  };

  const results = await Promise.all(
    Array.from({ length: 20 }, () => applyEvent(event)),
  );

  assert.equal(results.filter((value) => value === "applied").length, 1);
  assert.equal(results.filter((value) => value === "duplicate").length, 19);

  const counts = await pool.query(
    `SELECT
       (SELECT count(*)::int FROM webhook_receipts) AS receipts,
       (SELECT count(*)::int FROM account_credits) AS effects`,
  );
  assert.deepEqual(counts.rows[0], { receipts: 1, effects: 1 });
});

test("a rolled-back receipt does not suppress the retry", async () => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `INSERT INTO webhook_receipts (provider, event_id, event_type, payload)
       VALUES ('test-provider', 'evt-rollback-1', 'account.credited', '{}')`,
    );
    await client.query("ROLLBACK");
  } finally {
    client.release();
  }

  const result = await applyEvent({
    provider: "test-provider",
    id: "evt-rollback-1",
    type: "account.credited",
    accountId: "acct-8",
    amountCents: 700,
  });
  assert.equal(result, "applied");
});
