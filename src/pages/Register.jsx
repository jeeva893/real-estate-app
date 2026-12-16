import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

const Register = () => {
  const navigate = useNavigate();
  const { registerSeller, registerBuyer } = useAuth();
  const [accountType, setAccountType] = useState('buyer');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    address: '',
    city: '',
    district: '',
    state: '',
    pincode: ''
  });
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!formData.name || !formData.email || !formData.phone || !formData.password) {
      setError('Please fill in all required fields');
      return;
    }

    if (formData.password.length < 8 || formData.password.length > 72) {
      setError('Password must be between 8 and 72 characters');
      return;
    }

    if (accountType === 'buyer') {
      if (formData.password !== formData.confirmPassword) {
        setError('Passwords do not match');
        return;
      }
    } else {
      if (!formData.address || !formData.city || !formData.district || !formData.state || !formData.pincode) {
        setError('Please fill in all seller address fields');
        return;
      }
    }

    setSubmitting(true);
    try {
      let res;
      if (accountType === 'buyer') {
        res = await registerBuyer({
          name: formData.name.trim(),
          email: formData.email.trim(),
          mobileNumber: formData.phone.trim(),
          password: formData.password,
          confirmPassword: formData.confirmPassword
        });
      } else {
        res = await registerSeller({
          name: formData.name.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          password: formData.password,
          address: formData.address.trim(),
          state: formData.state.trim(),
          district: formData.district.trim(),
          city: formData.city.trim(),
          pincode: formData.pincode.trim()
        });
      }

      if (res?.requiresLogin) {
        setSuccessMsg('Account created successfully! Please login to continue.');
        setTimeout(() => navigate('/login'), 1200);
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.message || 'Registration failed. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className={`auth-card ${accountType === 'seller' ? 'auth-card-wide' : ''}`}>
        <div className="auth-header">
          <h2>Create Account 🏠</h2>
          <p>Join True Owner as a Buyer or Seller / Broker</p>
        </div>

        {error && <div className="auth-error">{error}</div>}
        {successMsg && <div className="auth-success">{successMsg}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label>I am registering as</label>
            <div className="user-type-selector">
              <button
                type="button"
                className={`type-btn ${accountType === 'buyer' ? 'active' : ''}`}
                onClick={() => setAccountType('buyer')}
              >
                👤 Buyer / Customer
              </button>
              <button
                type="button"
                className={`type-btn ${accountType === 'seller' ? 'active' : ''}`}
                onClick={() => setAccountType('seller')}
              >
                🏢 Seller / Owner / Broker
              </button>
            </div>
          </div>

          <div className="form-group">
            <label>Full Name</label>
            <input
              type="text"
              placeholder="Enter your full name"
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              minLength={2}
              maxLength={120}
              required
            />
          </div>

          <div className="auth-row">
            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>{accountType === 'buyer' ? 'Mobile Number' : 'Phone Number'}</label>
              <input
                type="tel"
                placeholder="9876543210"
                value={formData.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                required
              />
            </div>
          </div>

          {accountType === 'seller' && (
            <>
              <div className="form-group">
                <label>Street Address</label>
                <input
                  type="text"
                  placeholder="House / Office No., Street Name"
                  value={formData.address}
                  onChange={(e) => handleChange('address', e.target.value)}
                  required
                />
              </div>

              <div className="auth-row">
                <div className="form-group">
                  <label>City</label>
                  <input
                    type="text"
                    placeholder="e.g., Bangalore"
                    value={formData.city}
                    onChange={(e) => handleChange('city', e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>District</label>
                  <input
                    type="text"
                    placeholder="e.g., Bangalore Urban"
                    value={formData.district}
                    onChange={(e) => handleChange('district', e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="auth-row">
                <div className="form-group">
                  <label>State</label>
                  <input
                    type="text"
                    placeholder="e.g., Karnataka"
                    value={formData.state}
                    onChange={(e) => handleChange('state', e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Pincode</label>
                  <input
                    type="text"
                    placeholder="e.g., 560034"
                    value={formData.pincode}
                    onChange={(e) => handleChange('pincode', e.target.value)}
                    required
                  />
                </div>
              </div>
            </>
          )}

          <div className={accountType === 'buyer' ? 'auth-row' : 'form-group'}>
            <div className="form-group">
              <label>Password (8+ chars)</label>
              <input
                type="password"
                placeholder="Create a password"
                value={formData.password}
                onChange={(e) => handleChange('password', e.target.value)}
                minLength={8}
                maxLength={72}
                required
              />
            </div>

            {accountType === 'buyer' && (
              <div className="form-group">
                <label>Confirm Password</label>
                <input
                  type="password"
                  placeholder="Confirm password"
                  value={formData.confirmPassword}
                  onChange={(e) => handleChange('confirmPassword', e.target.value)}
                  minLength={8}
                  maxLength={72}
                  required
                />
              </div>
            )}
          </div>

          <button type="submit" className="auth-submit" disabled={submitting}>
            {submitting
              ? 'Creating Account...'
              : `Create ${accountType === 'buyer' ? 'Buyer' : 'Seller'} Account`}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
