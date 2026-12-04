# Frontend vs back-end lab (Stack Overflow Developer Survey 2026)

Computes the role mix, median pay by role and experience band, AI use, AI trust,
and how developers check AI answers. Needs Node.js 18 or later and no dependencies.

```bash
node analyze.mjs                          # use data/extract.csv
node --max-old-space-size=4096 analyze.mjs --from=survey_results_public.csv   # rebuild extract from the full file
```

Full file: StackExchange/Survey on GitHub, `packages/archive/2026/survey_results_public.csv`.
Data: Stack Overflow Developer Survey 2026, licensed under the Open Database
License (ODbL 1.0); contents under DbCL 1.0. `data/extract.csv` is a derived
database (12 columns) and is shared under ODbL 1.0 with this attribution.

Population: respondents who create code as the primary part of their job and are
employed or self-employed. Pay uses Stack Overflow's `ConvertedCompYearly`
(yearly USD). Medians only; cells with fewer than 100 responses are not quoted.

Limits: self-selected survey of Stack Overflow users; global medians mix
countries; roles are self-reported.
