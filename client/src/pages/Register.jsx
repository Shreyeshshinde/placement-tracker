import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { parseError } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { Briefcase } from 'lucide-react';
import Field from '../components/Field.jsx';

export default function Register() {
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState({ message: '', fieldErrors: {} });
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError({ message: '', fieldErrors: {} });
    try {
      await register(form.name, form.email, form.password);
      toast.success('Account created. Welcome!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(parseError(err));
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-card card fade-in">
      <div className="auth-logo"><Briefcase size={22} /></div>
      <h1>Create account</h1>
      <p className="muted auth-sub">Start tracking every application in one place.</p>
      {error.message && <div className="alert alert-error" role="alert">{error.message}</div>}
      <form onSubmit={onSubmit} noValidate>
        <Field label="Name" name="name" autoComplete="name" required
          value={form.name} onChange={onChange} error={error.fieldErrors.name} />
        <Field label="Email" name="email" type="email" autoComplete="email" required
          value={form.email} onChange={onChange} error={error.fieldErrors.email} />
        <Field label="Password (min 6 characters)" name="password" type="password" autoComplete="new-password" required
          value={form.password} onChange={onChange} error={error.fieldErrors.password} />
        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Register'}
        </button>
      </form>
      <p className="muted">Already registered? <Link to="/login">Log in</Link></p>
    </div>
  );
}
