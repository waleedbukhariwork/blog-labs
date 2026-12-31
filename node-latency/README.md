# Node.js slow-endpoint lab

This lab compares a 5 ms asynchronous endpoint with an endpoint that occupies
the event loop for 12 ms. The server runs in a child process so the load driver
does not contribute to server event-loop measurements.

```bash
npm test
```

Environment used for the article: Ubuntu 24.04 container, Node.js 24.19.0, one
server process, one load-driver process, 20 closed-loop workers, 400 requests per
scenario, one 400-request warm-up, and five measured runs. The script reports
request p50, p95, p99, throughput, event-loop delay p95 and maximum, and event-loop
utilization.

The generator is closed-loop. It waits for each response before that worker
sends another request, so it can understate latency that an independent fixed-rate
arrival stream would observe. Results are for diagnostic contrast, not capacity
planning.
