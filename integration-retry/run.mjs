import assert from "node:assert/strict";

const CLIENTS = 10_000;
const RETRIES = 5;
const BASE_MS = 500;
const CAP_MS = 8_000;
const BIN_MS = 100;
const SEEDS = [7, 29, 101, 509, 2027];

function mulberry32(seed) {
  return () => {
    let value = (seed += 0x6d2b79f5);
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function nextDelay(strategy, retry, previousDelay, random) {
  const ceiling = Math.min(CAP_MS, BASE_MS * 2 ** retry);
  if (strategy === "none") return ceiling;
  if (strategy === "full") return random() * ceiling;
  if (strategy === "equal") return ceiling / 2 + random() * ceiling / 2;
  return BASE_MS + random() * (Math.min(CAP_MS, previousDelay * 3) - BASE_MS);
}

function simulate(strategy, seed) {
  const random = mulberry32(seed);
  const bins = new Map();
  const finalTimes = [];

  for (let client = 0; client < CLIENTS; client += 1) {
    let elapsed = 0;
    let previousDelay = BASE_MS;
    for (let retry = 0; retry < RETRIES; retry += 1) {
      const delay = nextDelay(strategy, retry, previousDelay, random);
      previousDelay = delay;
      elapsed += delay;
      const bin = Math.floor(elapsed / BIN_MS);
      bins.set(bin, (bins.get(bin) ?? 0) + 1);
    }
    finalTimes.push(elapsed);
  }

  const loads = [...bins.values()];
  finalTimes.sort((a, b) => a - b);
  return {
    peakRetriesPer100ms: Math.max(...loads),
    occupied100msBins: bins.size,
    finalRetryP95Ms: Math.round(finalTimes[Math.floor(finalTimes.length * 0.95)]),
  };
}

const strategies = ["none", "full", "equal", "decorrelated"];
const results = Object.fromEntries(
  strategies.map((strategy) => [
    strategy,
    SEEDS.map((seed) => simulate(strategy, seed)),
  ]),
);

assert.equal(results.none[0].peakRetriesPer100ms, CLIENTS);
for (const strategy of ["full", "equal", "decorrelated"]) {
  assert.ok(results[strategy].every((run) => run.peakRetriesPer100ms < CLIENTS));
}

console.log(JSON.stringify({
  environment: {
    node: process.version,
    platform: `${process.platform} ${process.arch}`,
    clients: CLIENTS,
    retriesPerClient: RETRIES,
    baseMs: BASE_MS,
    capMs: CAP_MS,
    binMs: BIN_MS,
    seeds: SEEDS,
  },
  results,
}, null, 2));
