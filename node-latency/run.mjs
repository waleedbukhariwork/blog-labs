import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { performance } from "node:perf_hooks";

const REQUESTS = 400;
const CONCURRENCY = 20;
const RUNS = 5;

function percentile(values, value) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil((value / 100) * sorted.length) - 1];
}

function waitFor(child, type) {
  return new Promise((resolve) => {
    const listener = (message) => {
      if (message?.type !== type) return;
      child.off("message", listener);
      resolve(message);
    };
    child.on("message", listener);
  });
}

async function load(url) {
  const latencies = [];
  let next = 0;
  async function worker() {
    while (next < REQUESTS) {
      next += 1;
      const started = performance.now();
      const response = await fetch(url);
      await response.arrayBuffer();
      assert.equal(response.status, 200);
      latencies.push(performance.now() - started);
    }
  }
  const started = performance.now();
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  const elapsedSeconds = (performance.now() - started) / 1000;
  return {
    p50Ms: percentile(latencies, 50),
    p95Ms: percentile(latencies, 95),
    p99Ms: percentile(latencies, 99),
    throughputPerSecond: REQUESTS / elapsedSeconds,
  };
}

const child = fork(new URL("./server.mjs", import.meta.url), [], {
  stdio: ["ignore", "inherit", "inherit", "ipc"],
});
const { port } = await waitFor(child, "ready");

await load(`http://127.0.0.1:${port}/io`);

for (const path of ["io", "cpu"]) {
  for (let run = 1; run <= RUNS; run += 1) {
    child.send("reset");
    await waitFor(child, "reset");
    const result = await load(`http://127.0.0.1:${port}/${path}`);
    child.send("snapshot");
    const loop = await waitFor(child, "snapshot");
    console.log(JSON.stringify({ scenario: path, run, ...result, ...loop }));
  }
}

child.send("close");
