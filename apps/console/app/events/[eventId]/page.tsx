import { ReplayButton } from '../../../components/replay-button';
import { apiGet } from '../../../lib/api';

type EventDetail = {
  id: string;
  provider: string;
  externalEventId: string;
  eventType: string;
  status: string;
  signatureValid: boolean;
  payload: unknown;
  headers: unknown;
  receivedAt: string;
  processingAttempts: number;
  lastErrorCode: string | null;
  lastErrorMessage: string | null;
  attempts: Array<{
    id: string;
    attemptNumber: number;
    status: string;
    durationMs: number | null;
    errorCode: string | null;
    errorMessage: string | null;
  }>;
  replay: {
    allowed: boolean;
    message: string;
  };
};

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const event = await apiGet<EventDetail>(`/events/${eventId}`);

  return (
    <div className="stack">
      <section className="hero">
        <div className="eyebrow">{event.provider}</div>
        <h1>{event.eventType}</h1>
        <p className="lead">
          External ID {event.externalEventId}. Received{' '}
          {new Date(event.receivedAt).toLocaleString()}.
        </p>
      </section>

      <section className="grid">
        <div className="panel">
          <h2>Status</h2>
          <span className={`status ${event.status}`}>{event.status}</span>
          <p className="muted">{event.replay.message}</p>
          <ReplayButton eventId={event.id} disabled={!event.replay.allowed} />
        </div>
        <div className="panel">
          <h2>Last safe error</h2>
          <p>{event.lastErrorCode ?? 'None'}</p>
          <p className="muted">{event.lastErrorMessage ?? 'No failure recorded.'}</p>
        </div>
        <div className="panel">
          <h2>Attempts</h2>
          <p>{event.processingAttempts}</p>
          <p className="muted">Signature valid: {event.signatureValid ? 'yes' : 'no'}</p>
        </div>
      </section>

      <section className="panel">
        <h2>Processing attempts</h2>
        <table className="table">
          <thead>
            <tr>
              <th>#</th>
              <th>Status</th>
              <th>Duration</th>
              <th>Error</th>
            </tr>
          </thead>
          <tbody>
            {event.attempts.map((attempt) => (
              <tr key={attempt.id}>
                <td>{attempt.attemptNumber}</td>
                <td>{attempt.status}</td>
                <td>{attempt.durationMs ?? 0}ms</td>
                <td>
                  {attempt.errorCode ?? 'None'}
                  {attempt.errorMessage ? (
                    <div className="muted">{attempt.errorMessage}</div>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="grid">
        <div className="panel">
          <h2>Safe headers</h2>
          <pre>{JSON.stringify(event.headers, null, 2)}</pre>
        </div>
        <div className="panel">
          <h2>Payload</h2>
          <pre>{JSON.stringify(event.payload, null, 2)}</pre>
        </div>
      </section>
    </div>
  );
}
