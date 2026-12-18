import { Link, useNavigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import api, { parseError, unwrap } from '../api/client.js';
import useFetch from '../hooks/useFetch.js';
import Loading from '../components/Loading.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { useToast } from '../context/ToastContext.jsx';
import RoundsSection from '../components/RoundsSection.jsx';
import { formatDate, statusClass } from '../utils/format.js';

export default function ApplicationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [deleteError, setDeleteError] = useState('');
  const { data: app, loading, error, reload } = useFetch(() => unwrap(api.get(`/applications/${id}`)), [id]);

  if (loading) return <Loading label="Loading application…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  async function handleDelete() {
    if (!window.confirm(`Delete ${app.company} — ${app.role}? Its rounds will be deleted too.`)) return;
    try {
      await api.delete(`/applications/${id}`);
      toast.success(`${app.company} deleted`);
      navigate('/applications');
    } catch (err) {
      const msg = parseError(err).message;
      setDeleteError(msg);
      toast.error(msg);
    }
  }

  return (
    <div>
      <Link to="/applications" className="muted">← All applications</Link>
      <div className="page-header">
        <h1>{app.company} <span className="muted">— {app.role}</span></h1>
        <div className="actions">
          <Link to={`/applications/${id}/edit`} className="btn">Edit</Link>
          <button type="button" className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      {deleteError && <div className="alert alert-error" role="alert">{deleteError}</div>}

      <section className="card details">
        <dl>
          <dt>Status</dt><dd><span className={statusClass(app.status)}>{app.status}</span></dd>
          <dt>Location</dt><dd>{app.location || '—'}</dd>
          <dt>CTC</dt><dd>{app.ctc != null ? `${app.ctc} LPA` : '—'}</dd>
          <dt>Applied</dt><dd>{formatDate(app.appliedDate)}</dd>
          <dt>Deadline</dt><dd>{formatDate(app.deadline)}</dd>
          <dt>Job link</dt>
          <dd>{app.jobLink ? <a href={app.jobLink} target="_blank" rel="noopener noreferrer">{app.jobLink}</a> : '—'}</dd>
          <dt>Notes</dt><dd className="pre">{app.notes || '—'}</dd>
        </dl>
      </section>

      <RoundsSection applicationId={id} />
    </div>
  );
}
