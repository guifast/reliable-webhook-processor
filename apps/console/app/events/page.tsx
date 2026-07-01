import Link from 'next/link';
import { apiGet } from '../../lib/api';

type EventListItem = {
  id: string;
  provider: string;
  externalEventId: string;
  eventType: string;
  status: string;
  receivedAt: string;
  processingAttempts: number;
  lastErrorCode: string | null;
};

type EventListResponse = {
  total: number;
  items: EventListItem[];
};

export default async function EventsPage() {
  const data = await apiGet<EventListResponse>('/events?pageSize=50');

  return (
    <div className="stack">
      <section className="hero">
        <div className="eyebrow">Event inspection</div>
        <h1>Webhook events</h1>
        <p className="lead">{data.total} events received by the local processor.</p>
      </section>

      <section className="panel">
        <table className="table">
          <thead>
            <tr>
              <th>Status</th>
              <th>Provider</th>
              <th>Event</th>
              <th>External ID</th>
              <th>Attempts</th>
              <th>Received</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((event) => (
              <tr key={event.id}>
                <td>
                  <span className={`status ${event.status}`}>{event.status}</span>
                </td>
                <td>{event.provider}</td>
                <td>
                  <Link href={`/events/${event.id}`}>{event.eventType}</Link>
                  {event.lastErrorCode ? <div className="muted">{event.lastErrorCode}</div> : null}
                </td>
                <td>{event.externalEventId}</td>
                <td>{event.processingAttempts}</td>
                <td>{new Date(event.receivedAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
