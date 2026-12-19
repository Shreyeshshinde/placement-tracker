import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { STATUSES, parseError, unwrap } from '../api/client.js';
import useFetch from '../hooks/useFetch.js';
import Loading from '../components/Loading.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { useCelebrate } from '../context/CelebrationContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Field from '../components/Field.jsx';
import { toDateInput } from '../utils/format.js';

const EMPTY = {
  company: '', role: '', location: '', ctc: '', appliedDate: toDateInput(new Date()),
  deadline: '', status: 'Applied', jobLink: '', notes: '',
};

export default function ApplicationForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const celebrate = useCelebrate();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState({ message: '', fieldErrors: {} });
  const [submitting, setSubmitting] = useState(false);

  // In edit mode, load the existing application first.
  const { data, loading, error: loadError, reload } = useFetch(
    () => (isEdit ? unwrap(api.get(`/applications/${id}`)) : Promise.resolve(null)),
    [id]
  );

  useEffect(() => {
    if (data) {
      setForm({
        company: data.company || '', role: data.role || '', location: data.location || '',
        ctc: data.ctc ?? '', appliedDate: toDateInput(data.appliedDate), deadline: toDateInput(data.deadline),
        status: data.status, jobLink: data.jobLink || '', notes: data.notes || '',
      });
    }
  }, [data]);

  if (isEdit && loading) return <Loading label="Loading application…" />;
  if (isEdit && loadError) return <ErrorState message={loadError} onRetry={reload} />;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Mirrors the server rule so the user sees it before submitting.
  const dateError = form.deadline && form.appliedDate && form.deadline < form.appliedDate
    ? 'Deadline must be on or after the applied date' : '';

  const onSubmit = async (e) => {
    e.preventDefault();
    if (dateError) return;
    setSubmitting(true);
    setError({ message: '', fieldErrors: {} });
    try {
      const payload = { ...form };
      // On create an empty CTC is just omitted; on edit '' tells the API to clear it.
      if (payload.ctc === '' && !isEdit) delete payload.ctc;
      const saved = isEdit
        ? await unwrap(api.patch(`/applications/${id}`, payload))
        : await unwrap(api.post('/applications', payload));
      // Pop-up only when the status actually changed (or a new application starts past Applied).
      const statusChanged = isEdit ? data && saved.status !== data.status : saved.status !== 'Applied';
      if (!(statusChanged && celebrate(saved.status, saved.company))) {
        toast.success(isEdit ? 'Changes saved' : `${saved.company} added`);
      }
      navigate(`/applications/${saved._id}`);
    } catch (err) {
      const parsed = parseError(err);
      setError(parsed);
      toast.error(parsed.message || 'Could not save application');
      setSubmitting(false);
    }
  };

  const fe = error.fieldErrors;
  return (
    <div className="card form-card fade-in">
      <h1>{isEdit ? 'Edit application' : 'New application'}</h1>
      {error.message && <div className="alert alert-error" role="alert">{error.message}</div>}
      <form onSubmit={onSubmit} noValidate className="grid-form">
        <Field label="Company *" name="company" value={form.company} onChange={onChange} error={fe.company} required />
        <Field label="Role *" name="role" value={form.role} onChange={onChange} error={fe.role} required />
        <Field label="Location" name="location" value={form.location} onChange={onChange} error={fe.location} />
        <Field label="CTC (LPA)" name="ctc" type="number" min="0" step="0.1" value={form.ctc} onChange={onChange} error={fe.ctc} />
        <Field label="Applied date" name="appliedDate" type="date" value={form.appliedDate} onChange={onChange} error={fe.appliedDate} />
        <Field label="Deadline" name="deadline" type="date" min={form.appliedDate || undefined}
          value={form.deadline} onChange={onChange} error={dateError || fe.deadline} />
        <Field label="Status" name="status" as="select" value={form.status} onChange={onChange} error={fe.status}>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </Field>
        <Field label="Job link" name="jobLink" type="url" placeholder="https://…" value={form.jobLink} onChange={onChange} error={fe.jobLink} />
        <Field label="Notes" name="notes" as="textarea" rows={4} value={form.notes} onChange={onChange} error={fe.notes} className="span-2" />
        <div className="form-actions span-2">
          <Link to={isEdit ? `/applications/${id}` : '/applications'} className="btn">Cancel</Link>
          <button type="submit" className="btn btn-primary" disabled={submitting || Boolean(dateError)}>
            {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Create application'}
          </button>
        </div>
      </form>
    </div>
  );
}
