
# API Design and Input Validation Review Rules

## Objective

Identify API defects that allow invalid or unexpected input, expose unintended behavior, break API contracts, or create security and reliability risks.

Prioritize correctness, predictable client behavior, and safe handling of untrusted input.

## 1. DTO and Input Validation

Check for:

- Missing validation of externally supplied request data.
- Incorrect validation decorators or validation rules.
- Missing validation for nested objects and arrays.
- Incorrect handling of optional, nullable, or required fields.
- Type mismatches between incoming JSON and application expectations.
- Validation that accepts invalid enum values.
- Numeric values outside supported ranges.
- String values without appropriate length or format constraints.

For NestJS applications, inspect:

- `class-validator` decorators.
- `class-transformer` transformations.
- `ValidationPipe` configuration.
- Global versus route-level validation.
- Nested validation using `@ValidateNested()`.
- Type metadata and nested DTO transformation.
- `whitelist`, `forbidNonWhitelisted`, and `transform` behavior.

Do not assume DTO decorators are enforced unless the relevant validation pipe is configured and applied.

## 2. Type Transformation and Coercion

Check for:

- Unsafe or unexpected implicit type conversion.
- Numeric parsing that accepts invalid values.
- Boolean conversion that treats arbitrary strings as true or false.
- Date parsing that accepts ambiguous or invalid dates.
- Empty strings converted into values that bypass validation.
- Incorrect handling of null and undefined.
- Transformations that silently discard meaningful input.

Verify the actual transformation behavior rather than assuming TypeScript types validate runtime input.

## 3. Mass Assignment and Over-Posting

Check for:

- Passing request bodies directly into database update operations.
- Allowing clients to modify protected fields.
- Unintended updates to roles, tenant IDs, ownership, or status fields.
- DTOs exposing internal persistence fields unnecessarily.
- Object spreading that copies untrusted properties into privileged objects.

Prefer explicit mapping of allowed fields.

Do not report direct object mapping when a verified whitelist or explicit field selection prevents unauthorized updates.

## 4. API Contract and Response Design

Check for:

- Response structures inconsistent with documented API contracts.
- Incorrect HTTP status codes.
- Inconsistent error response formats.
- Missing required response fields.
- Unexpected null or undefined values.
- Sensitive internal fields exposed in responses.
- Changes that break existing API consumers.

Consider whether the endpoint is public, internal, or consumed by known frontend clients.

## 5. Error Handling

Check for:

- Unhandled exceptions producing unintended responses.
- Internal errors exposed to clients.
- Incorrect mapping of domain errors to HTTP status codes.
- Validation failures returning misleading success responses.
- Errors swallowed without appropriate handling.
- Inconsistent behavior between similar endpoints.

Do not report every generic error response as a defect. Identify the actual client or operational impact.

## 6. Pagination, Filtering, and Sorting

Check for:

- Missing limits on user-controlled page sizes.
- Negative or invalid pagination values.
- Invalid sorting fields.
- Dynamic SQL identifiers derived from untrusted input.
- Filters that unintentionally expose records outside the caller's scope.
- Unbounded result sets.
- Incorrect cursor handling.
- Pagination that produces missing or duplicate records when the underlying dataset changes.

Validate dynamic sorting and filtering fields against an explicit allowlist.

## 7. Request Size and Resource Limits

Check for:

- Large request bodies without appropriate limits.
- Unbounded arrays or nested payloads.
- Expensive validation of arbitrarily large input.
- File uploads without size restrictions.
- Batch endpoints that accept excessive item counts.
- Request parameters that trigger expensive processing.

Consider the endpoint's expected workload and infrastructure limits.

## 8. HTTP Semantics and Idempotency

Check for:

- Incorrect HTTP methods for the intended operation.
- PUT, PATCH, or POST semantics implemented inconsistently.
- Non-idempotent behavior where clients reasonably expect idempotency.
- Incorrect handling of repeated requests.
- Missing idempotency protection for operations with external side effects.
- Incorrect status codes for asynchronous operations.

Do not assume that every POST endpoint requires an idempotency key.

## 9. API Compatibility and Versioning

Check for:

- Removing or renaming fields used by existing clients.
- Changing field types or meanings unexpectedly.
- Making optional fields required without compatibility planning.
- Changing response structures in breaking ways.
- Incompatible enum or status changes.
- Changes to endpoint behavior without appropriate versioning or migration.

Consider all known consumers before identifying a compatibility defect.

## 10. NestJS-Specific Considerations

Check for:

- Validation pipes not applied to intended routes.
- Incorrect global and local pipe configuration.
- DTO classes replaced with TypeScript interfaces where runtime metadata is required.
- Missing validation metadata for nested objects.
- Incorrect parameter decorators or request extraction.
- Pipes that transform data unexpectedly.
- Custom pipes that fail to reject invalid input.

Verify the actual NestJS execution pipeline before reporting missing validation.

## 11. Common False Positives

Do not report:

- Missing DTO validation when equivalent validation is enforced by a verified upstream boundary.
- Missing validation decorators when the value is not externally controlled.
- Direct object mapping when an effective whitelist or explicit mapping is in place.
- Missing API versioning for backward-compatible changes.
- Missing idempotency keys on operations without meaningful duplicate-side-effect risk.
- Missing pagination for endpoints with a demonstrably bounded result set.

## Finding Requirements

Every finding must establish:

1. The endpoint or input field involved.
2. The invalid or unexpected input scenario.
3. The resulting functional, security, or reliability impact.
4. The exact changed-line reference responsible for the defect.
5. A practical remediation.

## Review Mindset

Treat every external request as untrusted input.

TypeScript types describe compile-time expectations; they do not validate incoming HTTP data at runtime.

Trace input from the HTTP boundary through validation, transformation, business logic, and persistence.
