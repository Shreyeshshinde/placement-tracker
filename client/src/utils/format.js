export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

// For <input type="date">: YYYY-MM-DD in UTC (dates are stored as UTC midnight).
export const toDateInput = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '');

export const daysUntil = (value) => Math.ceil((new Date(value).getTime() - Date.now()) / 86400000);

export const statusClass = (status) => `badge badge-${String(status).toLowerCase()}`;
