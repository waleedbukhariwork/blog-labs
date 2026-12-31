# Blog labs

Reproducible experiments behind the articles on [waleedbukhari.com/blog](https://waleedbukhari.com/blog).

Every number in an article that comes from a lab can be recomputed here. Each lab has its own README with the data source, license, commands and limits.

| Lab | Article | Data |
| --- | --- | --- |
| [job-market-2027](job-market-2027) | [Surviving the Software Engineering Job Market Going Into 2027: What the Data Says](https://waleedbukhari.com/blog/software-engineer-job-market-2027) | Indeed Hiring Lab job postings index (CC BY 4.0) |
| [frontend-backend-2027](frontend-backend-2027) | [Frontend vs Backend for 2027: What 30,903 Developers Report](https://waleedbukhari.com/blog/frontend-vs-backend-2027) | Stack Overflow Developer Survey 2026 (ODbL 1.0) |
| [ai-engineer-roadmap-2027](ai-engineer-roadmap-2027) | [AI Engineer Roadmap 2027: Eight Stages With a Checkpoint for Each](https://waleedbukhari.com/blog/ai-engineer-roadmap-2027) | Stack Overflow Developer Survey 2026 (ODbL 1.0) |
| [node-latency](node-latency) | [Diagnosing Slow Node.js APIs: Event Loop, Database, and p95](https://waleedbukhari.com/blog/diagnosing-slow-nodejs-apis) | Synthetic, created by the lab |
| [webhook-inbox](webhook-inbox) | [Webhook Retries Without Duplicate Side Effects in Node.js](https://waleedbukhari.com/blog/webhook-retries-without-duplicate-side-effects) | Synthetic, created by the lab |
| [integration-retry](integration-retry) | [Reliable Third-Party Integrations: Timeouts, Backoff, and Reconciliation](https://waleedbukhari.com/blog/reliable-third-party-integrations) | Synthetic, created by the lab |
| [postgres-migration-lock](postgres-migration-lock) | [PostgreSQL Schema Migrations for SaaS Without Downtime](https://waleedbukhari.com/blog/postgresql-schema-migrations-without-downtime) | Synthetic, created by the lab |

## Run a lab

Each lab's README has its commands. What you need:

- `job-market-2027`, `frontend-backend-2027`, `ai-engineer-roadmap-2027`: Node.js 18 or later. No dependencies.
- `node-latency`, `integration-retry`: Node.js 24. No dependencies.
- `webhook-inbox`: Node.js 24, `npm install`, and an empty PostgreSQL 16 or 17 database.
- `postgres-migration-lock`: Bash, `psql`, and an empty PostgreSQL 16 or 17 database.

For example:

```bash
cd job-market-2027
node analyze.mjs            # uses the saved data snapshot
node analyze.mjs --fetch    # downloads fresh data first
```

## Licenses

- Code: MIT (see LICENSE).
- Data keeps its original license, stated in each lab's README:
  - Indeed Hiring Lab data: CC BY 4.0, Indeed Hiring Lab.
  - Stack Overflow Developer Survey data: Open Database License (ODbL 1.0). The extract in `frontend-backend-2027/data` is a derived database shared under ODbL 1.0.

## Found a mistake?

Open an issue with the lab, the number, and what you expected. Corrections are welcome and will be noted in the article.
