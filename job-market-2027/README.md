# Software job postings lab

This lab checks the job-market numbers used in the 2026 job market article. It
needs Node.js 18 or later and no dependencies.

```bash
node analyze.mjs           # analyze the snapshot in data/
node analyze.mjs --fetch   # download fresh data, then analyze
```

Data: Indeed Hiring Lab job postings index, published at
github.com/hiring-lab/job_postings_tracker under CC BY 4.0. Each value is
seasonally adjusted postings as a 7-day trailing average, with February 1, 2020
set to 100. The snapshot keeps only the Software Development rows of the sector
file. The `.sha256` files record the hash of each full upstream file and the
download time.

Output goes to `results/results-<latest data date>.json`.

What this measures: job postings on Indeed in the United States. It does not
measure hires, layoffs, pay, or other countries. Sectors are Indeed's own
grouping by normalized job title.
