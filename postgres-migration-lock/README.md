# PostgreSQL migration lock lab

This correctness lab shows that a metadata-only `ALTER TABLE` can be dangerous
while it waits for its lock. A transaction holds `ACCESS SHARE`; an `ALTER TABLE`
queues for `ACCESS EXCLUSIVE`; a later reader then times out behind the queued
DDL. The migration uses `lock_timeout` to leave the queue, then succeeds after
the blocker exits.

Requirements: Bash, `psql`, and PostgreSQL 16 or 17. Use an empty disposable
database.

```bash
chmod +x run.sh
DATABASE_URL=postgresql:///migration_lab ./run.sh
```

The script creates 100,000 synthetic rows. It uses two concurrent sessions plus
the observer session. The sleep calls create a deterministic lock window; they
do not model production transaction duration or migration performance.
