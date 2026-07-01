# Security

This project is a production-oriented reference implementation, not a complete security guarantee.

Implemented controls:

- HMAC SHA-256 signature verification;
- timing-safe signature comparison;
- timestamp tolerance;
- 1 MB default payload limit;
- rate limiting;
- provider-specific secrets;
- environment validation;
- Helmet and constrained CORS;
- request IDs;
- safe error responses;
- sensitive-header filtering;
- no signature, authorization header or cookie persistence;
- no stack traces in normal API responses.
