import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProperty } from '../context/PropertyContext';
import PropertyCard from '../components/PropertyCard';
import './Dashboard.css';

const Dashboard = () => {
  const { user, isSeller, authLoading, refreshProfile } = useAuth();
  const {
    favorites,
    savedPropertyMap,
    latestProperties,
    fetchSellerListings,
    archiveProperty,
    changeListingStatus
  } = useProperty();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState(isSeller ? 'listings' : 'favorites');
  const [sellerListings, setSellerListings] = useState([]);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [listingsLoading, setListingsLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [authLoading, user, navigate]);

  useEffect(() => {
    setActiveTab(isSeller ? 'listings' : 'favorites');
  }, [isSeller]);

  const loadSellerListings = useCallback(async () => {
    if (!isSeller) return;
    setListingsLoading(true);
    setActionError('');
    try {
      const res = await fetchSellerListings(includeArchived);
      setSellerListings(res.properties || []);
    } catch (err) {
      setActionError(err.message || 'Unable to load your properties');
    } finally {
      setListingsLoading(false);
    }
  }, [isSeller, includeArchived, fetchSellerListings]);

  useEffect(() => {
    if (user && isSeller) {
      loadSellerListings();
    }
  }, [user, isSeller, loadSellerListings]);

  const handleRefreshProfile = async () => {
    setActionError('');
    setActionMsg('');
    try {
      await refreshProfile();
      setActionMsg('Profile synced from /api/v1/auth/me');
    } catch (err) {
      setActionError(err.message || 'Failed to refresh profile');
    }
  };

  const handleStatusChange = async (property, status) => {
    setBusyId(property.id);
    setActionError('');
    setActionMsg('');
    try {
      await changeListingStatus(property.id, status);
      setActionMsg(`Listing status updated to ${status}`);
      await loadSellerListings();
    } catch (err) {
      setActionError(err.message || `Cannot change status to ${status}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleArchive = async (property) => {
    if (!window.confirm(`Archive "${property.title}"?`)) return;
    setBusyId(property.id);
    setActionError('');
    setActionMsg('');
    try {
      await archiveProperty(property.id);
      setActionMsg('Property archived');
      await loadSellerListings();
    } catch (err) {
      setActionError(err.message || 'Failed to archive property');
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading || !user) {
    return null;
  }

  const favProperties = favorites
    .map((id) => savedPropertyMap[id] || latestProperties.find((p) => p.id === id))
    .filter(Boolean);

  const getCompletionStatus = (purposeCode) => {
    if (purposeCode === 'RENT') return { status: 'RENTED', label: 'Mark Rented' };
    if (purposeCode === 'LEASE') return { status: 'LEASED', label: 'Mark Leased' };
    return { status: 'SOLD', label: 'Mark Sold' };
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-container">
        <aside className="dashboard-sidebar">
          <div className="user-profile">
            <div className="user-avatar">
              {user.name?.charAt(0).toUpperCase()}
            </div>
            <h3>{user.name}</h3>
            <p className="user-email">{user.email}</p>
            <span className={`user-type-badge ${isSeller ? 'broker' : 'customer'}`}>
              {isSeller ? '🏢 Seller / Broker' : '👤 Buyer'}
            </span>
          </div>

          <nav className="dashboard-nav">
            {isSeller && (
              <button
                type="button"
                className={`dash-nav-btn ${activeTab === 'listings' ? 'active' : ''}`}
                onClick={() => setActiveTab('listings')}
              >
                🏠 My Listings
              </button>
            )}
            <button
              type="button"
              className={`dash-nav-btn ${activeTab === 'favorites' ? 'active' : ''}`}
              onClick={() => setActiveTab('favorites')}
            >
              ❤️ Favorites ({favorites.length})
            </button>
            <button
              type="button"
              className={`dash-nav-btn ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              ⚙️ Profile Details
            </button>
          </nav>

          {isSeller ? (
            <Link to="/post-property" className="dash-post-btn">
              + Post New Property
            </Link>
          ) : (
            <Link to="/properties" className="dash-post-btn">
              🔍 Browse Properties
            </Link>
          )}
        </aside>

        <main className="dashboard-main">
          {actionError && <div className="dash-alert dash-alert-error">{actionError}</div>}
          {actionMsg && <div className="dash-alert dash-alert-success">{actionMsg}</div>}

          {activeTab === 'listings' && isSeller && (
            <div>
              <div className="dash-section-header dash-header-split">
                <div className="dash-header-left">
                  <h2>My Listings</h2>
                  <span className="count-badge">{sellerListings.length} Properties</span>
                </div>
                <label className="include-archived-toggle">
                  <input
                    type="checkbox"
                    checked={includeArchived}
                    onChange={(e) => setIncludeArchived(e.target.checked)}
                  />
                  Include Archived
                </label>
              </div>

              {listingsLoading ? (
                <div className="dash-empty">
                  <h3>Loading your listings...</h3>
                </div>
              ) : sellerListings.length > 0 ? (
                <div className="dash-grid">
                  {sellerListings.map((property) => {
                    const completion = getCompletionStatus(property.purposeCode);
                    const status = property.listingStatus || 'DRAFT';
                    const isBusy = busyId === property.id;
                    return (
                      <div key={property.id} className="seller-card-wrapper">
                        <div className="seller-status-bar">
                          <span className={`status-pill status-${status.toLowerCase()}`}>
                            {status}
                          </span>
                          <span className="availability-text">{property.availability}</span>
                        </div>

                        <PropertyCard property={property} />

                        <div className="seller-card-actions">
                          <Link to={`/edit-property/${property.id}`} className="seller-btn seller-btn-edit">
                            ✏️ Edit
                          </Link>

                          {status !== 'PUBLISHED' && !property.isArchived && (
                            <button
                              type="button"
                              className="seller-btn seller-btn-publish"
                              disabled={isBusy}
                              onClick={() => handleStatusChange(property, 'PUBLISHED')}
                            >
                              🚀 Publish
                            </button>
                          )}

                          {status === 'PUBLISHED' && (
                            <button
                              type="button"
                              className="seller-btn seller-btn-pause"
                              disabled={isBusy}
                              onClick={() => handleStatusChange(property, 'PAUSED')}
                            >
                              ⏸ Pause
                            </button>
                          )}

                          {(status === 'PUBLISHED' || status === 'PAUSED') && (
                            <button
                              type="button"
                              className="seller-btn seller-btn-complete"
                              disabled={isBusy}
                              onClick={() => handleStatusChange(property, completion.status)}
                            >
                              ✓ {completion.label}
                            </button>
                          )}

                          {!property.isArchived && (
                            <button
                              type="button"
                              className="seller-btn seller-btn-archive"
                              disabled={isBusy}
                              onClick={() => handleArchive(property)}
                            >
                              🗑 Archive
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="dash-empty">
                  <span className="empty-icon">📭</span>
                  <h3>No listings yet</h3>
                  <p>Post your first property and start getting responses!</p>
                  <Link to="/post-property" className="btn-post-first">Post Property</Link>
                </div>
              )}
            </div>
          )}

          {activeTab === 'favorites' && (
            <div>
              <div className="dash-section-header">
                <h2>My Favorites</h2>
                <span className="count-badge">{favProperties.length} Saved</span>
              </div>
              {favProperties.length > 0 ? (
                <div className="dash-grid">
                  {favProperties.map((property) => (
                    <PropertyCard key={property.id} property={property} />
                  ))}
                </div>
              ) : (
                <div className="dash-empty">
                  <span className="empty-icon">💝</span>
                  <h3>No favorites yet</h3>
                  <p>Browse properties and save the ones you like!</p>
                  <Link to="/properties" className="btn-post-first">Browse Properties</Link>
                </div>
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <div>
              <div className="dash-section-header">
                <h2>Profile Details</h2>
              </div>
              <div className="profile-form-card">
                <div className="form-group">
                  <label>Full Name</label>
                  <input type="text" value={user.name || ''} readOnly />
                </div>
                <div className="form-group">
                  <label>Email Address</label>
                  <input type="email" value={user.email || ''} readOnly />
                </div>
                <div className="form-group">
                  <label>Phone / Mobile Number</label>
                  <input type="tel" value={user.phone || user.mobileNumber || ''} readOnly />
                </div>
                <div className="form-group">
                  <label>Account Role</label>
                  <input type="text" value={user.role || 'BUYER'} readOnly />
                </div>
                {user.city && (
                  <div className="form-group">
                    <label>Location</label>
                    <input
                      type="text"
                      value={[user.address, user.city, user.district, user.state, user.pincode]
                        .filter(Boolean)
                        .join(', ')}
                      readOnly
                    />
                  </div>
                )}
                <button type="button" className="btn-save-profile" onClick={handleRefreshProfile}>
                  🔄 Sync Profile
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
