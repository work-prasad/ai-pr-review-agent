
# Correctness and Business Logic Review Rules

## Objective

Identify defects in application behavior, business rules, state transitions, and functional workflows introduced or materially affected by the Pull Request.

Focus on realistic incorrect behavior and broken business invariants rather than implementation preferences.

## 1. Business Rules and Invariants

Check for:

- Business rules implemented incorrectly or inconsistently.
- Missing enforcement of required business constraints.
- Invalid assumptions about entity relationships.
- Incorrect calculations or derived values.
- Operations that violate established domain invariants.
- Inconsistent behavior across related workflows.
- Changes that bypass existing business rules.

Trace the affected workflow to understand how the changed logic is used.

## 2. State Transitions and Lifecycle

Check for:

- Invalid or missing state transitions.
- Transitions that skip required intermediate states.
- Operations allowed from an invalid current state.
- Incorrect terminal-state handling.
- State updates that leave related records inconsistent.
- Incorrect handling of retries, cancellation, or recovery.
- State transitions that cannot be completed after partial failure.

Verify that the implementation respects the existing lifecycle and its allowed transitions.

## 3. Conditional Logic and Edge Cases

Check for:

- Incorrect boolean conditions.
- Missing branches for meaningful scenarios.
- Incorrect comparison operators.
- Incorrect handling of null, undefined, or empty values.
- Off-by-one errors.
- Incorrect assumptions about array contents.
- Conditions that behave differently for valid boundary values.
- Early returns that skip required work.

Pay attention to operator precedence and the distinction between falsy values and missing values.

## 4. Data Transformation and Calculations

Check for:

- Incorrect mapping between input and output models.
- Lost or overwritten fields.
- Incorrect aggregation or calculation logic.
- Type conversion errors.
- Precision and rounding problems.
- Incorrect sorting or filtering.
- Incorrect handling of optional properties.
- Transformations that silently discard meaningful data.

Verify that calculations and transformations preserve the intended business meaning.

## 5. Dates, Time, and Ordering

Check for:

- Incorrect timezone assumptions.
- Local-time versus UTC inconsistencies.
- Inclusive versus exclusive date-range mistakes.
- Incorrect expiration or validity calculations.
- Ordering assumptions that are not guaranteed.
- Incorrect handling of daylight-saving transitions where relevant.
- Time-dependent logic that behaves incorrectly at boundaries.

Do not assume timestamps are interchangeable with calendar dates.

## 6. Workflow and Cross-Component Behavior

Check for:

- Changes that break callers or dependent workflows.
- Inconsistent behavior between API, service, and persistence layers.
- Missing updates to related entities.
- Incorrect sequencing of dependent operations.
- Partial completion that leaves the application in an invalid state.
- Changes that break existing integrations or consumers.
- Incorrect assumptions about the results returned by dependencies.

Trace important execution paths across relevant components when context is available.

## 7. Collections, Pagination, and Filtering

Check for:

- Incorrect filtering conditions.
- Missing records due to pagination logic.
- Duplicate records across pages.
- Incorrect cursor or offset handling.
- Unstable ordering during pagination.
- Incorrect empty-collection handling.
- Mutations that unexpectedly affect shared collections.
- Incorrect aggregation across subsets of data.

Verify behavior for empty, single-item, and multi-page results where relevant.

## 8. Compatibility and Behavioral Changes

Check for:

- Changes that silently alter existing behavior.
- Incompatible changes to established contracts.
- Incorrect defaults for existing callers.
- Changed assumptions about optional fields.
- Backward-compatibility problems in persisted or exchanged data.
- Behavior that differs between old and newly created records.

Distinguish intentional product changes from unintended regressions.

## 9. Common False Positives

Do not report:

- Alternative implementations that preserve the same behavior.
- Business rules that cannot be established from available code or requirements.
- Hypothetical edge cases with no realistic execution path.
- Existing defects unrelated to the changed code.
- Missing validation when an upstream or shared layer already enforces it.
- Behavior that is intentionally changed and consistently implemented.
- Style or naming preferences without a functional consequence.

## Finding Requirements

Every finding must establish:

1. The specific business rule or expected behavior.
2. The changed code responsible for violating it.
3. A realistic input or execution scenario.
4. The incorrect result or workflow consequence.
5. A practical correction.

Reference an actual changed line and avoid inventing requirements that are not supported by the repository context.

## Review Mindset

Understand what the code is supposed to accomplish before deciding whether it is wrong.

Prioritize defects that produce incorrect results, invalid state, broken workflows, or inconsistent business data.
