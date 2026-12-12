import { apiRequest, API_BASE_URL } from './api';

const FALLBACK_IMAGES = {
  apartment: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800',
  villa: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=800',
  plot: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800',
  commercial: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800',
  default: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800'
};

const FURNISHING_LABELS = {
  UNFURNISHED: 'Unfurnished',
  SEMI_FURNISHED: 'Semi-Furnished',
  FURNISHED: 'Fully Furnished'
};

const AREA_UNIT_LABELS = {
  SQ_FEET: 'sq.ft',
  SQ_METER: 'sq.m',
  ACRE: 'acres',
  CENT: 'cents',
  GROUND: 'grounds',
  HECTARE: 'hectares'
};

const resolveMediaUrl = (item) => {
  if (!item) return null;
  if (typeof item === 'string') {
    return item.startsWith('http') ? item : `${API_BASE_URL}${item}`;
  }
  const direct = item.url || item.publicUrl || item.src;
  if (direct) {
    return direct.startsWith('http') ? direct : `${API_BASE_URL}${direct}`;
  }
  const mediaId = item.mediaId || item.id;
  if (mediaId) {
    return `${API_BASE_URL}/api/v1/media/${mediaId}`;
  }
  return null;
};

export const normalizeProperty = (raw) => {
  if (!raw) return null;

  const typeName = raw.propertyType?.name || raw.typeName || raw.type || 'Property';
  const categoryName = raw.category?.name || raw.categoryName || 'Residential';
  const typeKey = typeName.toLowerCase();
  const fallbackImg =
    Object.entries(FALLBACK_IMAGES).find(([k]) => typeKey.includes(k))?.[1] ||
    FALLBACK_IMAGES.default;

  const mediaList = Array.isArray(raw.media)
    ? raw.media.map(resolveMediaUrl).filter(Boolean)
    : Array.isArray(raw.images)
      ? raw.images.map(resolveMediaUrl).filter(Boolean)
      : [];

  const images = mediaList.length > 0 ? mediaList : [fallbackImg];

  const purposeUpper = (raw.purpose || 'SALE').toUpperCase();
  const purposeUi =
    purposeUpper === 'RENT' ? 'rent' : purposeUpper === 'LEASE' ? 'lease' : 'sell';

  const priceAmount =
    raw.pricing?.amount ?? raw.price ?? 0;

  const areaValue =
    raw.area?.value ?? raw.areaValue ?? (typeof raw.area === 'number' ? raw.area : 0);
  const areaUnit = raw.area?.unit || raw.areaUnit || 'SQ_FEET';

  const loc = typeof raw.location === 'object' && raw.location !== null ? raw.location : {};
  const locationParts = [
    loc.locality,
    loc.address,
    loc.city,
    loc.district !== loc.city ? loc.district : null,
    loc.state
  ].filter(Boolean);
  const locationDisplay =
    typeof raw.location === 'string'
      ? raw.location
      : locationParts.join(', ') || 'Location not specified';

  const detailsValues = raw.details?.values || raw.details || {};
  const bedrooms = Number(
    detailsValues.bhk ?? detailsValues.bedrooms ?? raw.bedrooms ?? 0
  );
  const bathrooms = Number(detailsValues.bathrooms ?? raw.bathrooms ?? 0);
  const parkingVal = detailsValues.parking ?? raw.parking ?? 0;
  const parking = typeof parkingVal === 'boolean' ? (parkingVal ? 1 : 0) : Number(parkingVal || 0);

  const rawFurnishing =
    detailsValues.furnishingStatus || detailsValues.furnishing || raw.furnishingStatus || raw.furnishing || '';
  const furnishing = FURNISHING_LABELS[rawFurnishing] || rawFurnishing || 'N/A';

  const amenities = Array.isArray(raw.amenities)
    ? raw.amenities.map((a) => (typeof a === 'string' ? a : a.name || a.slug || a.id)).filter(Boolean)
    : [];

  const sellerName = raw.seller?.name || raw.owner?.name || raw.postedBy || 'Owner';
  const sellerPhone = raw.seller?.phone || raw.owner?.phone || '';

  const listingStatus = (
    raw.listingStatus ||
    raw.status ||
    (raw.isArchived ? 'ARCHIVED' : 'PUBLISHED')
  ).toUpperCase();

  const createdAt = raw.createdAt || raw.postedDate || new Date().toISOString();

  return {
    id: raw.id || raw._id,
    title: raw.title || 'Untitled Property',
    description: raw.description || '',
    category: categoryName,
    type: typeName,
    purpose: purposeUi,
    purposeCode: purposeUpper,
    price: Number(priceAmount),
    currency: raw.pricing?.currency || raw.currency || 'INR',
    priceNegotiable: Boolean(raw.pricing?.negotiable ?? raw.priceNegotiable),
    rentPeriod: raw.pricing?.rentPeriod || raw.rentPeriod || null,
    deposit: raw.pricing?.deposit ?? raw.deposit ?? null,
    area: Number(areaValue),
    areaUnit,
    areaUnitLabel: AREA_UNIT_LABELS[areaUnit] || areaUnit,
    areaSquareMeters: raw.area?.squareMeters ?? null,
    bedrooms,
    bathrooms,
    parking,
    furnishing,
    furnishingCode: rawFurnishing,
    location: locationDisplay,
    locationObj: loc,
    city: loc.city || raw.city || '',
    amenities,
    images,
    postedBy: sellerName,
    postedByPhone: sellerPhone,
    postedByType: 'owner',
    postedDate: createdAt.split('T')[0],
    createdAt,
    verified: raw.verified ?? listingStatus === 'PUBLISHED',
    listingStatus,
    availability: raw.availability || 'AVAILABLE',
    isArchived: Boolean(raw.isArchived || listingStatus === 'ARCHIVED'),
    details: raw.details || {},
    raw
  };
};

const extractPropertyList = (res) => {
  const data = res?.data ?? res ?? {};
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data.properties)
      ? data.properties
      : Array.isArray(data.items)
        ? data.items
        : [];
  return {
    properties: list.map(normalizeProperty),
    meta: res?.meta || data?.meta || null
  };
};

const extractSingleProperty = (res) => {
  const data = res?.data ?? res ?? {};
  const prop = data.property ?? data;
  return normalizeProperty(prop);
};

// GET /api/v1/properties — Search published properties
export const getPublishedProperties = async (params = {}) => {
  const res = await apiRequest('/api/v1/properties', {
    method: 'GET',
    auth: false,
    query: params
  });
  return extractPropertyList(res);
};

// GET /api/v1/properties/search — Search published properties
export const searchPublishedProperties = async (params = {}) => {
  const res = await apiRequest('/api/v1/properties/search', {
    method: 'GET',
    auth: false,
    query: params
  });
  return extractPropertyList(res);
};

// GET /api/v1/properties/latest — Get the latest active and available listings
export const getLatestProperties = async (limit = 6) => {
  const res = await apiRequest('/api/v1/properties/latest', {
    method: 'GET',
    auth: false,
    query: { limit }
  });
  return extractPropertyList(res);
};

// GET /api/v1/properties/categories — List property categories and types
export const getPropertyCategories = async () => {
  const res = await apiRequest('/api/v1/properties/categories', {
    method: 'GET',
    auth: false
  });
  const data = res?.data ?? res ?? {};
  return Array.isArray(data) ? data : data.categories || [];
};

// GET /api/v1/properties/{id} — Get a published property and public owner contact
export const getPublishedPropertyById = async (id) => {
  const res = await apiRequest(`/api/v1/properties/${id}`, {
    method: 'GET',
    auth: false
  });
  return extractSingleProperty(res);
};

// POST /api/v1/properties/{propertyId}/reports — Report a publicly listed property
export const reportPublishedProperty = async (propertyId, { reason, details, reporterEmail }) => {
  const body = { reason };
  if (details && details.trim()) body.details = details.trim();
  if (reporterEmail && reporterEmail.trim()) body.reporterEmail = reporterEmail.trim();
  return apiRequest(`/api/v1/properties/${propertyId}/reports`, {
    method: 'POST',
    auth: false,
    body
  });
};

// GET /api/v1/seller/properties — List the authenticated seller's properties
export const getSellerProperties = async (includeArchived = false) => {
  const res = await apiRequest('/api/v1/seller/properties', {
    method: 'GET',
    auth: true,
    query: { includeArchived }
  });
  return extractPropertyList(res);
};

// POST /api/v1/seller/properties — Create a property listing or draft
export const createSellerProperty = async (payload) => {
  const res = await apiRequest('/api/v1/seller/properties', {
    method: 'POST',
    auth: true,
    body: payload
  });
  return extractSingleProperty(res);
};

// GET /api/v1/seller/properties/{id} — Get an owned property
export const getSellerPropertyById = async (id) => {
  const res = await apiRequest(`/api/v1/seller/properties/${id}`, {
    method: 'GET',
    auth: true
  });
  return extractSingleProperty(res);
};

// PATCH /api/v1/seller/properties/{id} — Update an owned property
export const updateSellerProperty = async (id, payload) => {
  const res = await apiRequest(`/api/v1/seller/properties/${id}`, {
    method: 'PATCH',
    auth: true,
    body: payload
  });
  return extractSingleProperty(res);
};

// DELETE /api/v1/seller/properties/{id} — Archive an owned property
export const archiveSellerProperty = async (id) => {
  return apiRequest(`/api/v1/seller/properties/${id}`, {
    method: 'DELETE',
    auth: true
  });
};

// PATCH /api/v1/seller/properties/{id}/listing-status — Publish, pause, reactivate, or mark completed
export const updateSellerListingStatus = async (id, status) => {
  const res = await apiRequest(`/api/v1/seller/properties/${id}/listing-status`, {
    method: 'PATCH',
    auth: true,
    body: { status }
  });
  return extractSingleProperty(res);
};
