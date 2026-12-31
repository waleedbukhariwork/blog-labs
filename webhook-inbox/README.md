# Webhook inbox concurrency lab

This small lab checks the transaction boundary used in the webhook article. It
requires Node.js 24 and PostgreSQL 16 or 17. Run it against an empty disposable
database.

```bash
npm install
psql "$DATABASE_URL" -f schema.sql
npm test
```

The test submits one event through 20 concurrent database connections and
asserts that one receipt and one business effect commit. A second test rolls
back a receipt before retrying, which verifies that an uncommitted claim does
not suppress later work.

This is a correctness experiment, not a throughput benchmark. It does not test
network loss, PostgreSQL failover, provider behavior, or an external side
effect.
