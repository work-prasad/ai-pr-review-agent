
# Testing and Regression Review Rules

## Objective

Identify changes that introduce functional regressions, leave important behavior unverified, or make existing tests unreliable.

Focus on meaningful risk to application behavior rather than maximizing test count.

## 1. Test Coverage and Regression Risk

Check for:

- Changed business logic without tests for important behavior.
- Existing tests that no longer reflect the intended contract.
- Missing tests for newly introduced branches or state transitions.
- Changes that break previously supported workflows.
- Tests that verify implementation details but not observable behavior.
- Incorrect test assertions that allow defects to pass.

Do not report missing tests merely because a changed file has no corresponding test file.

Establish a concrete regression risk before reporting insufficient coverage.

## 2. Unit Tests

Check for:

- Missing tests for important business rules.
- Incorrect boundary-condition assertions.
- Tests that do not exercise the relevant code path.
- Missing error-path tests.
- Incorrect assumptions about mocked dependencies.
- Tests that pass without verifying the expected outcome.
- Shared mutable state between test cases.

Check whether tests cover both successful and unsuccessful execution where relevant.

## 3. Integration Tests

Check for:

- Missing tests across important service and repository boundaries.
- Incorrect assumptions about database behavior.
- Missing tests for transaction rollback.
- Missing tests for external integration failures.
- Incorrect dependency configuration in test environments.
- Tests that mock away the behavior they are supposed to verify.

Prefer realistic integration coverage for behavior that depends on framework, database, or provider semantics.

## 4. API and End-to-End Tests

Check for:

- Changed endpoints without appropriate contract or behavior tests.
- Missing authentication and authorization scenarios.
- Missing validation tests for invalid input.
- Incorrect HTTP status or response assertions.
- Missing tests for pagination and filtering.
- Regressions in related API workflows.
- Tests that do not exercise the actual application pipeline.

For NestJS, distinguish isolated controller tests from tests that verify global pipes, guards, interceptors, and filters.

## 5. Error and Boundary-Condition Testing

Check for missing tests around:

- Null, undefined, and empty values.
- Minimum and maximum supported values.
- Malformed input.
- Missing or invalid credentials.
- Permission failures.
- Database constraint violations.
- Network timeouts.
- Provider errors.
- Unexpected or partial responses.
- Resource-not-found scenarios.

Prioritize boundaries that can cause data corruption, security issues, or broken workflows.

## 6. Async and Concurrency Testing

Check for:

- Missing tests for retry behavior.
- Duplicate job delivery.
- Concurrent updates.
- Timeout and cancellation handling.
- Unhandled promise rejections.
- Incorrect job recovery behavior.
- Race conditions in idempotency logic.
- Tests that finish before asynchronous work completes.

Verify that asynchronous assertions actually wait for the relevant operations.

## 7. Database and Migration Testing

Check for:

- Missing tests for important schema constraints.
- Migration behavior not verified against existing data.
- Incorrect assumptions about database defaults.
- Missing tests for transaction rollback.
- Missing tenant-isolation tests where required.
- Tests that pass only because the test database differs materially from production.
- Test cleanup that leaves data affecting subsequent cases.

Consider migration compatibility with both existing and newly created databases.

## 8. Mocking and Test Isolation

Check for:

- Mocks that do not represent actual dependency behavior.
- Tests that mock the unit under test.
- Shared mocks leaking state between tests.
- Tests depending on execution order.
- Uncontrolled timers, network calls, or external services.
- Mocked responses that omit important error conditions.
- Tests that pass despite incorrect dependency interactions.

Mocks should simplify isolation without hiding the behavior under review.

## 9. Test Reliability and Maintainability

Check for:

- Flaky tests caused by timing assumptions.
- Arbitrary sleeps instead of deterministic synchronization.
- Tests depending on external services without controlled setup.
- Unstable ordering assumptions.
- Uncleaned resources or open handles.
- Environment-dependent assertions.
- Tests that are unnecessarily coupled to implementation details.

Do not confuse a slow test with a flaky test without evidence.

## 10. Common False Positives

Do not report:

- Missing tests for trivial changes with no meaningful regression risk.
- Missing test files when relevant coverage exists elsewhere.
- Missing unit tests when appropriate integration tests verify the behavior.
- Mocking as inherently incorrect.
- Missing concurrency tests when the operation cannot execute concurrently.
- Tests that do not cover every theoretical input combination.
- Test count or coverage percentage changes without identifying a meaningful gap.

## Finding Requirements

Every finding must establish:

1. The changed behavior or workflow at risk.
2. The specific failure scenario not adequately verified.
3. The likely regression impact.
4. The exact changed-line reference responsible for the risk.
5. A practical test or implementation improvement.

Do not report missing tests as defects without explaining the concrete risk.

## Review Mindset

Tests are evidence that behavior works under specific conditions, not proof that every scenario is correct.

Evaluate whether the tests meaningfully exercise the changed behavior, its boundaries, and its failure modes.
