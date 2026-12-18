import { Link } from 'react-router-dom';
import { Activity, CalendarClock, MessageSquareReply, ClipboardCheck, FileCode2, Plus, Send, Trophy, Users, XCircle } from 'lucide-react';
import api, { STATUSES, unwrap } from '../api/client.js';
import useFetch from '../hooks/useFetch.js';
import { useAuth } from '../context/AuthContext.jsx';
import Loading from '../components/Loading.jsx';
import ErrorState from '../components/ErrorState.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { daysUntil, formatDate, statusClass } from '../utils/format.js';

const STATUS_ICONS = { Applied: Send, OA: FileCode2, Interview: Users, Offer: Trophy, Rejected: XCircle };

function Pipeline({ counts, total }) {
  const c = (s) => counts[s] || 0;
  const responded = c('OA') + c('Interview') + c('Offer') + c('Rejected');
  const active = c('Applied') + c('OA') + c('Interview');
  const pct = (n) => (total ? Math.round((n / total) * 100) : 0);
  const metrics = [
    { label: 'Response rate', value: `${pct(responded)}%`, hint: `${responded} of ${total} heard back`, Icon: MessageSquareReply },
    { label: 'Active', value: active, hint: 'Applied, OA or interviewing', Icon: Activity },
    { label: 'Offers', value: c('Offer'), hint: `${pct(c('Offer'))}% of applications`, Icon: Trophy },
  ];
  return (
    <section className="card">
      <h2>Pipeline</h2>
      <div className="pipeline-bar" role="img"
        aria-label={STATUSES.map((s) => `${s} ${c(s)}`).join(', ')}>
        {STATUSES.filter((s) => c(s) > 0).map((s) => (
          <span key={s} className={`pipeline-seg seg-${s.toLowerCase()}`}
            style={{ flexGrow: c(s) }} title={`${s}: ${c(s)} (${pct(c(s))}%)`} />
        ))}
      </div>
      <ul className="pipeline-legend">
        {STATUSES.map((s) => (
          <li key={s}><span className={`legend-dot seg-${s.toLowerCase()}`} />{s} <strong>{c(s)}</strong></li>
        ))}
      </ul>
      <div className="metric-grid">
        {metrics.map(({ label, value, hint, Icon }) => (
          <div key={label} className="metric">
            <span className="metric-icon"><Icon size={18} /></span>
            <div>
              <div className="metric-value">{value}</div>
              <div className="metric-label">{label}</div>
              <div className="muted metric-hint">{hint}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => unwrap(api.get('/dashboard')), []);

  if (loading) return <Loading label="Loading dashboard…" rows={4} />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const firstName = (user?.name || '').split(' ')[0];

  return (
    <div className="fade-in">
      <section className="hero">
        <div>
          <h1>Hi{firstName ? `, ${firstName}` : ''} 👋</h1>
          <p>
            {data.total === 0
              ? 'Ready to start tracking your placement journey?'
              : `You're tracking ${data.total} application${data.total === 1 ? '' : 's'}. Keep going!`}
          </p>
        </div>
        <Link to="/applications/new" className="btn btn-light"><Plus size={16} /> Add application</Link>
      </section>

      {data.total === 0 ? (
        <div className="card">
          <EmptyState
            title="No applications yet"
            message="Add your first application to see your progress here."
            actionLabel="Add application"
            actionTo="/applications/new"
          />
        </div>
      ) : (
        <>
          <section className="stat-grid">
            {STATUSES.map((s) => {
              const Icon = STATUS_ICONS[s] || ClipboardCheck;
              return (
                <Link key={s} to={`/applications?status=${s}`} className={`card stat stat-${s.toLowerCase()}`}>
                  <span className="stat-icon"><Icon size={20} /></span>
                  <strong>{data.statusCounts[s]}</strong>
                  <span className="stat-label">{s}</span>
                </Link>
              );
            })}
          </section>

          <Pipeline counts={data.statusCounts} total={data.total} />

          <section className="card">
            <div className="section-header">
              <h2><CalendarClock size={18} /> Deadlines in the next {data.window.days} days</h2>
            </div>
            {data.upcomingDeadlines.length === 0 ? (
              <p className="muted">No open deadlines this week. 🎉</p>
            ) : (
              <ul className="deadline-list">
                {data.upcomingDeadlines.map((a) => {
                  const d = daysUntil(a.deadline);
                  return (
                    <li key={a._id}>
                      <Link to={`/applications/${a._id}`} className="deadline-item">
                        <span className="company-avatar">{a.company.charAt(0).toUpperCase()}</span>
                        <span className="deadline-main">
                          <strong>{a.company}</strong>
                          <span className="muted">{a.role}</span>
                        </span>
                        <span className={statusClass(a.status)}>{a.status}</span>
                        <span className={d <= 2 ? 'chip chip-danger' : 'chip'}>
                          {formatDate(a.deadline)} · {d <= 0 ? 'today' : `in ${d} day${d === 1 ? '' : 's'}`}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
