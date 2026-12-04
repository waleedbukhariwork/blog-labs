# AI engineer roadmap lab (Stack Overflow Developer Survey 2026)

Compares people in AI roles ("AI/ML engineer" and "Developer, AI apps or
physical AI") with other professional developers: years of experience,
languages, databases, use of AI agents, agent and eval tools, and pay.
Needs Node.js 18 or later and no dependencies.

```bash
node analyze.mjs
node --max-old-space-size=4096 analyze.mjs --from=survey_results_public.csv
```

Data: Stack Overflow Developer Survey 2026 (ODbL 1.0; contents DbCL 1.0).
`data/extract.csv` is a 14-column derived database shared under ODbL 1.0.

Limits: self-selected survey; roles are self-reported; tool questions have no
"None" option, so tool shares are lower bounds; pay cells under 100 responses
are not quoted.
