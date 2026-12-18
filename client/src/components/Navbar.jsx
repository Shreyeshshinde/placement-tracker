import { NavLink, useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const handleLogout = () => {
    logout();
    toast.success('Logged out');
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <NavLink to="/" className="brand">Placement Tracker</NavLink>
        {isAuthenticated ? (
          <nav>
            <NavLink to="/dashboard">Dashboard</NavLink>
            <NavLink to="/applications" end>Applications</NavLink>
            <NavLink to="/applications/new">+ New</NavLink>
            <span className="muted">{user?.name}</span>
            <button type="button" className="btn btn-link" onClick={handleLogout}>Log out</button>
          </nav>
        ) : (
          <nav>
            <NavLink to="/login">Log in</NavLink>
            <NavLink to="/register">Register</NavLink>
          </nav>
        )}
      </div>
    </header>
  );
}
