# Blog labs

Reproducible experiments behind the articles on [waleedbukhari.com/blog](https://waleedbukhari.com/blog).

Every number in an article that comes from a lab can be recomputed here. Each lab has its own README with the data source, license, commands and limits.

| Lab | Article | Data |
| --- | --- | --- |
| [job-market-2026](job-market-2026) | [Surviving the 2026 Software Engineering Job Market: What the Data Says](https://waleedbukhari.com/blog/software-engineer-job-market-2026-data) | Indeed Hiring Lab job postings index (CC BY 4.0) |
| [frontend-backend-2026](frontend-backend-2026) | [Frontend vs Backend for 2027: What 30,903 Developers Report](https://waleedbukhari.com/blog/frontend-vs-backend-2026-data-and-ai-roadmap) | Stack Overflow Developer Survey 2026 (ODbL 1.0) |
| [ai-engineer-roadmap-2027](ai-engineer-roadmap-2027) | [AI Engineer Roadmap 2027: Eight Stages With a Checkpoint for Each](https://waleedbukhari.com/blog/ai-engineer-roadmap-2027) | Stack Overflow Developer Survey 2026 (ODbL 1.0) |

## Run a lab

Node.js 18 or later. No dependencies.

```bash
cd job-market-2026
node analyze.mjs            # uses the saved data snapshot
node analyze.mjs --fetch    # downloads fresh data first
```

## Licenses

- Code: MIT (see LICENSE).
- Data keeps its original license, stated in each lab's README:
  - Indeed Hiring Lab data: CC BY 4.0, Indeed Hiring Lab.
  - Stack Overflow Developer Survey data: Open Database License (ODbL 1.0). The extract in `frontend-backend-2026/data` is a derived database shared under ODbL 1.0.

## Found a mistake?

Open an issue with the lab, the number, and what you expected. Corrections are welcome and will be noted in the article.
