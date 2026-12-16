import { Link } from 'react-router-dom';
import './Footer.css';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-section">
          <h3 className="footer-logo">🏠 True Owner</h3>
          <p className="footer-desc">
            India's trusted property platform. Buy, sell, or rent properties directly from owners and verified brokers.
          </p>
        </div>

        <div className="footer-section">
          <h4>Quick Links</h4>
          <Link to="/properties?purpose=buy">Buy Property</Link>
          <Link to="/properties?purpose=rent">Rent Property</Link>
          <Link to="/post-property">Post Property</Link>
          <Link to="/properties?type=Commercial">Commercial</Link>
        </div>

        <div className="footer-section">
          <h4>Company</h4>
          <Link to="/">About Us</Link>
          <Link to="/">Careers</Link>
          <Link to="/">Contact</Link>
          <Link to="/">Blog</Link>
        </div>

        <div className="footer-section">
          <h4>Contact Us</h4>
          <p>📧 support@trueowner.com</p>
          <p>📞 +91 98765 43210</p>
          <p>📍 Bangalore, India</p>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© 2026 True Owner. All rights reserved. | Privacy Policy | Terms of Service</p>
      </div>
    </footer>
  );
};

export default Footer;
