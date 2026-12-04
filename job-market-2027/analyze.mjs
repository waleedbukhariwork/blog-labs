#!/usr/bin/env node
// Reproduce the job-market numbers from Indeed Hiring Lab's public data (CC BY 4.0).
// Usage:
//   node analyze.mjs           # use the snapshot in ./data
//   node analyze.mjs --fetch   # download fresh data first, then analyze
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const base = "https://raw.githubusercontent.com/hiring-lab/job_postings_tracker/master/US";
const files = { sector: "job_postings_by_sector_US.csv", aggregate: "aggregate_job_postings_US.csv" };

async function fetchAll() {
  for (const [key, name] of Object.entries(files)) {
    const res = await fetch(`${base}/${name}`);
    if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
    const text = await res.text();
    // Keep the snapshot small: Software Development rows only for the sector file.
    const kept = key === "sector"
      ? text.split("\n").filter((l, i) => i === 0 || l.includes(",Software Development")).join("\n")
      : text;
    fs.writeFileSync(path.join(here, "data", name), kept);
    fs.writeFileSync(path.join(here, "data", `${name}.sha256`),
      `${crypto.createHash("sha256").update(text).digest("hex")}  full upstream file, downloaded ${new Date().toISOString()}\n`);
  }
}

function load(name, valueCol, filter) {
  const [head, ...rows] = fs.readFileSync(path.join(here, "data", name), "utf8").trim().split("\n");
  const cols = head.split(",");
  return rows.map((r) => Object.fromEntries(r.split(",").map((v, i) => [cols[i], v])))
    .filter(filter)
    .map((r) => ({ date: r.date, value: Number(r[valueCol]) }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function describe(series) {
  const latest = series.at(-1);
  const yearAgoDate = new Date(latest.date);
  yearAgoDate.setUTCFullYear(yearAgoDate.getUTCFullYear() - 1);
  const ya = yearAgoDate.toISOString().slice(0, 10);
  const yearAgo = [...series].reverse().find((p) => p.date <= ya);
  const since2022 = series.filter((p) => p.date >= "2022-01-01");
  const peak = series.reduce((m, p) => (p.value > m.value ? p : m));
  const low = since2022.reduce((m, p) => (p.value < m.value ? p : m));
  const pct = (a, b) => +(((a - b) / b) * 100).toFixed(1);
  return {
    latest,
    vsFeb2020Pct: +(latest.value - 100).toFixed(1),
    yearAgo,
    vsYearAgoPct: pct(latest.value, yearAgo.value),
    peak,
    lowSince2022: low,
    latestVsLowPct: pct(latest.value, low.value),
    latestVsPeakPct: pct(latest.value, peak.value),
  };
}

if (process.argv.includes("--fetch")) await fetchAll();

const softwareSeries = load(files.sector, "indeed_job_postings_index",
  (r) => r.display_name === "Software Development" && r.variable === "total postings");
const allSeries = load(files.aggregate, "indeed_job_postings_index_SA",
  (r) => r.variable === "total postings");
const software = describe(softwareSeries);
const all = describe(allSeries);
const relative = +(software.latest.value / all.latest.value).toFixed(3);

const result = {
  generatedAt: new Date().toISOString(),
  node: process.version,
  platform: `${process.platform} ${process.arch}`,
  source: "Indeed Hiring Lab, github.com/hiring-lab/job_postings_tracker (CC BY 4.0). Index: seasonally adjusted, 7-day trailing average, Feb 1 2020 = 100.",
  softwareDevelopment: software,
  allUSPostings: all,
  softwareRelativeToAll: { today: relative, feb2020: 1, note: "software index / all-postings index; below 1 means software lags the overall market vs Feb 2020" },
};

fs.mkdirSync(path.join(here, "results"), { recursive: true });
const out = path.join(here, "results", `results-${software.latest.date}.json`);
fs.writeFileSync(out, `${JSON.stringify(result, null, 2)}\n`);
// Weekly points (every 7th day) for charts and banners.
const weekly = (series) => series.filter((_, i) => i % 7 === 0 || i === series.length - 1).map((p) => [p.date, p.value]);
fs.writeFileSync(path.join(here, "results", `series-${software.latest.date}.json`), `${JSON.stringify({
  source: result.source,
  baseline: { date: "2020-02-01", value: 100 },
  series: [
    { label: "US Software Development postings", role: "signal", points: weekly(softwareSeries) },
    { label: "All US postings", role: "struct", points: weekly(allSeries) },
  ],
})}\n`);
console.log(JSON.stringify(result, null, 2));
console.log(`\nSaved ${path.relative(process.cwd(), out)}`);
