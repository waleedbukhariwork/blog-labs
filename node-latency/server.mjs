import http from "node:http";
import { monitorEventLoopDelay, performance } from "node:perf_hooks";

const delay = monitorEventLoopDelay({ resolution: 10 });
delay.enable();
let eluStart = performance.eventLoopUtilization();

function burnCpu(milliseconds) {
  const end = performance.now() + milliseconds;
  let value = 0;
  while (performance.now() < end) value = Math.imul(value + 1, 2654435761);
  return value;
}

const server = http.createServer(async (request, response) => {
  if (request.url === "/io") {
    await new Promise((resolve) => setTimeout(resolve, 5));
  } else if (request.url === "/cpu") {
    burnCpu(12);
  } else {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { "content-type": "application/json" });
  response.end('{"ok":true}');
});

process.on("message", (message) => {
  if (message === "reset") {
    delay.reset();
    eluStart = performance.eventLoopUtilization();
    process.send?.({ type: "reset" });
  }
  if (message === "snapshot") {
    const elu = performance.eventLoopUtilization(eluStart);
    process.send?.({
      type: "snapshot",
      eventLoopDelayP95Ms: delay.percentile(95) / 1e6,
      eventLoopDelayMaxMs: delay.max / 1e6,
      eventLoopUtilization: elu.utilization,
    });
  }
  if (message === "close") {
    // Close the IPC channel too, or the open channel keeps both processes alive.
    server.close(() => process.disconnect());
  }
});

server.listen(0, "127.0.0.1", () => {
  const address = server.address();
  if (typeof address === "object" && address) {
    process.send?.({ type: "ready", port: address.port });
  }
});
