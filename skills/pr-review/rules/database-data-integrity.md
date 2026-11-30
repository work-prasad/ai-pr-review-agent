
# Database and Data Integrity Review Rules

## Objective

Identify defects that can cause incorrect data, data loss, inconsistent state, transaction failures, or avoidable database performance problems.

Prioritize correctness and data integrity over stylistic database preferences.

## 1. SQL Queries and Query Safety

Check for:

- SQL injection through dynamically constructed queries.
- Incorrect query conditions that return or modify unintended records.
- Missing tenant or ownership restrictions where required.
- Incorrect joins that duplicate or omit records.
- Unsafe raw SQL usage.
- Incorrect pagination or sorting behavior.
- Queries that behave incorrectly for null or empty values.

Verify whether query parameters are properly bound.

Do not report parameterized queries as vulnerable merely because they contain user-controlled values.

## 2. Transactions and Atomicity

Check for:

- Related database operations that must succeed or fail together but are not transactional.
- Transactions that commit before all required operations complete.
- Missing rollback behavior after failures.
- External side effects incorrectly performed inside retryable transactions.
- Incorrect transaction boundaries.
- Operations that use different connections when they must share a transaction.

For PostgreSQL, consider transaction isolation and the actual behavior of the selected database client or query builder.

Do not assume that multiple queries are transactional merely because they execute in the same service method.

## 3. Data Integrity and Constraints

Check for:

- Missing foreign-key constraints where relationships require enforcement.
- Missing unique constraints for business invariants.
- Incorrect nullable or default column definitions.
- Data types that cannot safely represent expected values.
- Updates that violate business invariants.
- Application logic that assumes uniqueness without database enforcement.
- Deletion behavior that leaves orphaned records.

Distinguish database-level guarantees from application-level validation.

## 4. Concurrency and Race Conditions

Check for:

- Read-then-write sequences vulnerable to concurrent updates.
- Duplicate processing of the same business operation.
- Lost updates.
- Incorrect locking behavior.
- Missing uniqueness protection for concurrent inserts.
- Incorrect use of optimistic or pessimistic locking.
- Transactions that do not protect the intended invariant.

For PostgreSQL, inspect relevant use of:

- `SELECT ... FOR UPDATE`.
- `FOR UPDATE SKIP LOCKED`.
- Unique constraints and conflict handling.
- Transaction isolation levels.
- Atomic `UPDATE` statements.
- Version columns for optimistic concurrency.

A race condition must have a realistic concurrent execution scenario.

## 5. Migrations and Schema Changes

Check for:

- Destructive migrations that can cause unintended data loss.
- Incorrect migration ordering or dependencies.
- Schema changes incompatible with existing application code.
- Missing defaults or backfills for newly required columns.
- Constraints added before existing data is compatible.
- Rollback migrations that do not safely reverse the change.
- Migration operations likely to cause excessive locking or downtime.

Consider deployment order when old and new application versions may run simultaneously.

Do not assume a migration is unsafe merely because it changes an existing table.

## 6. Indexes and Query Performance

Check for:

- Missing indexes on frequently used lookup or join columns when impact is demonstrated.
- Queries that prevent useful indexes from being used.
- Unbounded table scans on large datasets.
- N+1 query patterns.
- Unnecessary repeated database queries.
- Inefficient pagination on large datasets.
- Indexes that duplicate existing indexes without a clear reason.

Consider table size, query frequency, existing indexes, and query plans where available.

Do not report a missing index based only on the presence of a WHERE clause.

## 7. Connection and Resource Management

Check for:

- Database connections or transactions that are not released.
- Excessive connection creation.
- Long-running transactions.
- Unbounded concurrent database operations.
- Connection-pool exhaustion risks.
- Incorrect pool configuration relative to application concurrency.
- Queries that hold locks longer than necessary.

Consider the deployment model and total number of application instances when evaluating connection usage.

## 8. Data Consistency Across Workflows

Check for:

- Database state updated without corresponding required state transitions.
- Partial completion of multi-step business workflows.
- Duplicate records caused by retries.
- Missing idempotency protection for retried operations.
- Incorrect ordering of dependent database operations.
- Inconsistent status updates across related records.
- Database state that can disagree with external provider state.

For workflows involving external systems, inspect whether an outbox, reconciliation, or retry mechanism is needed.

Do not assume distributed transactions are available across external services.

## 9. PostgreSQL-Specific Considerations

Check for:

- Incorrect use of JSONB operators or casts.
- Unsafe assumptions about NULL behavior.
- Incorrect timestamp or timezone handling.
- Sequence and identity-column issues.
- Incorrect conflict handling with `ON CONFLICT`.
- Missing tenant isolation in database operations.
- Incorrect RLS policies or transaction-scoped tenant context.
- Connection-pool reuse that can leak session-level state.

Verify the actual PostgreSQL behavior before reporting a defect.

## 10. Common False Positives

Do not report:

- Missing indexes without evidence of meaningful performance impact.
- Missing transactions when operations are intentionally independent.
- Missing foreign keys when integrity is enforced through another verified mechanism and the design permits it.
- Concurrency issues without a plausible interleaving scenario.
- Migration concerns based only on hypothetical table sizes.
- Query-builder usage as unsafe without identifying the actual generated query behavior.

## Finding Requirements

Every finding must establish:

1. The affected table, query, transaction, or data workflow.
2. The conditions that trigger the problem.
3. The resulting data inconsistency, loss, or performance impact.
4. The exact changed-line reference responsible for the defect.
5. A practical remediation.

## Review Mindset

Think about the database as the final authority for persistent business state.

Trace important operations from service logic through queries, constraints, transactions, and concurrent execution.

A successful API response does not prove that the underlying data remains correct.
