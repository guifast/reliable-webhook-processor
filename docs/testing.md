# Testing

Unit tests cover crypto helpers, provider behavior and retry classification.

Integration tests use the Nest app with a real PostgreSQL database and cover accepted webhooks,
rejected signatures, expired timestamps, malformed payloads, unknown providers, persistence,
processing, duplicate delivery, retry, dead-letter, replay and readiness.

E2E tests cover a full valid flow and transient-failure flow.
