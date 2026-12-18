import { Link, useNavigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import { ArrowLeft, Calendar, CalendarClock, ExternalLink, IndianRupee, MapPin, Pencil, StickyNote, Tag, Trash2 } from 'lucide-react';
import api, { STATUSES, parseError, unwrap } from '../api/client.js';
import useFetch from '../hooks/useFetch.js';
import Loading from '../components/Loading.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { useConfirm } from '../context/ConfirmContext.jsx';
import { useCelebrate } from '../context/CelebrationContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import RoundsSection from '../components/RoundsSection.jsx';
import { formatDate, statusClass } from '../utils/format.js';

export default function ApplicationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const celebrate = useCelebrate();
  const [deleteError, setDeleteError] = useState('');
  const { data: app, loading, error, reload, setData } = useFetch(() => unwrap(api.get(`/applications/${id}`)), [id]);

  if (loading) return <Loading label="Loading application…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  // Quick status change: no need to open the edit form.
  async function handleStatusChange(newStatus) {
    const previous = app.status;
    if (newStatus === previous) return;
    setData((d) => ({ ...d, status: newStatus }));
    try {
      await api.patch(`/applications/${id}`, { status: newStatus });
      if (!celebrate(newStatus, app.company)) toast.success(`Status changed to ${newStatus}`);
    } catch (err) {
      setData((d) => ({ ...d, status: previous }));
      toast.error(parseError(err).message || 'Could not update status');
    }
  }

  async function handleDelete() {
    if (!(await confirm({ title: `Delete ${app.company}?`, message: `${app.role} and all its rounds will be permanently deleted.` }))) return;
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
    <div className="fade-in">
      <Link to="/applications" className="back-link"><ArrowLeft size={16} /> All applications</Link>
      <div className="page-header">
        <div className="title-block">
          <span className="company-avatar company-avatar-lg">{app.company.charAt(0).toUpperCase()}</span>
          <div>
            <h1>{app.company}</h1>
            <p className="muted subtitle">{app.role}</p>
          </div>
        </div>
        <div className="actions">
          <Link to={`/applications/${id}/edit`} className="btn"><Pencil size={16} /> Edit</Link>
          <button type="button" className="btn btn-danger" onClick={handleDelete}><Trash2 size={16} /> Delete</button>
        </div>
      </div>
      {deleteError && <div className="alert alert-error" role="alert">{deleteError}</div>}

      <section className="card details">
        <dl>
          <dt><Tag size={15} /> Status</dt><dd>
            <select
              className={`status-select ${statusClass(app.status)}`}
              value={app.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              aria-label="Change status"
            >
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </dd>
          <dt><MapPin size={15} /> Location</dt><dd>{app.location || '—'}</dd>
          <dt><IndianRupee size={15} /> CTC</dt><dd>{app.ctc != null ? `${app.ctc} LPA` : '—'}</dd>
          <dt><Calendar size={15} /> Applied</dt><dd>{formatDate(app.appliedDate)}</dd>
          <dt><CalendarClock size={15} /> Deadline</dt><dd>{formatDate(app.deadline)}</dd>
          <dt><ExternalLink size={15} /> Job link</dt>
          <dd>{app.jobLink ? <a href={app.jobLink} target="_blank" rel="noopener noreferrer">{app.jobLink}</a> : '—'}</dd>
          <dt><StickyNote size={15} /> Notes</dt><dd className="pre">{app.notes || '—'}</dd>
        </dl>
      </section>

      <RoundsSection applicationId={id} />
    </div>
  );
}
