
# Performance and Scalability Review Rules

## Objective

Identify changes that introduce meaningful performance degradation, excessive resource consumption, bottlenecks, or scalability limitations.

Focus on measurable or realistically predictable impact rather than theoretical optimization opportunities.

## 1. CPU and Memory Efficiency

Check for:

- Expensive synchronous operations blocking the Node.js event loop.
- Large in-memory collections created unnecessarily.
- Memory leaks caused by unbounded caches, listeners, or retained references.
- Repeated expensive computations.
- Inefficient serialization or deserialization of large objects.
- Synchronous filesystem or cryptographic operations on request paths.
- Operations whose time or memory complexity grows disproportionately with input size.

Consider expected input sizes and request volume before reporting performance concerns.

## 2. Database Query Efficiency

Check for:

- N+1 query patterns.
- Repeated database calls that could safely be combined.
- Queries loading unnecessary columns or rows.
- Unbounded result sets.
- Inefficient joins or aggregations.
- Queries that prevent useful indexes from being used.
- Repeated queries inside loops.
- Excessive transaction duration.

Inspect existing query patterns and available indexes where possible.

Do not report a missing index without evidence that the query and workload justify it.

## 3. Connection Pool and Resource Management

Check for:

- Excessive database connections.
- Connection-pool exhaustion under expected concurrency.
- Connections or transactions held longer than necessary.
- Unbounded concurrent database operations.
- Resource creation per request that could safely be reused.
- Resource leaks during error handling.
- Pool configurations that do not account for multiple application instances.

Consider total deployment capacity, not just one process.

## 4. API Latency and Network Efficiency

Check for:

- Sequential external requests that can safely run concurrently.
- Repeated HTTP requests for the same information.
- Large response payloads.
- Missing pagination for potentially large collections.
- Unnecessary synchronous dependencies in critical request paths.
- Excessive network round trips.
- Missing request timeouts that can cause resource exhaustion.

Consider dependency latency, ordering requirements, and failure behavior before recommending concurrency.

## 5. Concurrency and Backpressure

Check for:

- Unbounded Promise execution.
- Unbounded worker concurrency.
- Requests overwhelming downstream services.
- Queues growing without limits.
- Missing backpressure under high load.
- Expensive operations executed for every request without protection.
- Concurrency limits that are inconsistent with available database or provider capacity.

Verify that concurrency controls preserve correctness and fairness.

## 6. Caching

Check for:

- Repeated expensive reads without appropriate caching where workload justifies it.
- Cache keys that omit relevant user or tenant context.
- Stale data caused by incorrect invalidation.
- Unbounded cache growth.
- Cache stampedes during expiration.
- Shared cache state that becomes inconsistent across application instances.
- Caching sensitive data without appropriate isolation.

Do not recommend caching data that must always be strongly consistent without considering invalidation and freshness requirements.

## 7. Pagination and Large Data Processing

Check for:

- APIs returning unbounded records.
- Large database results loaded entirely into memory.
- Inefficient offset pagination on large datasets where performance impact is established.
- Missing limits on user-controlled page sizes.
- Large file or payload processing without streaming or chunking.
- Full-table processing inside request handlers.
- Jobs that process too much data in one execution.

Consider cursor pagination, streaming, batching, and chunked processing where appropriate.

## 8. Horizontal Scaling and Shared State

Check for:

- In-memory state required for correctness across requests.
- Session or job state stored only in one application instance.
- Local filesystem dependencies that fail across multiple instances.
- Singleton resources that are not safe under concurrent access.
- Distributed workers processing the same workload without coordination.
- Incorrect assumptions about process-local locks or caches.
- Sticky-session dependencies without an explicit deployment requirement.

Do not report in-memory state as a defect when the application is intentionally single-instance and the design supports that deployment model.

## 9. Multi-Tenant Performance Isolation

Check for:

- One tenant consuming disproportionate shared resources.
- Missing per-tenant rate limits where required.
- Expensive tenant-specific queries affecting shared workloads.
- Unbounded tenant-specific background jobs.
- Cache or connection-pool designs that create cross-tenant contention.
- Missing limits on tenant-controlled data volume or processing.

Consider fairness and noisy-neighbor effects in shared infrastructure.

## 10. Node.js and NestJS-Specific Considerations

Check for:

- CPU-heavy work inside request handlers.
- Synchronous operations that block the event loop.
- Expensive providers instantiated repeatedly instead of using appropriate lifecycle scopes.
- Incorrect request-scoped dependency usage causing unnecessary allocation.
- Unbounded event listeners or subscriptions.
- Inefficient interceptor, middleware, or guard execution on every request.
- Missing streaming or batching for large workloads.

Verify actual framework lifecycle behavior before reporting provider-scope issues.

## 11. Common False Positives

Do not report:

- Micro-optimizations without meaningful impact.
- Missing caching without evidence of repeated expensive work.
- Missing indexes based only on query syntax.
- Sequential operations when ordering is required.
- In-memory state when single-instance operation is intentional.
- Performance concerns based only on hypothetical massive traffic.
- Additional abstraction as a performance issue without evidence.

## Finding Requirements

Every finding must establish:

1. The affected operation or resource.
2. The expected workload or input condition.
3. The performance bottleneck or scaling limitation.
4. The realistic impact on latency, throughput, or resource consumption.
5. The exact changed-line reference responsible for the issue.
6. A practical remediation.

## Review Mindset

Think about how the change behaves as request volume, data size, and concurrency increase.

Optimize for sustainable system behavior, not theoretical perfection.
