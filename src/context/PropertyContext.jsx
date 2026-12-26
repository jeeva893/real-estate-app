import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  getPublishedProperties,
  searchPublishedProperties,
  getLatestProperties,
  getPropertyCategories,
  getPublishedPropertyById,
  reportPublishedProperty,
  getSellerProperties,
  createSellerProperty,
  getSellerPropertyById,
  updateSellerProperty,
  archiveSellerProperty,
  updateSellerListingStatus
} from '../services/propertyService';

const PropertyContext = createContext(null);

const FAVORITES_KEY = 'asalowner_favorites';
const LEGACY_TRUE_OWNER_FAVORITES_KEY = 'trueowner_favorites';
const LEGACY_JEEVA_FAVORITES_KEY = 'jeeva_favorites';
const LEGACY_FAVORITES_KEY = 'propdeal_favorites';

export const DB_CATEGORIES = [
  {
    name: 'Residential',
    slug: 'residential',
    types: [
      { name: 'Apartment', slug: 'apartment' },
      { name: 'Flat', slug: 'flat' },
      { name: 'Independent House', slug: 'independent-house' },
      { name: 'Villa', slug: 'villa' },
      { name: 'Duplex', slug: 'duplex' }
    ]
  },
  {
    name: 'Land',
    slug: 'land',
    types: [
      { name: 'Residential Plot', slug: 'residential-plot' },
      { name: 'Approved Plot', slug: 'approved-plot' },
      { name: 'Unapproved Plot', slug: 'unapproved-plot' },
      { name: 'Agricultural Land', slug: 'agricultural-land' },
      { name: 'Farm Land', slug: 'farm-land' }
    ]
  },
  {
    name: 'Commercial',
    slug: 'commercial',
    types: [
      { name: 'Shop', slug: 'shop' },
      { name: 'Office', slug: 'office' },
      { name: 'Showroom', slug: 'showroom' },
      { name: 'Commercial Building', slug: 'commercial-building' }
    ]
  },
  {
    name: 'Industrial',
    slug: 'industrial',
    types: [
      { name: 'Factory', slug: 'factory' },
      { name: 'Warehouse', slug: 'warehouse' },
      { name: 'Industrial Building', slug: 'industrial-building' },
      { name: 'Industrial Land', slug: 'industrial-land' }
    ]
  }
];

export const PropertyProvider = ({ children }) => {
  const [latestProperties, setLatestProperties] = useState([]);
  const [categories, setCategories] = useState(DB_CATEGORIES);
  const [apiCategoriesLoaded, setApiCategoriesLoaded] = useState(false);
  const [categoryError, setCategoryError] = useState('');
  const [favorites, setFavorites] = useState(() => {
    try {
      let saved = localStorage.getItem(FAVORITES_KEY);
      if (saved === null) {
        saved = localStorage.getItem(LEGACY_TRUE_OWNER_FAVORITES_KEY);
        if (saved === null) saved = localStorage.getItem(LEGACY_JEEVA_FAVORITES_KEY);
        if (saved === null) saved = localStorage.getItem(LEGACY_FAVORITES_KEY);
        if (saved !== null) localStorage.setItem(FAVORITES_KEY, saved);
      }
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [savedPropertyMap, setSavedPropertyMap] = useState({});

  useEffect(() => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  }, [favorites]);

  const loadCategories = useCallback(async () => {
    try {
      const apiCats = await getPropertyCategories();
      if (Array.isArray(apiCats) && apiCats.length > 0) {
        setCategories(apiCats);
      } else {
        setCategories(DB_CATEGORIES);
      }
      setCategoryError('');
    } catch (error) {
      setCategories(DB_CATEGORIES);
      setCategoryError(error.message || 'Unable to load property categories.');
    } finally {
      setApiCategoriesLoaded(true);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const allPropertyTypes = Array.from(
    new Set(
      categories.flatMap((c) => {
        const types = c.propertyTypes || c.types || [];
        return types.map((t) => (typeof t === 'string' ? t : t.name)).filter(Boolean);
      })
    )
  );

  const toggleFavorite = useCallback((propertyOrId) => {
    const id = typeof propertyOrId === 'object' ? propertyOrId.id : propertyOrId;
    if (typeof propertyOrId === 'object' && propertyOrId?.id) {
      setSavedPropertyMap((prev) => ({ ...prev, [propertyOrId.id]: propertyOrId }));
    }
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const fetchLatest = useCallback(async (limit = 6) => {
    const res = await getLatestProperties(limit);
    setLatestProperties(res.properties);
    return res;
  }, []);

  const fetchProperties = useCallback(async (params = {}, options = {}) => {
    const { useSearch = false, ...requestOptions } = options;
    return useSearch
      ? searchPublishedProperties(params, requestOptions)
      : getPublishedProperties(params, requestOptions);
  }, []);

  const fetchPropertyDetail = useCallback(async (id) => {
    return getPublishedPropertyById(id);
  }, []);

  const submitPropertyReport = useCallback(async (propertyId, payload) => {
    return reportPublishedProperty(propertyId, payload);
  }, []);

  const fetchSellerListings = useCallback(async (includeArchived = false) => {
    return getSellerProperties(includeArchived);
  }, []);

  const fetchSellerPropertyDetail = useCallback(async (id) => {
    return getSellerPropertyById(id);
  }, []);

  const createProperty = useCallback(async (payload) => {
    return createSellerProperty(payload);
  }, []);

  const updateProperty = useCallback(async (id, payload) => {
    return updateSellerProperty(id, payload);
  }, []);

  const archiveProperty = useCallback(async (id) => {
    return archiveSellerProperty(id);
  }, []);

  const changeListingStatus = useCallback(async (id, status) => {
    return updateSellerListingStatus(id, status);
  }, []);

  return (
    <PropertyContext.Provider
      value={{
        latestProperties,
        categories,
        allPropertyTypes,
        apiCategoriesLoaded,
        categoryError,
        favorites,
        savedPropertyMap,
        toggleFavorite,
        loadCategories,
        fetchLatest,
        fetchProperties,
        fetchPropertyDetail,
        submitPropertyReport,
        fetchSellerListings,
        fetchSellerPropertyDetail,
        createProperty,
        updateProperty,
        archiveProperty,
        changeListingStatus
      }}
    >
      {children}
    </PropertyContext.Provider>
  );
};

export const useProperty = () => useContext(PropertyContext);
