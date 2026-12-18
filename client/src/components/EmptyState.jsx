import { Link } from 'react-router-dom';

export default function EmptyState({ title, message, actionLabel, actionTo, onAction }) {
  return (
    <div className="state state-empty">
      <h3>{title}</h3>
      {message && <p className="muted">{message}</p>}
      {actionLabel && actionTo && <Link to={actionTo} className="btn btn-primary">{actionLabel}</Link>}
      {actionLabel && onAction && (
        <button type="button" className="btn btn-primary" onClick={onAction}>{actionLabel}</button>
      )}
    </div>
  );
}
