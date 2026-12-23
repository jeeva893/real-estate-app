import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BrandName from '../components/BrandName';
import './Auth.css';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { loginSeller, loginBuyer } = useAuth();
  const accountType = searchParams.get('role') === 'seller' ? 'seller' : 'buyer';
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!formData.email || !formData.password) {
      setError('Please enter your email and password');
      return;
    }

    setSubmitting(true);
    try {
      if (accountType === 'buyer') {
        await loginBuyer({ email: formData.email.trim(), password: formData.password });
      } else {
        await loginSeller({ email: formData.email.trim(), password: formData.password });
      }
      const destination = location.state?.from || '/dashboard';
      navigate(destination, {
        state: location.state?.revealPhone ? { revealPhone: true } : undefined
      });
    } catch (err) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <h2>{accountType === 'seller' ? 'Seller Login' : 'Buyer Login'}</h2>
          <p>Login to your <BrandName /> account</p>
        </div>

        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
            />
          </div>

          <div className="auth-links-row">
            <Link to="/forgot-password" className="auth-forgot-link">
              Forgot password?
            </Link>
          </div>

          <button type="submit" className="auth-submit" disabled={submitting}>
            {submitting ? 'Logging in...' : `Login as ${accountType === 'buyer' ? 'Buyer' : 'Seller'}`}
          </button>
        </form>

        <p className="auth-switch">
          Don't have an account? <Link to={accountType === 'seller' ? '/register?role=seller' : '/register'}>Sign Up</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
