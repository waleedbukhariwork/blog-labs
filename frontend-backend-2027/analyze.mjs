#!/usr/bin/env node
// Frontend vs back-end vs full-stack in the Stack Overflow Developer Survey 2026.
// Data: survey.stackoverflow.co, licensed ODbL 1.0 (contents DbCL 1.0).
//
// Usage:
//   node analyze.mjs                       # use data/extract.csv (columns this lab needs)
//   node analyze.mjs --from=<full csv>     # rebuild the extract from the full public CSV, then analyze
// Full CSV: https://media.githubusercontent.com/media/StackExchange/Survey/main/packages/archive/2026/survey_results_public.csv
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const COLS = ["ResponseId", "CodeMain", "Employment", "Role", "WorkExp", "Country", "ConvertedCompYearly",
  "AISelect", "AITrust", "AIWorkNext", "LearnAI", "JobSat"];
const ROLES = { "Developer, back-end": "back-end", "Developer, front-end": "front-end", "Developer, full-stack": "full-stack" };

// Streaming-friendly parser: calls onRow for each record instead of keeping them all.
function parseCsv(text, onRow) {
  const rows = []; let row = []; let field = ""; let q = false;
  const emit = (r) => (onRow ? onRow(r) : rows.push(r));
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; } else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field.replace(/\r$/, "")); emit(row); row = []; field = ""; }
    else field += c;
  }
  if (field || row.length) { row.push(field); emit(row); }
  return rows;
}
const toCsv = (rows) => rows.map((r) => r.map((v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(",")).join("\n") + "\n";

const from = process.argv.find((a) => a.startsWith("--from="))?.slice(7);
if (from) {
  const raw = fs.readFileSync(from, "utf8").replace(/^﻿/, "");
  let idx = null; const kept = [COLS];
  parseCsv(raw, (r) => {
    if (!idx) { idx = COLS.map((c) => { const i = r.indexOf(c); if (i < 0) throw new Error(`missing column ${c}`); return i; }); return; }
    if (r.length > 1) kept.push(idx.map((i) => r[i] ?? ""));
  });
  fs.writeFileSync(path.join(here, "data", "extract.csv"), toCsv(kept));
  fs.writeFileSync(path.join(here, "data", "extract.csv.source.txt"),
    `Built from survey_results_public.csv (2026), sha256 ${crypto.createHash("sha256").update(fs.readFileSync(from)).digest("hex")}, ${new Date().toISOString()}\n`);
}

const [head, ...body] = parseCsv(fs.readFileSync(path.join(here, "data", "extract.csv"), "utf8"));
const all = body.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
const has = (v) => v !== "" && v !== "NA";
const median = (xs) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const pct = (n, d) => (d ? +((100 * n) / d).toFixed(1) : null);
const band = (y) => (y <= 4 ? "0-4 years" : y <= 9 ? "5-9 years" : "10+ years");

// Population: people who write code as the main part of their job and are employed or self-employed.
const pros = all.filter((r) => r.CodeMain === "I create code as a primary part of my job"
  && (r.Employment === "Employed" || r.Employment.startsWith("Independent contractor")));
const devs = pros.filter((r) => ROLES[r.Role]);
const byRole = (fn) => Object.fromEntries(Object.values(ROLES).map((k) => [k, fn(devs.filter((r) => ROLES[r.Role] === k))]));

const roleMix = byRole((rs) => ({ n: rs.length, shareOfThreePct: pct(rs.length, devs.length) }));

const pay = (rs) => {
  const cell = (xs) => { const v = xs.map((r) => Number(r.ConvertedCompYearly)).filter((x) => x > 0); return { n: v.length, medianUSD: median(v) }; };
  const out = { all: cell(rs) };
  for (const b of ["0-4 years", "5-9 years", "10+ years"]) out[b] = cell(rs.filter((r) => has(r.WorkExp) && band(Number(r.WorkExp)) === b));
  out.us = cell(rs.filter((r) => r.Country === "United States of America"));
  return out;
};
const payByRole = byRole(pay);

const ai = byRole((rs) => {
  const answered = rs.filter((r) => has(r.AISelect));
  const users = answered.filter((r) => r.AISelect !== "I don’t use AI tools" && r.AISelect !== "I don't use AI tools");
  const agents = answered.filter((r) => r.AISelect.includes("AI agents or automated workflows"));
  const learned = rs.filter((r) => has(r.LearnAI));
  return {
    aiSelectAnswered: answered.length,
    usesAnyAIPct: pct(users.length, answered.length),
    usesAgentsOrWorkflowsPct: pct(agents.length, answered.length),
    learnAIAnswered: learned.length,
    learnedAIInLastYearPct: pct(learned.filter((r) => r.LearnAI.startsWith("Yes")).length, learned.length),
  };
});

const trustRows = pros.filter((r) => has(r.AITrust));
const trust = Object.fromEntries(Object.entries(trustRows.reduce((m, r) => ((m[r.AITrust] = (m[r.AITrust] ?? 0) + 1), m), {}))
  .sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, { n: v, pct: pct(v, trustRows.length) }]));

const checkRows = pros.filter((r) => has(r.AIWorkNext));
const checks = {};
for (const r of checkRows) for (const o of r.AIWorkNext.split(";")) checks[o] = (checks[o] ?? 0) + 1;
const checkBeforeUse = Object.fromEntries(Object.entries(checks).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, { n: v, pct: pct(v, checkRows.length) }]));

const result = {
  generatedAt: new Date().toISOString(), node: process.version,
  source: "Stack Overflow Developer Survey 2026 (30,903 valid responses, fielded June 23 to August 5, 2026). ODbL 1.0.",
  population: "CodeMain = creates code as primary part of job; Employment = Employed or independent contractor/freelancer/self-employed",
  counts: { allRows: all.length, professionals: pros.length, inThreeRoles: devs.length },
  roleMix, payByRole,
  payNote: "ConvertedCompYearly (yearly USD as converted by Stack Overflow); medians; cells with n < 100 should not be quoted",
  aiByRole: ai,
  aiTrustAllProfessionals: { answered: trustRows.length, ...trust },
  aiAnswerCheckAllProfessionals: { answered: checkRows.length, ...checkBeforeUse },
};
const out = path.join(here, "results", "results-2026-survey.json");
fs.writeFileSync(out, `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify(result, null, 2));
console.log(`\nSaved ${path.relative(process.cwd(), out)}`);
