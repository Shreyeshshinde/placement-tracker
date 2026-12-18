import { NavLink, useNavigate } from 'react-router-dom';
import { Briefcase, LayoutDashboard, List, LogOut, Moon, Plus, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const { theme, toggle } = useTheme();
  const themeBtn = (
    <button type="button" className="icon-btn" onClick={toggle}
      title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );

  const handleLogout = () => {
    logout();
    toast.success('Logged out');
    navigate('/login');
  };

  const initial = (user?.name || '?').trim().charAt(0).toUpperCase();

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <NavLink to="/" className="brand">
          <span className="brand-mark"><Briefcase size={18} /></span>
          Placement Tracker
        </NavLink>
        {isAuthenticated ? (
          <nav>
            <NavLink to="/dashboard" className="nav-link"><LayoutDashboard size={16} /><span>Dashboard</span></NavLink>
            <NavLink to="/applications" end className="nav-link"><List size={16} /><span>Applications</span></NavLink>
            <NavLink to="/applications/new" className="btn btn-primary btn-small nav-new"><Plus size={16} /><span>New</span></NavLink>
            {themeBtn}
            <div className="user-chip" title={user?.email}>
              <span className="avatar">{initial}</span>
              <span className="user-name">{user?.name}</span>
            </div>
            <button type="button" className="icon-btn" onClick={handleLogout} title="Log out" aria-label="Log out">
              <LogOut size={18} />
            </button>
          </nav>
        ) : (
          <nav>
            {themeBtn}
            <NavLink to="/login" className="nav-link">Log in</NavLink>
            <NavLink to="/register" className="btn btn-primary btn-small">Get started</NavLink>
          </nav>
        )}
      </div>
    </header>
  );
}
