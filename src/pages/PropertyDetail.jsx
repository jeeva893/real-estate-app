import { useEffect, useState } from 'react';
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom';
import { useProperty } from '../context/PropertyContext';
import { useAuth } from '../context/AuthContext';
import './PropertyDetail.css';

const REPORT_REASONS = [
  { value: 'INACCURATE_INFORMATION', label: 'Inaccurate Information' },
  { value: 'SUSPECTED_FRAUD', label: 'Suspected Fraud' },
  { value: 'DUPLICATE_LISTING', label: 'Duplicate Listing' },
  { value: 'INAPPROPRIATE_CONTENT', label: 'Inappropriate Content' },
  { value: 'PROPERTY_UNAVAILABLE', label: 'Property Unavailable' },
  { value: 'OTHER', label: 'Other' }
];

const PropertyDetail = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    favorites,
    toggleFavorite,
    fetchPropertyDetail,
    fetchSellerPropertyDetail,
    submitPropertyReport
  } = useProperty();
  const { user, isSeller } = useAuth();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showPhone, setShowPhone] = useState(false);

  // Report modal state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('INACCURATE_INFORMATION');
  const [reportDetails, setReportDetails] = useState('');
  const [reporterEmail, setReporterEmail] = useState(user?.email || '');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportStatus, setReportStatus] = useState({ type: '', text: '' });

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await fetchPropertyDetail(id);
        if (active) setProperty(data);
      } catch (err) {
        if (isSeller && err.status === 404) {
          try {
            const owned = await fetchSellerPropertyDetail(id);
            if (active) setProperty(owned);
            return;
          } catch {
            // Fall through to not-found error
          }
        }
        if (active) setError(err.message || 'Property not found');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id, isSeller, fetchPropertyDetail, fetchSellerPropertyDetail]);

  useEffect(() => {
    if (user?.email && !reporterEmail) {
      setReporterEmail(user.email);
    }
  }, [user, reporterEmail]);

  useEffect(() => {
    if (user && location.state?.revealPhone) {
      setShowPhone(true);
    }
  }, [user, location.state]);

  if (loading) {
    return (
      <div className="not-found">
        <h2>Loading Property Details...</h2>
      </div>
    );
  }

  if (!property || error) {
    return (
      <div className="not-found">
        <h2>{error || 'Property Not Found'}</h2>
        <Link to="/properties">← Back to Properties</Link>
      </div>
    );
  }

  const isFav = favorites.includes(property.id);

  const formatPrice = (price, purposeCode, rentPeriod) => {
    const num = Number(price || 0);
    if (purposeCode === 'RENT' || purposeCode === 'LEASE') {
      const suffix =
        rentPeriod === 'YEARLY'
          ? '/year'
          : rentPeriod === 'WEEKLY'
            ? '/week'
            : rentPeriod === 'DAILY'
              ? '/day'
              : '/month';
      return `₹${num.toLocaleString('en-IN')}${suffix}`;
    }
    if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
    if (num >= 100000) return `₹${(num / 100000).toFixed(2)} Lac`;
    return `₹${num.toLocaleString('en-IN')}`;
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    setReportSubmitting(true);
    setReportStatus({ type: '', text: '' });
    try {
      const res = await submitPropertyReport(property.id, {
        reason: reportReason,
        details: reportDetails,
        reporterEmail
      });
      setReportStatus({
        type: 'success',
        text: res?.message || 'Report submitted for review. Thank you!'
      });
      setReportDetails('');
    } catch (err) {
      setReportStatus({
        type: 'error',
        text: err.message || 'Failed to submit report'
      });
    } finally {
      setReportSubmitting(false);
    }
  };

  const purposeCode = property.purposeCode || 'SALE';

  const handlePhoneRequest = () => {
    if (!user) {
      navigate('/login', {
        state: {
          from: `${location.pathname}${location.search}`,
          revealPhone: true
        }
      });
      return;
    }
    setShowPhone(true);
  };

  return (
    <div className="detail-page">
      <div className="detail-container">
        <div className="breadcrumb">
          <Link to="/">Home</Link> / <Link to="/properties">Properties</Link> /{' '}
          <span>{property.title}</span>
        </div>

        <div className="detail-gallery">
          <img src={property.images?.[0]} alt={property.title} className="gallery-main" />
          <div className="gallery-badges">
            <span className={`badge badge-${purposeCode === 'SALE' ? 'sell' : 'rent'}`}>
              {purposeCode === 'RENT' ? 'FOR RENT' : purposeCode === 'LEASE' ? 'FOR LEASE' : 'FOR SALE'}
            </span>
            {property.verified && <span className="badge badge-verified">✓ Verified</span>}
            {property.availability && (
              <span className="badge badge-verified">{property.availability.replace('_', ' ')}</span>
            )}
          </div>
        </div>

        <div className="detail-layout">
          <div className="detail-main">
            <div className="detail-header">
              <div>
                <h1 className="detail-title">{property.title}</h1>
                <p className="detail-location">📍 {property.location}</p>
              </div>
              <div className="detail-price-box">
                <span className="detail-price">
                  {formatPrice(property.price, purposeCode, property.rentPeriod)}
                </span>
                {purposeCode === 'SALE' && property.area > 0 && (
                  <span className="price-per-sqft">
                    ₹{Math.round(property.price / property.area).toLocaleString('en-IN')}/
                    {property.areaUnitLabel || 'sq.ft'}
                  </span>
                )}
                {property.deposit > 0 && (
                  <span className="price-per-sqft">
                    Deposit: ₹{Number(property.deposit).toLocaleString('en-IN')}
                  </span>
                )}
              </div>
            </div>

            <div className="detail-features">
              {property.bedrooms > 0 && (
                <div className="detail-feature">
                  <span className="feature-icon">🛏️</span>
                  <span className="feature-value">{property.bedrooms}</span>
                  <span className="feature-label">Bedrooms</span>
                </div>
              )}
              {property.bathrooms > 0 && (
                <div className="detail-feature">
                  <span className="feature-icon">🚿</span>
                  <span className="feature-value">{property.bathrooms}</span>
                  <span className="feature-label">Bathrooms</span>
                </div>
              )}
              <div className="detail-feature">
                <span className="feature-icon">📐</span>
                <span className="feature-value">{property.area}</span>
                <span className="feature-label">{property.areaUnitLabel || 'Sq.ft'}</span>
              </div>
              <div className="detail-feature">
                <span className="feature-icon">🚗</span>
                <span className="feature-value">{property.parking}</span>
                <span className="feature-label">Parking</span>
              </div>
              <div className="detail-feature">
                <span className="feature-icon">🪑</span>
                <span className="feature-value">{property.furnishing || 'N/A'}</span>
                <span className="feature-label">Furnishing</span>
              </div>
              <div className="detail-feature">
                <span className="feature-icon">🏢</span>
                <span className="feature-value">{property.type}</span>
                <span className="feature-label">{property.category}</span>
              </div>
            </div>

            <div className="detail-section">
              <h2>Description</h2>
              <p className="detail-description">{property.description}</p>
            </div>

            {property.amenities?.length > 0 && (
              <div className="detail-section">
                <h2>Amenities</h2>
                <div className="amenities-grid">
                  {property.amenities.map((amenity, i) => (
                    <div key={i} className="amenity-item">
                      <span className="amenity-check">✓</span>
                      {amenity}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <aside className="detail-sidebar">
            <div className="contact-card">
              <div className="contact-poster">
                <div className="poster-avatar">👤</div>
                <div>
                  <h3>{property.postedBy}</h3>
                  <span className="poster-badge owner">Verified Owner / Seller</span>
                </div>
              </div>

              <div className="contact-actions">
                {property.postedByPhone ? (
                  showPhone ? (
                    <a href={`tel:${property.postedByPhone}`} className="btn-contact btn-primary">
                      📞 {property.postedByPhone}
                    </a>
                  ) : (
                    <button
                      type="button"
                      className="btn-contact btn-primary"
                      onClick={handlePhoneRequest}
                    >
                      📞 Get Phone Number
                    </button>
                  )
                ) : (
                  <button type="button" className="btn-contact btn-primary" disabled>
                    📞 Contact Not Provided
                  </button>
                )}

                {!user && (
                  <Link
                    to="/login"
                    state={{ from: `${location.pathname}${location.search}` }}
                    className="btn-contact btn-outline"
                  >
                    Login for Full Experience
                  </Link>
                )}
              </div>

              <button
                type="button"
                className={`btn-favorite ${isFav ? 'active' : ''}`}
                onClick={() => toggleFavorite(property)}
              >
                {isFav ? '❤️ Saved to Favorites' : '🤍 Save to Favorites'}
              </button>

              <button
                type="button"
                className="btn-report-trigger"
                onClick={() => {
                  setReportStatus({ type: '', text: '' });
                  setReportOpen(true);
                }}
              >
                🚩 Report This Listing
              </button>
            </div>

            <div className="safety-tips">
              <h4>🛡️ Safety Tips</h4>
              <ul>
                <li>Always visit the property before making a decision</li>
                <li>Verify all documents before transaction</li>
                <li>Don't pay any advance without proper agreement</li>
                <li>Report suspicious listings</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>

      {/* Report Modal -> POST /api/v1/properties/{propertyId}/reports */}
      {reportOpen && (
        <div className="modal-backdrop" onClick={() => setReportOpen(false)}>
          <div className="report-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🚩 Report Listing</h3>
              <button type="button" className="modal-close" onClick={() => setReportOpen(false)}>
                ✕
              </button>
            </div>

            {reportStatus.text && (
              <div className={`report-alert report-alert-${reportStatus.type}`}>
                {reportStatus.text}
              </div>
            )}

            <form onSubmit={handleReportSubmit} className="report-form">
              <div className="form-group">
                <label>Reason</label>
                <select value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
                  {REPORT_REASONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Details (optional)</label>
                <textarea
                  rows="3"
                  maxLength={2000}
                  placeholder="Describe what is inaccurate or suspicious..."
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Your Email (optional, for follow-up)</label>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={reporterEmail}
                  onChange={(e) => setReporterEmail(e.target.value)}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-modal-cancel" onClick={() => setReportOpen(false)}>
                  Close
                </button>
                <button type="submit" className="btn-modal-submit" disabled={reportSubmitting}>
                  {reportSubmitting ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PropertyDetail;
