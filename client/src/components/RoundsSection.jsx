import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import api, { parseError, unwrap } from '../api/client.js';
import useFetch from '../hooks/useFetch.js';
import Loading from './Loading.jsx';
import ErrorState from './ErrorState.jsx';
import EmptyState from './EmptyState.jsx';
import { useConfirm } from '../context/ConfirmContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Field from './Field.jsx';
import { formatDate, toDateInput } from '../utils/format.js';

const EMPTY = { date: '', type: '', outcome: '' };

export default function RoundsSection({ applicationId }) {
  const { data: rounds, loading, error, reload } = useFetch(
    () => unwrap(api.get(`/applications/${applicationId}/rounds`)),
    [applicationId]
  );
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null); // null = adding, id = editing
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState({ message: '', fieldErrors: {} });
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState('');
  const toast = useToast();
  const confirm = useConfirm();

  const openAdd = () => {
    setForm(EMPTY);
    setEditingId(null);
    setFormError({ message: '', fieldErrors: {} });
    setShowForm(true);
  };
  const openEdit = (r) => {
    setForm({ date: toDateInput(r.date), type: r.type, outcome: r.outcome || '' });
    setEditingId(r._id);
    setFormError({ message: '', fieldErrors: {} });
    setShowForm(true);
  };
  const close = () => setShowForm(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setFormError({ message: '', fieldErrors: {} });
    try {
      if (editingId) await api.patch(`/rounds/${editingId}`, form);
      else await api.post(`/applications/${applicationId}/rounds`, form);
      toast.success(editingId ? 'Round updated' : 'Round added');
      setShowForm(false);
      reload();
    } catch (err) {
      const parsed = parseError(err);
      setFormError(parsed);
      toast.error(parsed.message || 'Could not save round');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(r) {
    if (!(await confirm({ title: 'Delete round?', message: `The ${r.type} round will be permanently deleted.` }))) return;
    setActionError('');
    try {
      await api.delete(`/rounds/${r._id}`);
      toast.success('Round deleted');
      reload();
    } catch (err) {
      const msg = parseError(err).message;
      setActionError(msg);
      toast.error(msg);
    }
  }

  return (
    <section className="card">
      <div className="section-header">
        <h2>Rounds</h2>
        {!showForm && <button type="button" className="btn btn-primary" onClick={openAdd}><Plus size={16} /> Add round</button>}
      </div>

      {showForm && (
        <form onSubmit={onSubmit} noValidate className="round-form">
          {formError.message && <div className="alert alert-error" role="alert">{formError.message}</div>}
          <Field label="Date *" name="date" type="date" value={form.date} onChange={onChange} error={formError.fieldErrors.date} />
          <Field label="Type *" name="type" placeholder="OA, Technical, HR…" value={form.type} onChange={onChange} error={formError.fieldErrors.type} />
          <Field label="Outcome" name="outcome" placeholder="Pending, Cleared, Rejected…" value={form.outcome} onChange={onChange} error={formError.fieldErrors.outcome} />
          <div className="form-actions">
            <button type="button" className="btn" onClick={close}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editingId ? 'Save round' : 'Add round'}
            </button>
          </div>
        </form>
      )}

      {actionError && <div className="alert alert-error" role="alert">{actionError}</div>}

      {loading && <Loading label="Loading rounds…" />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && rounds.length === 0 && !showForm && (
        <EmptyState title="No rounds yet" message="Record OAs, interviews and their outcomes here." actionLabel="Add round" onAction={openAdd} />
      )}
      {!loading && !error && rounds.length > 0 && (
        <ul className="timeline">
          {rounds.map((r) => (
            <li key={r._id}>
              <span className="timeline-dot" aria-hidden="true" />
              <div className="timeline-body">
                <strong>{r.type}</strong>
                <span className="muted">{formatDate(r.date)}</span>
              </div>
              <span className="chip">{r.outcome || 'Pending'}</span>
              <span className="actions">
                <button type="button" className="icon-btn" title="Edit round" aria-label={`Edit ${r.type} round`} onClick={() => openEdit(r)}><Pencil size={16} /></button>
                <button type="button" className="icon-btn icon-btn-danger" title="Delete round" aria-label={`Delete ${r.type} round`} onClick={() => handleDelete(r)}><Trash2 size={16} /></button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
