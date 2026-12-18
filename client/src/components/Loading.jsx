// Skeleton placeholder: a few shimmering bars, with the label kept for screen readers.
export default function Loading({ label = 'Loading…', rows = 3 }) {
  return (
    <div className="state-loading" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton" style={{ width: `${100 - i * 15}%` }} aria-hidden="true" />
      ))}
    </div>
  );
}
