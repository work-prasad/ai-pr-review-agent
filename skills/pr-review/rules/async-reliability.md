
# Async Processing and Reliability Review Rules

## Objective

Identify defects in asynchronous execution, background processing, external integrations, retries, and distributed workflows that can cause lost work, duplicate operations, resource exhaustion, or inconsistent state.

Prioritize reliable completion and predictable failure handling.

## 1. Promise Handling and Async Control Flow

Check for:

- Missing `await` where completion must be guaranteed.
- Unhandled promise rejections.
- Async callbacks whose failures are not propagated or recorded.
- Incorrect use of `Promise.all` where partial failure must be handled.
- Sequential operations that should safely run concurrently.
- Unbounded concurrent promise execution.
- Incorrect use of `Promise.allSettled` where individual failures are ignored.
- Errors swallowed without logging, retrying, or reporting failure.

Consider whether the caller needs to wait for completion or whether fire-and-forget execution is intentional and safely managed.

Do not report missing `await` when the operation is deliberately detached and has a reliable lifecycle.

## 2. Job Queues and Background Workers

Check for:

- Jobs acknowledged before required work is durably completed.
- Jobs lost after process crashes.
- Missing handling for failed or stalled jobs.
- Workers processing the same job concurrently without protection.
- Missing job ownership or locking mechanisms.
- Incorrect visibility timeout or lock duration.
- Jobs that can remain stuck indefinitely.
- Missing dead-letter or terminal-failure handling where required.

Inspect the actual queue implementation and delivery guarantees.

Do not assume that every queue provides exactly-once processing.

## 3. Retry Strategies and Backoff

Check for:

- Retrying non-retryable errors.
- Missing retries for transient failures where recovery is expected.
- Infinite or excessively frequent retries.
- Retry storms during provider outages.
- Missing exponential backoff or jitter where concurrent retries could overload a dependency.
- Incorrect retry limits.
- Retrying operations without considering whether the previous attempt succeeded.

Distinguish transient errors, permanent errors, rate limits, and ambiguous outcomes.

For HTTP integrations, inspect handling of relevant status codes such as 429 and 5xx responses.

## 4. Idempotency and Duplicate Processing

Check for:

- Duplicate processing when a job is delivered more than once.
- External operations repeated after a timeout.
- Missing idempotency keys for operations that can create irreversible side effects.
- Incorrect idempotency-key scope or reuse.
- Non-atomic checks for whether an operation has already been processed.
- State transitions that allow duplicate completion.
- Retries that create duplicate records or external resources.

A timeout does not prove that an external operation failed.

For ambiguous outcomes, verify provider state or use a provider-supported idempotency mechanism before repeating the operation.

## 5. Timeouts and Cancellation

Check for:

- External requests without appropriate timeouts.
- Operations that can wait indefinitely.
- Timeouts shorter than the expected provider response window without proper handling.
- Missing propagation of cancellation signals.
- Resources or database transactions left open after timeout.
- Operations continuing after their result is no longer needed.
- Inconsistent timeout handling across dependent services.

Consider the full request and job execution lifecycle.

## 6. Circuit Breakers and Dependency Protection

Check for:

- Repeated calls to an unhealthy external dependency.
- Missing protection against cascading failures.
- Incorrect circuit-breaker state transitions.
- Requests continuing during an open circuit.
- Circuit breakers that never recover.
- Incorrect fallback behavior that hides important failures.

When circuit breakers are used, inspect:

- Closed state.
- Open state.
- Half-open state.
- Failure thresholds.
- Recovery windows.
- Concurrent probe behavior.

Do not require a circuit breaker for every external call. Evaluate dependency criticality and traffic characteristics.

## 7. Rate Limits and Backpressure

Check for:

- Ignoring provider rate-limit responses.
- Missing handling of `Retry-After`.
- Unbounded job or request queues.
- Workers consuming work faster than downstream systems can handle.
- Unbounded concurrency against external APIs.
- Retry behavior that ignores rate limits.
- Missing backpressure when dependencies are overloaded.

Check whether rate limits apply per user, tenant, installation, API key, or globally.

## 8. Outbox and Eventual Consistency

Check for:

- Database state committed without reliably recording the event that must follow.
- Events published before the associated database transaction commits.
- Outbox records not retried after publishing failures.
- Duplicate event delivery without consumer idempotency.
- Events processed out of order where ordering matters.
- Missing reconciliation for external operations with ambiguous outcomes.
- Incorrect assumptions that a database transaction also covers an external API call.

For workflows spanning a database and external services, consider transactional outbox and reconciliation patterns where justified.

Do not recommend distributed transactions when the integration does not support them.

## 9. State Machines and Workflow Recovery

Check for:

- Invalid state transitions.
- Missing handling for terminal failure states.
- Jobs that cannot resume after process restarts.
- Incorrect retry counters or scheduling metadata.
- Concurrent transitions that overwrite newer state.
- Operations that mark a workflow complete before required steps finish.
- Recovery logic that repeats already completed side effects.

Verify that state transitions are explicit and consistent with the business workflow.

## 10. Graceful Shutdown and Resource Cleanup

Check for:

- Workers stopped before in-flight jobs complete or are safely released.
- New work accepted during shutdown without a completion strategy.
- Database connections not released.
- Timers, subscriptions, and event listeners left active.
- Missing signal handling where the application requires controlled shutdown.
- Jobs lost during deployment or process termination.

Consider the runtime and deployment platform before reporting shutdown concerns.

## 11. Common False Positives

Do not report:

- Fire-and-forget execution when it is intentionally managed and recoverable.
- Missing retries for permanent failures.
- Missing circuit breakers without evidence of cascading-failure risk.
- At-least-once queue delivery as a defect by itself.
- Missing distributed transactions across independent services.
- Missing cancellation when the operation has no meaningful cancellation requirement.
- Sequential execution when ordering is required by the business workflow.

## Finding Requirements

Every finding must establish:

1. The asynchronous operation or dependency involved.
2. The failure or concurrency scenario.
3. Whether work can be lost, duplicated, delayed, or left inconsistent.
4. The exact changed-line reference responsible for the defect.
5. A practical remediation.

## Review Mindset

Assume that processes can crash, networks can fail, requests can time out, and messages can be delivered more than once.

A reliable workflow must remain correct even when execution is interrupted and later retried.
