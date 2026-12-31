# Integration retry collision lab

This deterministic simulation compares retry arrival concentration for no
jitter, full jitter, equal jitter, and decorrelated jitter. It does not issue
network requests or model provider recovery.

## Run

```bash
npm test
```

Tested on 2026-10-14 with Node.js 24.19.0 on Linux x64. Each of five seeded
runs schedules five retries for 10,000 clients. Exponential delays use a 500 ms
base and 8,000 ms cap. Counts are grouped into 100 ms bins.

The command first tests the TypeScript response classifier and `Retry-After`
parser in `retry-policy.ts`. The simulation then records the busiest bin, the number of occupied bins, and the
p95 time of the fifth retry. The seeded generator makes the output reproducible.
This measures scheduling concentration only. It excludes timer precision,
network latency, event-loop delay, server capacity, request duration, retry
budgets, and success responses that would stop later attempts.
