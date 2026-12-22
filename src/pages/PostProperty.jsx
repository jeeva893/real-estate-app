import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProperty } from '../context/PropertyContext';
import { apiRequest } from '../services/api';
import './PostProperty.css';

const AREA_UNITS = [
  { value: 'SQ_FEET', label: 'Sq. Feet' },
  { value: 'SQ_METER', label: 'Sq. Meter' },
  { value: 'ACRE', label: 'Acre' },
  { value: 'CENT', label: 'Cent' },
  { value: 'GROUND', label: 'Ground' },
  { value: 'HECTARE', label: 'Hectare' }
];

const RENT_PERIODS = ['MONTHLY', 'YEARLY', 'WEEKLY', 'DAILY'];

const RESIDENTIAL_HOME_TYPES = [
  'apartment',
  'flat',
  'independent house',
  'villa',
  'duplex',
  'house',
  'penthouse',
  'studio'
];

const isResidentialHomeType = (typeName = '') => {
  const lower = typeName.toLowerCase();
  return RESIDENTIAL_HOME_TYPES.some((t) => lower.includes(t));
};

const stripUnsupportedDetails = (detailsObj, errorMessage) => {
  if (!detailsObj || !errorMessage) return null;
  const match = errorMessage.match(/details contains unsupported field\(s\):\s*(.+)$/i);
  if (!match) return null;
  const unsupported = match[1]
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (unsupported.length === 0) return null;

  const next = { ...detailsObj };
  unsupported.forEach((field) => {
    delete next[field];
  });
  return next;
};

const PostProperty = () => {
  const { id: editId } = useParams();
  const isEditMode = Boolean(editId);
  const navigate = useNavigate();
  const { user, isSeller, authLoading } = useAuth();
  const {
    categories,
    apiCategoriesLoaded,
    loadCategories,
    createProperty,
    updateProperty,
    fetchSellerPropertyDetail
  } = useProperty();

  const [step, setStep] = useState(1);
  const [catalogAmenities, setCatalogAmenities] = useState([]);
  const [loadingProperty, setLoadingProperty] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    purpose: 'SALE',
    categoryName: '',
    typeName: '',
    availability: 'AVAILABLE',
    title: '',
    description: '',
    price: '',
    priceNegotiable: false,
    rentPeriod: 'MONTHLY',
    deposit: '',
    areaValue: '',
    areaUnit: 'SQ_FEET',
    bhk: '2',
    bedrooms: '2',
    bathrooms: '2',
    address: '',
    locality: '',
    city: user?.city || '',
    district: user?.district || '',
    state: user?.state || '',
    pincode: user?.pincode || '',
    country: 'India',
    amenities: [],
    imageUrl: ''
  });

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    if (isEditMode || categories.length === 0) return;
    setFormData((prev) => {
      if (prev.categoryName && prev.typeName) return prev;
      const defaultCat =
        categories.find((c) => (typeof c === 'string' ? c : c.name) === 'Residential') ||
        categories[0];
      const catName = typeof defaultCat === 'string' ? defaultCat : defaultCat.name || '';
      const catTypes = defaultCat?.propertyTypes || defaultCat?.types || [];
      const firstType = catTypes[0]
        ? typeof catTypes[0] === 'string'
          ? catTypes[0]
          : catTypes[0].name
        : '';
      return {
        ...prev,
        categoryName: prev.categoryName || catName,
        typeName: prev.typeName || firstType
      };
    });
  }, [categories, isEditMode]);

  useEffect(() => {
    const loadAmenities = async () => {
      try {
        const res = await apiRequest('/api/v1/amenities', { method: 'GET', auth: false });
        const list = res?.data?.amenities || res?.amenities || [];
        setCatalogAmenities(Array.isArray(list) ? list : []);
      } catch {
        setCatalogAmenities([]);
      }
    };
    loadAmenities();
  }, []);

  useEffect(() => {
    if (!isEditMode || !isSeller) return;
    let active = true;
    const loadExisting = async () => {
      setLoadingProperty(true);
      setError('');
      try {
        const p = await fetchSellerPropertyDetail(editId);
        if (!active || !p) return;
        const detailsVals = p.details?.values || p.details || {};
        setFormData({
          purpose: p.purposeCode || 'SALE',
          categoryName: p.category || 'Residential',
          typeName: p.type || 'Apartment',
          availability: p.availability || 'AVAILABLE',
          title: p.title || '',
          description: p.description || '',
          price: p.price ? String(p.price) : '',
          priceNegotiable: Boolean(p.priceNegotiable),
          rentPeriod: p.rentPeriod || 'MONTHLY',
          deposit: p.deposit !== null && p.deposit !== undefined ? String(p.deposit) : '',
          areaValue: p.area ? String(p.area) : '',
          areaUnit: p.areaUnit || 'SQ_FEET',
          bhk: String(detailsVals.bhk ?? p.bedrooms ?? 2),
          bedrooms: String(detailsVals.bedrooms ?? p.bedrooms ?? 2),
          bathrooms: String(detailsVals.bathrooms ?? p.bathrooms ?? 2),
          address: p.locationObj?.address || '',
          locality: p.locationObj?.locality || '',
          city: p.locationObj?.city || p.city || '',
          district: p.locationObj?.district || '',
          state: p.locationObj?.state || '',
          pincode: p.locationObj?.pincode || '',
          country: p.locationObj?.country || 'India',
          amenities: p.amenities || [],
          imageUrl: p.raw?.media?.find(
            (item) => item?.type?.toUpperCase() === 'IMAGE'
          )?.url || ''
        });
      } catch (err) {
        if (active) setError(err.message || 'Unable to load property for editing');
      } finally {
        if (active) setLoadingProperty(false);
      }
    };
    loadExisting();
    return () => {
      active = false;
    };
  }, [editId, isEditMode, isSeller, fetchSellerPropertyDetail]);

  const selectedCategoryObj = categories.find(
    (c) => (typeof c === 'string' ? c : c.name) === formData.categoryName
  );
  const availableTypes = (
    selectedCategoryObj?.propertyTypes ||
    selectedCategoryObj?.types ||
    []
  ).map((t) => (typeof t === 'string' ? t : t.name));

  const hasApiCategories = categories.length > 0;
  const showRoomSpecs = isResidentialHomeType(formData.typeName);

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleCategoryChange = (catName) => {
    const cat = categories.find((c) => (typeof c === 'string' ? c : c.name) === catName);
    const firstType = cat?.propertyTypes?.[0]?.name || cat?.types?.[0]?.name || formData.typeName;
    setFormData((prev) => ({
      ...prev,
      categoryName: catName,
      typeName: firstType
    }));
  };

  const toggleAmenity = (amenityKey) => {
    setFormData((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenityKey)
        ? prev.amenities.filter((a) => a !== amenityKey)
        : [...prev.amenities, amenityKey]
    }));
  };

  const validateStep1 = () => {
    if (!formData.categoryName.trim() || !formData.typeName.trim()) {
      setError('Category Name and Property Type Name are required.');
      return false;
    }
    if (
      !formData.address.trim() ||
      !formData.city.trim() ||
      !formData.district.trim() ||
      !formData.state.trim() ||
      !formData.pincode.trim()
    ) {
      setError('Please complete all required location fields (Address, City, District, State, Pincode).');
      return false;
    }
    setError('');
    return true;
  };

  const validateStep2 = () => {
    if (!formData.title.trim() || !formData.price || !formData.areaValue || !formData.description.trim()) {
      setError('Please complete Title, Price, Area, and Description before continuing.');
      return false;
    }
    setError('');
    return true;
  };

  const validateImageUrl = () => {
    const value = formData.imageUrl.trim();
    if (!value) return true;

    try {
      const url = new URL(value);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        throw new Error('Unsupported protocol');
      }
      return true;
    } catch {
      setError('Please enter a valid HTTP or HTTPS image URL.');
      return false;
    }
  };

  const buildPayload = (publishFlag) => {
    const details = {};
    if (showRoomSpecs) {
      if (Number(formData.bhk) > 0) details.bhk = Number(formData.bhk);
      if (Number(formData.bedrooms) > 0) details.bedrooms = Number(formData.bedrooms);
      if (Number(formData.bathrooms) > 0) details.bathrooms = Number(formData.bathrooms);
    }

    const location = {
      address: formData.address.trim(),
      district: formData.district.trim(),
      pincode: formData.pincode.trim(),
      state: formData.state.trim(),
      city: formData.city.trim(),
      country: formData.country.trim() || 'India'
    };
    if (formData.locality.trim()) {
      location.locality = formData.locality.trim();
    }

    const payload = {
      categoryName: formData.categoryName.trim(),
      typeName: formData.typeName.trim(),
      title: formData.title.trim(),
      description: formData.description.trim(),
      purpose: formData.purpose,
      availability: formData.availability,
      areaValue: Number(formData.areaValue),
      areaUnit: formData.areaUnit,
      price: Number(formData.price),
      currency: 'INR',
      priceNegotiable: Boolean(formData.priceNegotiable),
      location,
      details,
      amenities: formData.amenities
    };

    if (formData.imageUrl.trim()) {
      payload.media = [{
        type: 'IMAGE',
        url: formData.imageUrl.trim()
      }];
    }

    if (formData.purpose === 'RENT' || formData.purpose === 'LEASE') {
      payload.rentPeriod = formData.rentPeriod;
    }
    if (formData.deposit !== '' && !Number.isNaN(Number(formData.deposit))) {
      payload.deposit = Number(formData.deposit);
    }
    if (!isEditMode) {
      payload.publish = publishFlag;
    }

    return payload;
  };

  const submitWithFallback = async (payload) => {
    try {
      return isEditMode
        ? await updateProperty(editId, payload)
        : await createProperty(payload);
    } catch (err) {
      const cleanedDetails = stripUnsupportedDetails(payload.details, err?.message);
      if (cleanedDetails) {
        const retryPayload = { ...payload, details: cleanedDetails };
        return isEditMode
          ? await updateProperty(editId, retryPayload)
          : await createProperty(retryPayload);
      }
      throw err;
    }
  };

  const handleSubmit = async (e, publishFlag = true) => {
    if (e) e.preventDefault();
    setError('');

    if (step === 1) {
      if (validateStep1()) setStep(2);
      return;
    }
    if (step === 2) {
      if (validateStep2()) setStep(3);
      return;
    }

    if (!validateStep1() || !validateStep2() || !validateImageUrl()) {
      return;
    }

    setSubmitting(true);
    try {
      const payload = buildPayload(publishFlag);
      await submitWithFallback(payload);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Failed to save property listing');
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || loadingProperty) {
    return (
      <div className="post-login-required">
        <div className="login-required-card">
          <h2>{loadingProperty ? 'Loading Property...' : 'Checking Session...'}</h2>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="post-login-required">
        <div className="login-required-card">
          <span className="lock-icon">🔒</span>
          <h2>Seller Login Required</h2>
          <p>Please login with a Seller / Owner account to post a property</p>
          <Link to="/login" className="btn-login-required">Login Now</Link>
        </div>
      </div>
    );
  }

  if (!isSeller) {
    return (
      <div className="post-login-required">
        <div className="login-required-card">
          <span className="lock-icon">🏢</span>
          <h2>Seller Account Required</h2>
          <p>
            You are currently signed in as a Buyer ({user.email}). Register or sign in with a Seller
            account to create and manage property listings.
          </p>
          <Link to="/register" className="btn-login-required">Register as Seller</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="post-page">
      <div className="post-container">
        <div className="post-header">
          <h1>{isEditMode ? 'Edit Property Listing' : 'Post Your Property'}</h1>
          <p>
            {isEditMode
              ? 'Update your property details below'
              : 'Fill in the details to publish or save as a draft'}
          </p>
        </div>

        <div className="progress-steps">
          {['Basic & Location', 'Pricing & Specs', 'Amenities & Publish'].map((label, i) => (
            <div
              key={i}
              className={`progress-step ${step >= i + 1 ? 'active' : ''} ${step > i + 1 ? 'completed' : ''}`}
            >
              <div className="step-number">{step > i + 1 ? '✓' : i + 1}</div>
              <span className="step-label">{label}</span>
            </div>
          ))}
        </div>

        {error && <div className="post-error">{error}</div>}

        <form onSubmit={(e) => handleSubmit(e, true)} className="post-form">
          {step === 1 && (
            <div className="form-step">
              <h2>Basic Details & Location</h2>

              <div className="form-group">
                <label>Purpose</label>
                <div className="option-buttons">
                  {[
                    { value: 'SALE', label: 'Sell' },
                    { value: 'RENT', label: 'Rent' },
                    { value: 'LEASE', label: 'Lease' }
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`opt-btn ${formData.purpose === opt.value ? 'active' : ''}`}
                      onClick={() => handleChange('purpose', opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {apiCategoriesLoaded && !hasApiCategories && (
                <div className="post-warning">
                  <strong>Backend notice:</strong> <code>GET /api/v1/properties/categories</code> currently
                  returned 0 categories from the server. At least one Category and Property Type must be
                  seeded in the backend database before creating a listing (or enter the exact configured
                  names below).
                </div>
              )}

              <div className="form-row">
                <div className="form-group">
                  <label>Category *</label>
                  {hasApiCategories ? (
                    <select
                      value={formData.categoryName}
                      onChange={(e) => handleCategoryChange(e.target.value)}
                      required
                    >
                      {categories.map((c) => {
                        const name = typeof c === 'string' ? c : c.name;
                        return (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        );
                      })}
                    </select>
                  ) : (
                    <input
                      type="text"
                      placeholder="e.g., Residential"
                      value={formData.categoryName}
                      onChange={(e) => handleChange('categoryName', e.target.value)}
                      required
                    />
                  )}
                </div>

                <div className="form-group">
                  <label>Property Type *</label>
                  {hasApiCategories && availableTypes.length > 0 ? (
                    <select
                      value={formData.typeName}
                      onChange={(e) => handleChange('typeName', e.target.value)}
                      required
                    >
                      {availableTypes.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      placeholder="e.g., Apartment"
                      value={formData.typeName}
                      onChange={(e) => handleChange('typeName', e.target.value)}
                      required
                    />
                  )}
                </div>
              </div>

              <div className="form-group">
                <label>Street Address *</label>
                <input
                  type="text"
                  placeholder="e.g., 10 Main Road, 4th Block"
                  value={formData.address}
                  onChange={(e) => handleChange('address', e.target.value)}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Locality (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g., Koramangala"
                    value={formData.locality}
                    onChange={(e) => handleChange('locality', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>City *</label>
                  <input
                    type="text"
                    placeholder="e.g., Chennai"
                    value={formData.city}
                    onChange={(e) => handleChange('city', e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>District *</label>
                  <input
                    type="text"
                    placeholder="e.g., Chennai"
                    value={formData.district}
                    onChange={(e) => handleChange('district', e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>State *</label>
                  <input
                    type="text"
                    placeholder="e.g., Tamil Nadu"
                    value={formData.state}
                    onChange={(e) => handleChange('state', e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Pincode *</label>
                  <input
                    type="text"
                    placeholder="e.g., 560034"
                    value={formData.pincode}
                    onChange={(e) => handleChange('pincode', e.target.value)}
                    required
                  />
                </div>
              </div>

              <button
                type="button"
                className="btn-next"
                onClick={() => {
                  if (validateStep1()) setStep(2);
                }}
              >
                Continue →
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="form-step">
              <h2>Pricing & Specifications</h2>

              <div className="form-group">
                <label>Property Title *</label>
                <input
                  type="text"
                  placeholder="e.g., Spacious 3 BHK Apartment in Koramangala"
                  value={formData.title}
                  onChange={(e) => handleChange('title', e.target.value)}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>
                    {formData.purpose === 'SALE' ? 'Expected Price (₹) *' : 'Rent / Lease Amount (₹) *'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="e.g., 5000000"
                    value={formData.price}
                    onChange={(e) => handleChange('price', e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Area *</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="e.g., 1250"
                    value={formData.areaValue}
                    onChange={(e) => handleChange('areaValue', e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Area Unit</label>
                  <select
                    value={formData.areaUnit}
                    onChange={(e) => handleChange('areaUnit', e.target.value)}
                  >
                    {AREA_UNITS.map((u) => (
                      <option key={u.value} value={u.value}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {(formData.purpose === 'RENT' || formData.purpose === 'LEASE') && (
                <div className="form-row">
                  <div className="form-group">
                    <label>Rent Period *</label>
                    <select
                      value={formData.rentPeriod}
                      onChange={(e) => handleChange('rentPeriod', e.target.value)}
                    >
                      {RENT_PERIODS.map((rp) => (
                        <option key={rp} value={rp}>
                          {rp}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Security Deposit (₹, optional)</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="e.g., 100000"
                      value={formData.deposit}
                      onChange={(e) => handleChange('deposit', e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="form-row">
                {showRoomSpecs && (
                  <>
                    <div className="form-group">
                      <label>BHK / Bedrooms</label>
                      <select
                        value={formData.bhk}
                        onChange={(e) => {
                          handleChange('bhk', e.target.value);
                          handleChange('bedrooms', e.target.value);
                        }}
                      >
                        {[0, 1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n === 0 ? 'Studio / N/A' : `${n} BHK`}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Bathrooms</label>
                      <select
                        value={formData.bathrooms}
                        onChange={(e) => handleChange('bathrooms', e.target.value)}
                      >
                        {[0, 1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                <div className="form-group">
                  <label>Availability</label>
                  <select
                    value={formData.availability}
                    onChange={(e) => handleChange('availability', e.target.value)}
                  >
                    <option value="AVAILABLE">Available</option>
                    <option value="UNDER_OFFER">Under Offer</option>
                    <option value="UNAVAILABLE">Unavailable</option>
                  </select>
                </div>
              </div>

              <div className="form-row checkbox-row">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={formData.priceNegotiable}
                    onChange={(e) => handleChange('priceNegotiable', e.target.checked)}
                  />
                  Price Negotiable
                </label>
              </div>

              <div className="form-group">
                <label>Description *</label>
                <textarea
                  rows="4"
                  placeholder="Describe your property in detail..."
                  value={formData.description}
                  onChange={(e) => handleChange('description', e.target.value)}
                  required
                />
              </div>

              <div className="btn-row">
                <button type="button" className="btn-back" onClick={() => setStep(1)}>
                  ← Back
                </button>
                <button
                  type="button"
                  className="btn-next"
                  onClick={() => {
                    if (validateStep2()) setStep(3);
                  }}
                >
                  Continue →
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="form-step">
              <h2>Amenities & Review</h2>

              <div className="form-group">
                <label>Property Image URL (optional)</label>
                <input
                  type="url"
                  placeholder="https://example.com/property-image.jpg"
                  value={formData.imageUrl}
                  onChange={(e) => handleChange('imageUrl', e.target.value)}
                />
              </div>

              {catalogAmenities.length > 0 ? (
                <div className="amenities-selector">
                  {catalogAmenities.map((amenity) => {
                    const key = amenity.id || amenity.slug || amenity.name;
                    const label = amenity.name || amenity.slug || amenity.id;
                    const selected = formData.amenities.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        className={`amenity-btn ${selected ? 'active' : ''}`}
                        onClick={() => toggleAmenity(key)}
                      >
                        {selected ? '✓ ' : ''}
                        {label}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="amenities-empty-note">
                  No catalog amenities returned by the backend currently — you can submit directly.
                </p>
              )}

              <div className="submit-summary">
                <h3>📋 Property Summary</h3>
                <div className="summary-grid">
                  <div>
                    <strong>Purpose:</strong> {formData.purpose}
                  </div>
                  <div>
                    <strong>Type:</strong> {formData.categoryName} / {formData.typeName}
                  </div>
                  <div>
                    <strong>Location:</strong> {formData.address}, {formData.city}, {formData.state} - {formData.pincode}
                  </div>
                  <div>
                    <strong>Price:</strong> ₹{Number(formData.price || 0).toLocaleString('en-IN')}
                  </div>
                  <div>
                    <strong>Area:</strong> {formData.areaValue} {formData.areaUnit}
                  </div>
                  {showRoomSpecs && (
                    <div>
                      <strong>Config:</strong> {formData.bhk} BHK, {formData.bathrooms} Bath
                    </div>
                  )}
                </div>
              </div>

              <div className="btn-row">
                <button type="button" className="btn-back" onClick={() => setStep(2)}>
                  ← Back
                </button>
                {!isEditMode && (
                  <button
                    type="button"
                    className="btn-draft"
                    disabled={submitting}
                    onClick={() => handleSubmit(null, false)}
                  >
                    Save as Draft
                  </button>
                )}
                <button type="submit" className="btn-submit" disabled={submitting}>
                  {submitting
                    ? 'Saving...'
                    : isEditMode
                      ? 'Save Changes'
                      : '🚀 Publish Property'}
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default PostProperty;
