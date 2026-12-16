import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="nav-container">
        <Link to="/" className="nav-logo">
          <span className="logo-icon">🏠</span>
          <span className="logo-text">True Owner</span>
        </Link>

        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)}>
          ☰
        </button>

        <div className={`nav-links ${menuOpen ? 'active' : ''}`}>
          <Link to="/properties?purpose=SALE" className="nav-link" onClick={() => setMenuOpen(false)}>Buy</Link>
          <Link to="/properties?purpose=RENT" className="nav-link" onClick={() => setMenuOpen(false)}>Rent</Link>
          <Link to="/properties?purpose=LEASE" className="nav-link" onClick={() => setMenuOpen(false)}>Lease</Link>
          <Link to="/post-property" className="nav-link nav-post-btn" onClick={() => setMenuOpen(false)}>
            Post Property <span className="free-badge">FREE</span>
          </Link>

          {user ? (
            <div className="nav-user">
              <Link to="/dashboard" className="nav-link" onClick={() => setMenuOpen(false)}>Dashboard</Link>
              <span className="user-name">
                {user.name} ({user.role === 'SELLER' ? 'Seller' : 'Buyer'})
              </span>
              <button onClick={handleLogout} className="btn-logout">Logout</button>
            </div>
          ) : (
            <div className="nav-auth">
              <Link to="/login" className="nav-link btn-login" onClick={() => setMenuOpen(false)}>Login</Link>
              <Link to="/register" className="nav-link btn-signup" onClick={() => setMenuOpen(false)}>Sign Up</Link>
              <Link to="/login?role=seller" className="nav-link btn-login" onClick={() => setMenuOpen(false)}>Seller Login</Link>
              <Link to="/register?role=seller" className="nav-link btn-signup" onClick={() => setMenuOpen(false)}>Seller Sign Up</Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
