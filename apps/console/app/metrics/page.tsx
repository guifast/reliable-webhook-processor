import { apiGet } from '../../lib/api';

type MetricsSummary = {
  totalReceived: number;
  averageProcessingDurationMs: number;
  byStatus: Record<string, number>;
  byProvider: Record<string, number>;
  byEventType: Record<string, number>;
};

function MetricMap({ title, data }: { title: string; data: Record<string, number> }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      <table className="table">
        <tbody>
          {Object.entries(data).map(([key, value]) => (
            <tr key={key}>
              <td>{key}</td>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export default async function MetricsPage() {
  const metrics = await apiGet<MetricsSummary>('/metrics/summary');

  return (
    <div className="stack">
      <section className="hero">
        <div className="eyebrow">Processing summary</div>
        <h1>Metrics</h1>
        <p className="lead">
          {metrics.totalReceived} events received. Average processing duration{' '}
          {Math.round(metrics.averageProcessingDurationMs)}ms.
        </p>
      </section>

      <div className="grid">
        <MetricMap title="By status" data={metrics.byStatus} />
        <MetricMap title="By provider" data={metrics.byProvider} />
        <MetricMap title="By event type" data={metrics.byEventType} />
      </div>
    </div>
  );
}
