# Retries

Retryable failures are temporary conditions. Non-retryable failures are invalid or permanent
business conditions.

The demo policy allows three attempts. Delays use a small exponential-style sequence with jitter:
immediate, 5s, 15s, 45s and 2m.

`demo.transient_failure` is development-only and succeeds on the third processing attempt.
`demo.permanent_failure` is development-only and moves to `DEAD_LETTERED`.
