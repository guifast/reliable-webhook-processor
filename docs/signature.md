# Signature Verification

Generic HMAC signs `timestamp.rawBody` with SHA-256 and sends the result in
`x-webhook-signature`.

Demo Commerce signs `rawBody.timestamp` and sends the result in `demo-signature`.

The verifier uses raw request bytes, timestamp tolerance and timing-safe comparison. Signature
headers are not persisted. Secrets are read from environment variables and never logged.
