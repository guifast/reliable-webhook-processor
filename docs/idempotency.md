# Idempotency

Duplicate webhook delivery is expected. The receiver protects against duplicate side effects with:

- unique `provider + externalEventId`;
- safe `200 duplicate` response for repeated delivery;
- worker eligibility checks;
- unique `provider + externalOrderId` projection;
- upsert-based projection writes;
- replay mode that reuses the same idempotent side-effect path.
