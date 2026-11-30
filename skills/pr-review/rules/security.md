
# Security Review Rules

## Objective

Identify security vulnerabilities introduced or materially affected by the Pull Request.

Prioritize exploitable vulnerabilities and concrete security boundaries over theoretical concerns.

## 1. Injection Vulnerabilities

Check for:

- SQL injection caused by dynamically constructed SQL.
- Command injection through shell execution APIs.
- NoSQL injection through untrusted query objects.
- Cross-site scripting where backend-generated content is rendered unsafely.
- Template injection caused by untrusted template expressions.

Review whether parameterized queries, safe APIs, and appropriate escaping are used.

Do not report parameterized queries as vulnerable merely because they contain user-controlled values.

## 2. Secrets and Credential Exposure

Check for:

- API keys, passwords, tokens, and private keys committed to source code.
- Secrets exposed through API responses.
- Credentials written to application logs.
- Sensitive values included in exception messages.
- Insecure storage or transmission of credentials.

Distinguish actual secrets from test fixtures, placeholders, and clearly fake examples.

## 3. Server-Side Request Forgery (SSRF)

Check for:

- HTTP requests made using user-controlled URLs.
- Missing validation of URL schemes, hosts, and destinations.
- Access to internal services or cloud metadata endpoints.
- Redirect handling that bypasses destination validation.
- DNS resolution and rebinding risks where relevant.

Consider the application's actual network and deployment context before reporting SSRF.

## 4. Path Traversal and File Operations

Check for:

- User-controlled file paths.
- Directory traversal using `../` or encoded equivalents.
- Unsafe file uploads and downloads.
- Missing filename or file-type validation.
- File operations that escape intended storage directories.

Consider path normalization and canonical path validation.

## 5. Authentication and Authorization Boundaries

Check whether sensitive operations rely on trusted identity and authorization decisions.

Look for:

- Trusting user-supplied user IDs or tenant IDs.
- Missing authorization checks on resource access.
- Privileged operations exposed to unauthorized callers.
- Security decisions based only on frontend validation.
- Improper validation of authentication tokens.

Detailed authorization rules belong in the authentication and authorization rule file.

## 6. Insecure Deserialization and Input Handling

Check for:

- Deserializing untrusted data into executable or privileged objects.
- Unsafe object merging.
- Prototype pollution risks.
- Missing validation of externally supplied payloads.
- Trusting webhook payloads without verifying authenticity.

Consider the actual deserialization library and runtime behavior.

## 7. Sensitive Information Exposure

Check for:

- Personal information or credentials in logs.
- Internal stack traces exposed to clients.
- Sensitive database fields returned unnecessarily.
- Error responses revealing infrastructure or secrets.
- Excessive information in debugging endpoints.

Do not report harmless operational metadata without a realistic security impact.

## 8. Cryptography and Transport Security

Check for:

- Weak or deprecated cryptographic algorithms.
- Hardcoded encryption keys.
- Insecure random number generation for security-sensitive values.
- Incorrect signature verification.
- Improper TLS or certificate validation.
- Incorrect password hashing practices.

Do not recommend custom cryptography when established libraries are available.

## 9. External Integrations and Webhooks

Check for:

- Missing webhook signature verification.
- Non-constant-time signature comparisons where timing attacks are relevant.
- Missing replay protection for security-sensitive webhook operations.
- Trusting external API responses without validation.
- Exposing integration credentials or tokens.

Evaluate whether replay protection is necessary for the specific integration and threat model.

## Finding Requirements

A security finding must include:

1. The affected code and exact changed-line reference.
2. The attack or misuse scenario.
3. The security boundary being bypassed or weakened.
4. The realistic impact.
5. A practical remediation.

Assign severity based on exploitability and impact.

Do not report:

- Hypothetical vulnerabilities without an identifiable attack path.
- Missing security controls that are already enforced by trusted surrounding code.
- Generic recommendations unrelated to the changed code.
- Security concerns based solely on naming or assumptions.

## Review Mindset

Think like an attacker, but report like a responsible senior engineer.

Explain how the vulnerability can actually occur, not merely which security best practice might be missing.
