// Labelled input/select/textarea with its server-side error underneath.
export default function Field({ label, name, error, as = 'input', children, ...props }) {
  const Tag = as;
  return (
    <label className={`field${error ? ' field-invalid' : ''}`}>
      <span>{label}</span>
      <Tag name={name} aria-invalid={Boolean(error)} {...props}>{children}</Tag>
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}
