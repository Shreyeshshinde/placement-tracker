import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import api, { STATUSES, parseError, unwrap } from '../api/client.js';
import useFetch from '../hooks/useFetch.js';
import Loading from '../components/Loading.jsx';
import ErrorState from '../components/ErrorState.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { useConfirm } from '../context/ConfirmContext.jsx';
import { useCelebrate } from '../context/CelebrationContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, statusClass } from '../utils/format.js';

const LIMIT = 10;
const DEFAULT_SORT = '-createdAt';

export default function ApplicationsList() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const q = params.get('q') || '';
  const page = Number(params.get('page')) || 1;
  const sort = params.get('sort') || DEFAULT_SORT;
  const [search, setSearch] = useState(q);
  const [actionError, setActionError] = useState('');
  const toast = useToast();
  const confirm = useConfirm();
  const celebrate = useCelebrate();

  const { data, loading, error, reload, setData } = useFetch(
    () => unwrap(api.get('/applications', {
      params: { status: status || undefined, q: q || undefined, page, limit: LIMIT, sort },
    })),
    [status, q, page, sort]
  );

  // Debounce the search box into the URL.
  useEffect(() => {
    const t = setTimeout(() => {
      if (search !== q) update({ q: search, page: '' });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function update(changes) {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next);
  }

  // Optimistic status change: update the row now, roll back if the API refuses.
  // Click a header: ascending first, then descending, then back to ascending.
  function toggleSort(field) {
    const next = sort === field ? `-${field}` : field;
    update({ sort: next === DEFAULT_SORT ? '' : next, page: '' });
  }

  function SortHeader({ field, children }) {
    const active = sort === field || sort === `-${field}`;
    const Icon = !active ? ArrowUpDown : sort.startsWith('-') ? ArrowDown : ArrowUp;
    return (
      <th aria-sort={active ? (sort.startsWith('-') ? 'descending' : 'ascending') : 'none'}>
        <button type="button" className={active ? 'sort-btn sort-active' : 'sort-btn'} onClick={() => toggleSort(field)}>
          {children} <Icon size={13} />
        </button>
      </th>
    );
  }

  async function handleStatusChange(app, newStatus) {
    const previous = app.status;
    if (newStatus === previous) return;
    const setRowStatus = (s) => setData((d) => ({
      ...d, items: d.items.map((x) => (x._id === app._id ? { ...x, status: s } : x)),
    }));
    setRowStatus(newStatus);
    try {
      await api.patch(`/applications/${app._id}`, { status: newStatus });
      if (!celebrate(newStatus, app.company)) toast.success(`${app.company} moved to ${newStatus}`);
      // Under a status filter the row no longer belongs on this page.
      if (status && status !== newStatus) reload();
    } catch (err) {
      setRowStatus(previous);
      toast.error(parseError(err).message || 'Could not update status');
    }
  }

  async function handleDelete(app) {
    if (!(await confirm({ title: `Delete ${app.company}?`, message: `${app.role} and all its rounds will be permanently deleted.` }))) return;
    setActionError('');
    try {
      await api.delete(`/applications/${app._id}`);
      toast.success(`${app.company} deleted`);
      // If that was the last item on this page, step back a page.
      if (data.items.length === 1 && page > 1) update({ page: String(page - 1) });
      else reload();
    } catch (err) {
      const msg = parseError(err).message;
      setActionError(msg);
      toast.error(msg);
    }
  }

  const filtered = Boolean(status || q);

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1>Applications</h1>
        <Link to="/applications/new" className="btn btn-primary"><Plus size={16} /> Add application</Link>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
          type="search"
          placeholder="Search company, role, location…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search applications"
          />
        </div>
        <select value={status} onChange={(e) => update({ status: e.target.value, page: '' })} aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {actionError && <div className="alert alert-error" role="alert">{actionError}</div>}

      {loading && <Loading label="Loading applications…" />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && data.items.length === 0 && (
        filtered ? (
          <EmptyState
            title="No matching applications"
            message="Try a different search or status."
            actionLabel="Clear filters"
            onAction={() => { setSearch(''); setParams(new URLSearchParams()); }}
          />
        ) : (
          <EmptyState
            title="No applications yet"
            message="Start tracking your placement applications."
            actionLabel="Add application"
            actionTo="/applications/new"
          />
        )
      )}

      {!loading && !error && data.items.length > 0 && (
        <>
          <div className="table-wrap card">
            <table>
              <thead>
                <tr>
                  <SortHeader field="company">Company</SortHeader>
                  <th>Role</th>
                  <SortHeader field="status">Status</SortHeader>
                  <SortHeader field="appliedDate">Applied</SortHeader>
                  <SortHeader field="deadline">Deadline</SortHeader>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.items.map((a) => (
                  <tr key={a._id}>
                    <td><Link to={`/applications/${a._id}`} className="company-cell"><span className="company-avatar">{a.company.charAt(0).toUpperCase()}</span><strong>{a.company}</strong></Link></td>
                    <td>{a.role}</td>
                    <td>
                      <select
                        className={`status-select ${statusClass(a.status)}`}
                        value={a.status}
                        onChange={(e) => handleStatusChange(a, e.target.value)}
                        aria-label={`Change status of ${a.company}`}
                      >
                        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td>{formatDate(a.appliedDate)}</td>
                    <td>{formatDate(a.deadline)}</td>
                    <td className="actions">
                      <Link to={`/applications/${a._id}/edit`} className="icon-btn" title="Edit" aria-label={`Edit ${a.company}`}><Pencil size={16} /></Link>
                      <button type="button" className="icon-btn icon-btn-danger" title="Delete" aria-label={`Delete ${a.company}`} onClick={() => handleDelete(a)}><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.pagination.pages > 1 && (
            <div className="pagination">
              <button type="button" className="btn" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}><ChevronLeft size={16} /> Previous</button>
              <span>Page {page} of {data.pagination.pages}</span>
              <button type="button" className="btn" disabled={page >= data.pagination.pages} onClick={() => update({ page: String(page + 1) })}>Next <ChevronRight size={16} /></button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
