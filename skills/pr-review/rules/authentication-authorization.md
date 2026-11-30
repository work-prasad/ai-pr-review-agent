
# Authentication and Authorization Review Rules

## Objective

Identify defects that allow unauthenticated or unauthorized users to access protected resources or perform actions beyond their permissions.

Evaluate both identity verification and access-control enforcement.

A valid authenticated identity does not automatically imply permission to access every resource.

## 1. Authentication

Check for:

- Protected endpoints that are missing authentication enforcement.
- Incorrect or missing authentication guards.
- Trusting user identity supplied through request parameters or request bodies.
- Accepting expired, malformed, or incorrectly signed JWTs.
- Incorrect JWT issuer, audience, or algorithm validation.
- Authentication bypasses caused by incorrectly configured public routes.
- Incorrect handling of missing or invalid credentials.

For NestJS applications, inspect:

- `@UseGuards()` and global guards.
- Authentication guard registration.
- Public-route decorators and their metadata handling.
- Passport strategies and JWT validation.
- Custom decorators that expose authenticated user information.

Do not report a missing controller-level guard if an applicable global guard already enforces authentication.

## 2. Role-Based Access Control (RBAC)

Check for:

- Missing role checks on privileged operations.
- Incorrect role comparisons or permission mappings.
- Trusting roles supplied by the client.
- Incorrect handling of multiple required roles.
- Administrative operations accessible to ordinary users.
- Inconsistent authorization between related endpoints.

For NestJS applications, inspect:

- Role decorators and metadata.
- Roles guards and their metadata lookup.
- Global and route-level guard interactions.
- Default behavior when role metadata is missing.

Verify the actual guard behavior before reporting a missing or incorrect permission check.

## 3. Resource-Level Authorization

Check whether users can access or modify resources belonging to other users.

Look for:

- Insecure Direct Object References (IDOR).
- Missing ownership checks.
- Resource IDs accepted without authorization.
- Update or delete operations that do not verify resource ownership.
- Authorization checks performed only when fetching a resource, but not when modifying it.
- Access to resources through nested routes without validating the relationship.

Example:

A request such as `GET /users/:userId/documents` must not expose another user's documents merely because the caller knows their ID.

Prefer authorization checks that combine resource identification with the authenticated user's permitted scope.

## 4. Multi-Tenant Isolation

Treat tenant isolation as a security boundary.

Check for:

- Trusting tenant IDs supplied by clients without verifying membership.
- Queries that omit tenant restrictions.
- Cross-tenant access through shared services or repositories.
- Background jobs processing records without preserving tenant context.
- Cache keys that do not distinguish tenants.
- Tenant context leaking between requests.
- Incorrect tenant selection when users belong to multiple tenants.
- Administrative operations that bypass tenant restrictions unintentionally.

For PostgreSQL applications, inspect:

- Tenant predicates in queries.
- Row-Level Security (RLS) policies where used.
- Correct tenant context setup before database operations.
- Transaction and connection-pool behavior.
- Whether tenant context is reset or safely isolated when connections are reused.

Do not assume RLS exists or is enabled. Verify the migrations, policies, connection setup, and relevant queries.

## 5. JWT and Claims Handling

Check for:

- Trusting unverified JWT claims.
- Incorrect extraction of user, tenant, role, or permission claims.
- Missing validation of required claims.
- Confusing token identity with application-level authorization.
- Incorrect handling of token expiration.
- Using stale authorization claims after permissions have changed, where immediate revocation is required.
- Accepting tokens from an unexpected issuer or audience.

Do not assume that a claim is trustworthy merely because it is present in the decoded token. Verify the token validation flow.

## 6. Service-Level Authorization

Check whether authorization is enforced consistently across all entry points.

Look for:

- Business services callable through routes with different authorization requirements.
- Authorization implemented only in frontend code.
- Sensitive service methods that rely on callers to enforce permissions without a clear contract.
- Background jobs or scheduled tasks bypassing required access restrictions.
- Internal APIs that expose privileged operations without appropriate protection.

Consider the complete call path before concluding that authorization is missing.

## 7. Authentication and Authorization in Async Workflows

Check for:

- Jobs that lose tenant or user context when enqueued.
- Worker operations that trust unvalidated identity or tenant metadata.
- Privileged actions executed using the wrong service identity.
- Authorization decisions made before a long-running operation but not revalidated when required.
- Messages that allow callers to influence privileged worker behavior.

Distinguish user-initiated jobs from trusted system jobs. Not every background job requires an end-user JWT.

## 8. Common False Positives

Do not report:

- Missing controller guards when a verified global guard protects the route.
- Missing tenant predicates when an effective and correctly configured RLS policy enforces isolation.
- Missing ownership checks when an equivalent centralized authorization mechanism is proven.
- Client-visible role information when it is not used as the source of authorization.
- Public endpoints that are intentionally public.
- Internal system operations merely because they do not carry an end-user token.

## Finding Requirements

Every finding must establish:

1. Which identity or permission is involved.
2. Which resource or operation is insufficiently protected.
3. How an unauthorized caller can reach the operation.
4. The realistic impact, such as cross-user access, cross-tenant data exposure, or privilege escalation.
5. The exact changed-line reference responsible for the defect.
6. A practical remediation.

## Review Mindset

Trace authorization from the incoming request through guards, decorators, controllers, services, repositories, and database policies.

Never conclude that an operation is secure merely because a JWT is present.

Authentication establishes who the caller is. Authorization determines what that caller is allowed to do.
