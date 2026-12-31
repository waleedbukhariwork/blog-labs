export type Decision =
  | { kind: "succeeded" }
  | { kind: "retry"; notBeforeMs: number | null; outcomeUnknown: boolean }
  | { kind: "failed_permanently" };

export function parseRetryAfter(
  value: string | null,
  nowMs = Date.now(),
): number | null {
  if (value === null) return null;
  if (/^\d+$/.test(value)) return Number(value) * 1_000;
  const dateMs = Date.parse(value);
  return Number.isFinite(dateMs) ? Math.max(0, dateMs - nowMs) : null;
}

export function classifyHttpResponse(
  status: number,
  retryAfter: string | null,
  nowMs = Date.now(),
): Decision {
  if (status >= 200 && status < 300) return { kind: "succeeded" };
  if ([408, 425, 429, 500, 502, 503, 504].includes(status)) {
    return {
      kind: "retry",
      notBeforeMs: parseRetryAfter(retryAfter, nowMs),
      outcomeUnknown: [408, 500, 502, 503, 504].includes(status),
    };
  }
  return { kind: "failed_permanently" };
}

export function fullJitterDelay(
  retry: number,
  baseMs: number,
  capMs: number,
  random = Math.random,
): number {
  const ceiling = Math.min(capMs, baseMs * 2 ** retry);
  return Math.floor(random() * ceiling);
}
import assert from "node:assert/strict";


const now = Date.parse("2026-10-14T10:00:00Z");
assert.equal(parseRetryAfter("12", now), 12_000);
assert.equal(parseRetryAfter("Wed, 14 Oct 2026 10:00:30 GMT", now), 30_000);
assert.equal(parseRetryAfter("not-a-date", now), null);
assert.deepEqual(classifyHttpResponse(201, null, now), { kind: "succeeded" });
assert.deepEqual(classifyHttpResponse(429, "12", now), {
  kind: "retry",
  notBeforeMs: 12_000,
  outcomeUnknown: false,
});
assert.deepEqual(classifyHttpResponse(400, null, now), {
  kind: "failed_permanently",
});
assert.deepEqual(classifyHttpResponse(500, null, now), {
  kind: "retry",
  notBeforeMs: null,
  outcomeUnknown: true,
});
assert.equal(fullJitterDelay(3, 500, 8_000, () => 0.5), 2_000);

console.log("retry-policy tests passed");
