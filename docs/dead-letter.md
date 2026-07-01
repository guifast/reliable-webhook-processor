# Dead Letter

Dead-lettered events remain queryable with payload, safe headers, attempts and safe failure history.

Replay endpoint:

```http
POST /events/:eventId/replay
```

Rules:

- invalid-signature events cannot be replayed;
- currently processing events cannot be replayed;
- queued or retrying events are already active;
- successful events can be replayed through the idempotent safe path;
- dead-lettered events are requeued and keep their original received time.
