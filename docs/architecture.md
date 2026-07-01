# Architecture

The API verifies and persists webhook events before any business side effect. Processing happens in
a worker through pg-boss jobs stored in PostgreSQL.

Transaction boundaries:

- Event ingestion creates one `webhook_events` row before enqueueing a job.
- Processing creates one attempt and marks the event `PROCESSING` before running the handler.
- Successful side effects and success state are committed in the same transaction.
- Failed attempts are recorded before retry or dead-letter state is applied.
- Replay creates a `replay_requests` audit row and requeues the event.
