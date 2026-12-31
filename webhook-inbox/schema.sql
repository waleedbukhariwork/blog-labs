CREATE TABLE webhook_receipts (
  provider text NOT NULL,
  event_id text NOT NULL,
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  received_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  processed_at timestamptz,
  PRIMARY KEY (provider, event_id)
);

CREATE TABLE account_credits (
  provider text NOT NULL,
  event_id text NOT NULL,
  account_id text NOT NULL,
  amount_cents bigint NOT NULL CHECK (amount_cents > 0),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (provider, event_id),
  FOREIGN KEY (provider, event_id)
    REFERENCES webhook_receipts (provider, event_id)
);
