#!/usr/bin/env node
// What people in AI roles report in the Stack Overflow Developer Survey 2026,
// compared with other professional developers.
// Data: survey.stackoverflow.co, ODbL 1.0 (contents DbCL 1.0).
//
// Usage:
//   node analyze.mjs                                   # use data/extract.csv
//   node --max-old-space-size=4096 analyze.mjs --from=<survey_results_public.csv>
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const COLS = ["ResponseId", "CodeMain", "Employment", "Role", "WorkExp", "YearsCode", "ConvertedCompYearly",
  "LanguagesHaveWorkedWith", "DatabasesHaveWorkedWith", "AIOrchHaveWorkedWith", "AIObsHaveWorkedWith",
  "AISelect", "AITrust", "AIWorkNext"];
const AI_ROLES = new Set(["AI/ML engineer", "Developer, AI apps or physical AI"]);

function parseCsv(text, onRow) {
  let row = []; let field = ""; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; } else field += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field.replace(/\r$/, "")); onRow(row); row = []; field = ""; }
    else field += c;
  }
  if (field || row.length) { row.push(field); onRow(row); }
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

const rows = [];
let head = null;
parseCsv(fs.readFileSync(path.join(here, "data", "extract.csv"), "utf8"), (r) => {
  if (!head) { head = r; return; }
  if (r.length === head.length) rows.push(Object.fromEntries(head.map((h, i) => [h, r[i]])));
});
const has = (v) => v !== "" && v !== "NA";
const median = (xs) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const pct = (n, d) => (d ? +((100 * n) / d).toFixed(1) : null);

const pros = rows.filter((r) => r.CodeMain === "I create code as a primary part of my job"
  && (r.Employment === "Employed" || r.Employment.startsWith("Independent contractor")));
const groups = {
  aiRoles: pros.filter((r) => AI_ROLES.has(r.Role)),
  otherDevelopers: pros.filter((r) => r.Role.startsWith("Developer, ") && !AI_ROLES.has(r.Role)),
};

function experience(rs) {
  const w = rs.filter((r) => has(r.WorkExp)).map((r) => Number(r.WorkExp));
  const y = rs.filter((r) => has(r.YearsCode)).map((r) => Number(r.YearsCode)).filter((x) => !Number.isNaN(x));
  return {
    workExpAnswered: w.length, workExpMedianYears: median(w),
    workExp5PlusPct: pct(w.filter((x) => x >= 5).length, w.length),
    workExp10PlusPct: pct(w.filter((x) => x >= 10).length, w.length),
    yearsCodeAnswered: y.length, yearsCodeMedian: median(y),
  };
}
function multi(rs, col, top = 10) {
  const answered = rs.filter((r) => has(r[col]));
  const c = {};
  for (const r of answered) for (const v of new Set(r[col].split(";"))) c[v] = (c[v] ?? 0) + 1;
  return { answered: answered.length, top: Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, top).map(([k, v]) => ({ name: k, pct: pct(v, answered.length) })) };
}
function pay(rs) {
  const cell = (xs) => { const v = xs.map((r) => Number(r.ConvertedCompYearly)).filter((x) => x > 0); return { n: v.length, medianUSD: median(v) }; };
  const band = (lo, hi) => cell(rs.filter((r) => has(r.WorkExp) && Number(r.WorkExp) >= lo && Number(r.WorkExp) <= hi));
  return { all: cell(rs), "0-4 years": band(0, 4), "5-9 years": band(5, 9), "10+ years": band(10, 99) };
}
function tools(rs) {
  const ai = rs.filter((r) => has(r.AISelect));
  return {
    aiSelectAnswered: ai.length,
    usesAgentsOrWorkflowsPct: pct(ai.filter((r) => r.AISelect.includes("AI agents or automated workflows")).length, ai.length),
    orchestrationAnswered: rs.filter((r) => has(r.AIOrchHaveWorkedWith)).length,
    observabilityAnswered: rs.filter((r) => has(r.AIObsHaveWorkedWith)).length,
    orchestrationAnsweredPctOfGroup: pct(rs.filter((r) => has(r.AIOrchHaveWorkedWith)).length, rs.length),
    observabilityAnsweredPctOfGroup: pct(rs.filter((r) => has(r.AIObsHaveWorkedWith)).length, rs.length),
  };
}

const result = {
  generatedAt: new Date().toISOString(), node: process.version,
  source: "Stack Overflow Developer Survey 2026 (30,903 valid responses, fielded June 23 to August 5, 2026). ODbL 1.0.",
  population: "Creates code as primary part of job; employed or self-employed. aiRoles = 'AI/ML engineer' + 'Developer, AI apps or physical AI'. otherDevelopers = every other 'Developer, ...' role.",
  counts: Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.length])),
  aiRoleSplit: { "AI/ML engineer": groups.aiRoles.filter((r) => r.Role === "AI/ML engineer").length, "Developer, AI apps or physical AI": groups.aiRoles.filter((r) => r.Role !== "AI/ML engineer").length },
  experience: Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, experience(v)])),
  languages: Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, multi(v, "LanguagesHaveWorkedWith")])),
  databases: Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, multi(v, "DatabasesHaveWorkedWith", 6)])),
  aiTools: Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, tools(v)])),
  orchestrationToolsAiRoles: multi(groups.aiRoles, "AIOrchHaveWorkedWith", 6),
  observabilityToolsAiRoles: multi(groups.aiRoles, "AIObsHaveWorkedWith", 6),
  pay: Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, pay(v)])),
  notes: "Medians only. Do not quote cells with n < 100. Tool counts are usage, not quality.",
};
const out = path.join(here, "results", "results-2026-survey.json");
fs.writeFileSync(out, `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify(result, null, 2));
