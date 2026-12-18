import { Link } from 'react-router-dom';
import api, { STATUSES, unwrap } from '../api/client.js';
import useFetch from '../hooks/useFetch.js';
import Loading from '../components/Loading.jsx';
import ErrorState from '../components/ErrorState.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { daysUntil, formatDate, statusClass } from '../utils/format.js';

export default function Dashboard() {
  const { data, loading, error, reload } = useFetch(() => unwrap(api.get('/dashboard')), []);

  if (loading) return <Loading label="Loading dashboard…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  if (data.total === 0) {
    return (
      <EmptyState
        title="No applications yet"
        message="Add your first application to see your progress here."
        actionLabel="Add application"
        actionTo="/applications/new"
      />
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1>Dashboard</h1>
        <span className="muted">{data.total} application{data.total === 1 ? '' : 's'}</span>
      </div>

      <section className="stat-grid">
        {STATUSES.map((s) => (
          <Link key={s} to={`/applications?status=${s}`} className="card stat">
            <span className={statusClass(s)}>{s}</span>
            <strong>{data.statusCounts[s]}</strong>
          </Link>
        ))}
      </section>

      <section className="card">
        <h2>Deadlines in the next {data.window.days} days</h2>
        {data.upcomingDeadlines.length === 0 ? (
          <p className="muted">No open deadlines this week.</p>
        ) : (
          <ul className="list">
            {data.upcomingDeadlines.map((a) => {
              const d = daysUntil(a.deadline);
              return (
                <li key={a._id}>
                  <Link to={`/applications/${a._id}`}>
                    <strong>{a.company}</strong> — {a.role}
                  </Link>
                  <span className={statusClass(a.status)}>{a.status}</span>
                  <span className={d <= 2 ? 'due due-soon' : 'due'}>
                    {formatDate(a.deadline)} ({d <= 0 ? 'today' : `in ${d} day${d === 1 ? '' : 's'}`})
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
