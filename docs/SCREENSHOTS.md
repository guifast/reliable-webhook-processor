# Screenshots

Create screenshots after local setup:

1. Start Postgres, API, worker and console.
2. Run `pnpm webhook:valid`.
3. Open `http://localhost:3334/events` and capture `docs/images/event-list.png`.
4. Open an event detail page and capture `docs/images/event-details.png`.
5. Capture the attempts table as `docs/images/processing-attempts.png`.
6. Run `pnpm webhook:permanent-failure`, open the event and capture
   `docs/images/dead-letter-event.png`.
7. Open `http://localhost:3334/metrics` and capture `docs/images/metrics-summary.png`.

Do not commit screenshots containing secrets or private data.
