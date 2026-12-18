import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { parseError } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { Briefcase } from 'lucide-react';
import Field from '../components/Field.jsx';

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState({ message: '', fieldErrors: {} });
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from?.pathname || '/dashboard';
  if (isAuthenticated) return <Navigate to={from} replace />;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError({ message: '', fieldErrors: {} });
    try {
      await login(form.email, form.password);
      toast.success('Welcome back!');
      navigate(from, { replace: true });
    } catch (err) {
      setError(parseError(err));
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-card card fade-in">
      <div className="auth-logo"><Briefcase size={22} /></div>
      <h1>Log in</h1>
      <p className="muted auth-sub">Welcome back — sign in to your tracker.</p>
      {error.message && <div className="alert alert-error" role="alert">{error.message}</div>}
      <form onSubmit={onSubmit} noValidate>
        <Field label="Email" name="email" type="email" autoComplete="email" required
          value={form.email} onChange={onChange} error={error.fieldErrors.email} />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required
          value={form.password} onChange={onChange} error={error.fieldErrors.password} />
        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p className="muted">No account? <Link to="/register">Register</Link></p>
    </div>
  );
}
