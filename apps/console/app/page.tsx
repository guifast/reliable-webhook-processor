import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="stack">
      <section className="hero">
        <div className="eyebrow">Local development console</div>
        <h1>Inspect reliable webhook processing.</h1>
        <p className="lead">
          A restrained console for validating signature checks, durable queueing, idempotent
          processing, retries, dead-letter handling and manual replay during local development.
        </p>
      </section>

      <section className="grid">
        <Link className="panel" href="/events">
          <h2>Events</h2>
          <p className="muted">
            Review received events, status, safe headers, payloads and attempts.
          </p>
        </Link>
        <Link className="panel" href="/metrics">
          <h2>Metrics</h2>
          <p className="muted">Check processing totals by provider, event type and status.</p>
        </Link>
        <div className="panel">
          <h2>Architecture</h2>
          <p className="muted">
            Webhook API verifies signatures and persists events, pg-boss runs durable jobs, and
            Prisma records attempts, projections and replay audit entries.
          </p>
        </div>
      </section>

      <section className="panel">
        <strong>Local only.</strong>{' '}
        <span className="muted">
          This console intentionally has no authentication, billing, user management or production
          dashboard behavior.
        </span>
      </section>
    </div>
  );
}
