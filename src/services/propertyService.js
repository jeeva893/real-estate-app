import { apiRequest, resolveResourceUrl } from './api';

const FALLBACK_IMAGE = '/Gemini_Generated_Image_asalowner.png';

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
  if (typeof item !== 'string' && item.type && item.type !== 'IMAGE') return null;

  const direct = typeof item === 'string' ? item : item.url || item.publicUrl || item.src;
  const mediaId = typeof item === 'string' ? null : item.mediaId || item.id;
  const url = direct
    ? /^https?:\/\//i.test(direct)
      ? direct
      : resolveResourceUrl(direct)
    : mediaId
      ? resolveResourceUrl(`/api/v1/media/${mediaId}`)
      : null;

  if (!url) return null;
  try {
    const pathname = new URL(url, 'https://asalowner.invalid').pathname;
    if (/\/(?:gallery|search)(?:\/|$)/i.test(pathname)) return null;
  } catch {
    return null;
  }
  return url;
};

export const normalizeProperty = (raw) => {
  if (!raw || typeof raw !== 'object') return null;

  const typeName = raw.propertyType?.name || raw.typeName || raw.type || 'Property';
  const categoryName = raw.category?.name || raw.categoryName || 'Residential';

  const mediaList = Array.isArray(raw.media)
    ? [...raw.media]
        .sort((a, b) => Number(Boolean(b?.isPrimary)) - Number(Boolean(a?.isPrimary)) ||
          Number(a?.sortOrder || 0) - Number(b?.sortOrder || 0))
        .map(resolveMediaUrl)
        .filter(Boolean)
    : Array.isArray(raw.images)
      ? raw.images.map(resolveMediaUrl).filter(Boolean)
      : [];

  const images = mediaList.length > 0 ? mediaList : [FALLBACK_IMAGE];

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
  const bhk = Number(detailsValues.bhk ?? raw.bhk ?? detailsValues.bedrooms ?? raw.bedrooms ?? 0);
  const bedrooms = Number(detailsValues.bedrooms ?? raw.bedrooms ?? bhk);
  const bathrooms = Number(detailsValues.bathrooms ?? raw.bathrooms ?? 0);
  const parkingVal = detailsValues.parkingSpaces ?? detailsValues.parking ?? raw.parking ?? 0;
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

  const createdAt = raw.publishedAt || raw.createdAt || raw.postedDate || '';

  return {
    id: raw.id ?? raw._id,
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
    bhk,
    bedrooms,
    bathrooms,
    parking,
    facing: detailsValues.facing || raw.facing || '',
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
    postedDate: createdAt ? createdAt.split('T')[0] : '',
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
        : null;
  if (!list) {
    throw new Error('The properties API returned an unexpected response.');
  }
  return {
    properties: list.map(normalizeProperty).filter((property) => property?.id !== undefined && property?.id !== null),
    meta: res?.meta || data?.meta || null
  };
};

const extractSingleProperty = (res) => {
  const data = res?.data ?? res ?? {};
  const prop = data.property ?? data;
  const property = normalizeProperty(prop);
  if (!property?.id) {
    throw new Error('The property API returned an unexpected response.');
  }
  return property;
};

// GET /api/v1/properties — Search published properties
export const getPublishedProperties = async (params = {}, { signal } = {}) => {
  const res = await apiRequest('/api/v1/properties', {
    method: 'GET',
    auth: false,
    query: params,
    signal
  });
  return extractPropertyList(res);
};

// GET /api/v1/properties/search — Search published properties
export const searchPublishedProperties = async (params = {}, { signal } = {}) => {
  const res = await apiRequest('/api/v1/properties/search', {
    method: 'GET',
    auth: false,
    query: params,
    signal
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
  const categories = Array.isArray(data) ? data : data.categories;
  if (!Array.isArray(categories)) {
    throw new Error('The property categories API returned an unexpected response.');
  }
  return categories;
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
