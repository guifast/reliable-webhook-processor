# Demo Walkthrough

Recommended 60-120 second recording:

1. Start PostgreSQL, API, worker and console.
2. Open the event console.
3. Send a valid signed webhook.
4. Show the event moving to `SUCCEEDED`.
5. Show the created processing attempt.
6. Send the same webhook again.
7. Show that no duplicate event or business side effect was created.
8. Send a transient-failure event.
9. Show retry attempts.
10. Show eventual success.
11. Send a permanent-failure event.
12. Show `DEAD_LETTERED` status.
13. Replay the dead-letter event.
14. Show the new attempt history.

The video does not need to be committed into Git.
