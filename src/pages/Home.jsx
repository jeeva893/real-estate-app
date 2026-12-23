import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SearchBar from '../components/SearchBar';
import PropertyCard from '../components/PropertyCard';
import { useProperty } from '../context/PropertyContext';
import BrandName from '../components/BrandName';
import './Home.css';

const Home = () => {
  const { latestProperties, fetchLatest } = useProperty();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        await fetchLatest(6);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load latest properties');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [fetchLatest]);

  const stats = [
    { number: '50K+', label: 'Properties Listed' },
    { number: '10K+', label: 'Happy Customers' },
    { number: '500+', label: 'Cities Covered' },
    { number: '₹0', label: 'Brokerage' }
  ];

  return (
    <div className="home">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-bg"></div>
        <div className="hero-content">
          <h1 className="hero-title">
            Find Your <span className="highlight">Dream Home</span>
            <br />Without Any Brokerage
          </h1>
          <p className="hero-subtitle">
            India's #1 Property Platform — Buy, Sell & Rent directly from Owners
          </p>
          <SearchBar />
        </div>
      </section>

      {/* Stats Section */}
      <section className="stats-section">
        <div className="stats-container">
          {stats.map((stat, i) => (
            <div key={i} className="stat-item">
              <span className="stat-number">{stat.number}</span>
              <span className="stat-label">{stat.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Latest Properties from GET /api/v1/properties/latest */}
      <section className="featured-section">
        <div className="section-container">
          <div className="section-header">
            <h2>Latest Properties</h2>
            <Link to="/properties" className="view-all">View All →</Link>
          </div>

          {loading ? (
            <div className="home-state-box">Loading latest properties...</div>
          ) : error ? (
            <div className="home-state-box home-state-error">{error}</div>
          ) : latestProperties.length > 0 ? (
            <div className="properties-grid">
              {latestProperties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          ) : (
            <div className="home-state-box">
              <p>No published properties are live yet.</p>
              <Link to="/post-property" className="view-all" style={{ marginTop: 10, display: 'inline-block' }}>
                Be the first to post a property →
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Services Section */}
      <section className="services-section">
        <div className="section-container">
          <h2 className="section-title">Why Choose <BrandName />?</h2>
          <div className="services-grid">
            <div className="service-card">
              <span className="service-icon">💰</span>
              <h3>Zero Brokerage</h3>
              <p>Save thousands by connecting directly with property owners. No middlemen, no hidden charges.</p>
            </div>
            <div className="service-card">
              <span className="service-icon">✅</span>
              <h3>Verified Listings</h3>
              <p>Every property is verified by our team to ensure authenticity and accuracy of information.</p>
            </div>
            <div className="service-card">
              <span className="service-icon">🔍</span>
              <h3>Smart Search</h3>
              <p>Advanced filters to find exactly what you need — location, budget, type, and more.</p>
            </div>
            <div className="service-card">
              <span className="service-icon">📱</span>
              <h3>Easy Listing</h3>
              <p>List your property in minutes and reach thousands of genuine buyers and tenants.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="cta-content">
          <h2>Want to Sell or Rent Your Property?</h2>
          <p>Post your property for FREE and connect with genuine buyers & tenants</p>
          <Link to="/post-property" className="cta-btn">
            Post Your Property — It's FREE
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
