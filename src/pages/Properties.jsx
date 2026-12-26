import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PropertyCard from '../components/PropertyCard';
import { useProperty } from '../context/PropertyContext';
import './Properties.css';

const FILTER_KEYS = [
  'purpose',
  'categoryName',
  'typeName',
  'location',
  'city',
  'district',
  'locality',
  'pincode',
  'minPrice',
  'maxPrice',
  'minArea',
  'maxArea',
  'areaUnit',
  'bhk',
  'bedrooms',
  'bathrooms',
  'furnishingStatus',
  'facing',
  'parking',
  'availability'
];

const EMPTY_FILTERS = Object.fromEntries(FILTER_KEYS.map((key) => [key, '']));
const DEFAULT_SORT = 'LATEST';
const SORT_OPTIONS = ['LATEST', 'OLDEST', 'PRICE_ASC', 'PRICE_DESC', 'AREA_ASC', 'AREA_DESC'];
const AREA_UNITS = [
  ['SQ_FEET', 'Sq.ft'],
  ['SQ_METER', 'Sq.m'],
  ['CENT', 'Cent'],
  ['ACRE', 'Acre'],
  ['GROUND', 'Ground'],
  ['HECTARE', 'Hectare']
];

const readFilters = (params) => {
  const filters = { ...EMPTY_FILTERS };
  FILTER_KEYS.forEach((key) => {
    const value = params.get(key);
    if (value !== null) filters[key] = value;
  });
  const purpose = filters.purpose.toUpperCase();
  if (purpose === 'BUY' || purpose === 'SELL') filters.purpose = 'SALE';
  else if (purpose === 'RENT' || purpose === 'LEASE' || purpose === 'SALE') {
    filters.purpose = purpose;
  } else {
    filters.purpose = '';
  }
  if (!filters.typeName) filters.typeName = params.get('type') || '';
  if (!filters.location) filters.location = params.get('search') || '';
  return filters;
};

const readSort = (params) => {
  const sort = params.get('sort') || DEFAULT_SORT;
  return SORT_OPTIONS.includes(sort) ? sort : DEFAULT_SORT;
};

const readPage = (params) => {
  const page = Number(params.get('page') || 1);
  return Number.isInteger(page) && page > 0 ? page : 1;
};

const validateFilters = (filters) => {
  const numericFields = [
    ['Minimum price', filters.minPrice],
    ['Maximum price', filters.maxPrice],
    ['Minimum area', filters.minArea],
    ['Maximum area', filters.maxArea],
    ['BHK', filters.bhk],
    ['Bedrooms', filters.bedrooms],
    ['Bathrooms', filters.bathrooms]
  ];

  for (const [label, value] of numericFields) {
    if (value !== '' && (!Number.isFinite(Number(value)) || Number(value) < 0)) {
      return `${label} must be a non-negative number.`;
    }
  }

  for (const [label, value] of [
    ['BHK', filters.bhk],
    ['Bedrooms', filters.bedrooms],
    ['Bathrooms', filters.bathrooms]
  ]) {
    if (value !== '' && !Number.isInteger(Number(value))) {
      return `${label} must be a whole number.`;
    }
  }

  if (filters.minPrice && filters.maxPrice && Number(filters.minPrice) > Number(filters.maxPrice)) {
    return 'Minimum price cannot be greater than maximum price.';
  }
  if (filters.minArea && filters.maxArea && Number(filters.minArea) > Number(filters.maxArea)) {
    return 'Minimum area cannot be greater than maximum area.';
  }
  return '';
};

const createSearchParams = (filters, sort, page) => {
  const params = new URLSearchParams();
  FILTER_KEYS.forEach((key) => {
    const value = filters[key];
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params.set(key, String(value).trim());
    }
  });
  params.set('sort', sort);
  params.set('page', String(page));
  params.set('limit', '12');
  return params;
};

const Properties = () => {
  const { fetchProperties, categories, categoryError } = useProperty();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchString = searchParams.toString();
  const [filters, setFilters] = useState(() => readFilters(searchParams));
  const [results, setResults] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [validationError, setValidationError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const activeParams = new URLSearchParams(searchString);
  const activeFilters = readFilters(activeParams);
  const sort = readSort(activeParams);
  const page = readPage(activeParams);

  useEffect(() => {
    setFilters(readFilters(new URLSearchParams(searchString)));
    setValidationError('');
  }, [searchString]);

  useEffect(() => {
    const params = new URLSearchParams(searchString);
    const queryFilters = readFilters(params);
    const querySort = readSort(params);
    const queryPage = readPage(params);
    const invalidFilters = validateFilters(queryFilters);

    if (invalidFilters) {
      setError(invalidFilters);
      setResults([]);
      setMeta({
        page: queryPage,
        limit: 12,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false
      });
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError('');
    setResults([]);
    setMeta({
      page: queryPage,
      limit: 12,
      total: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false
    });

    const loadResults = async () => {
      try {
        const response = await fetchProperties({
          ...queryFilters,
          sort: querySort,
          page: queryPage,
          limit: 12
        }, { useSearch: true, signal: controller.signal });
        if (!active) return;
        setResults(response.properties);
        setMeta(response.meta || {
          page: queryPage,
          limit: 12,
          total: response.properties.length,
          totalPages: response.properties.length ? 1 : 0,
          hasNextPage: false,
          hasPreviousPage: queryPage > 1
        });
      } catch (requestError) {
        if (active && requestError.name !== 'AbortError') {
          setError(requestError.message || 'Unable to load properties.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadResults();
    return () => {
      active = false;
      controller.abort();
    };
  }, [searchString, fetchProperties, retryCount]);

  const selectedCategory = categories.find((category) =>
    (typeof category === 'string' ? category : category.name) === filters.categoryName
  );
  const visiblePropertyTypes = selectedCategory
    ? (selectedCategory.types || selectedCategory.propertyTypes || []).map((type) =>
        typeof type === 'string' ? type : type.name
      )
    : categories.flatMap((category) =>
        (category.types || category.propertyTypes || []).map((type) =>
          typeof type === 'string' ? type : type.name
        )
      );

  const handleFilterChange = (key, value) => {
    setValidationError('');
    setFilters((previous) => ({
      ...previous,
      [key]: value,
      ...(key === 'categoryName' ? { typeName: '' } : {})
    }));
  };

  const handleSearch = (event) => {
    event.preventDefault();
    const invalidFilters = validateFilters(filters);
    if (invalidFilters) {
      setValidationError(invalidFilters);
      return;
    }
    setValidationError('');
    setSearchParams(createSearchParams(filters, sort, 1));
  };

  const handleClearFilters = () => {
    setFilters({ ...EMPTY_FILTERS });
    setValidationError('');
    setSearchParams({});
  };

  const updateResultsUrl = (nextSort, nextPage) => {
    setSearchParams(createSearchParams(activeFilters, nextSort, nextPage));
  };

  const total = Number(meta.total) || 0;
  const totalPages = Number(meta.totalPages) || 0;
  const canGoPrevious = meta.hasPreviousPage ?? page > 1;
  const canGoNext = meta.hasNextPage ?? page < totalPages;

  return (
    <div className="properties-page">
      <aside className="filters-sidebar">
        <div className="filters-heading-row">
          <h2 className="filter-heading">Find a property</h2>
          <button type="button" className="filters-clear-link" onClick={handleClearFilters}>
            Clear all
          </button>
        </div>

        <form className="filters-form" onSubmit={handleSearch}>
          {categoryError && (
            <p className="filter-category-error" role="status">
              {categoryError} Showing the available category options instead.
            </p>
          )}
          <div className="filter-group">
            <label>Purpose</label>
            <div className="filter-buttons">
              {[
                { value: '', label: 'Any' },
                { value: 'SALE', label: 'Buy' },
                { value: 'RENT', label: 'Rent' },
                { value: 'LEASE', label: 'Lease' }
              ].map((option) => (
                <button
                  key={option.label}
                  type="button"
                  className={`filter-btn ${filters.purpose === option.value ? 'active' : ''}`}
                  onClick={() => handleFilterChange('purpose', option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-category">Category</label>
            <select
              id="filter-category"
              value={filters.categoryName}
              onChange={(event) => handleFilterChange('categoryName', event.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((category) => {
                const name = typeof category === 'string' ? category : category.name;
                return <option key={name} value={name}>{name}</option>;
              })}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="filter-type">Property type</label>
            <select
              id="filter-type"
              value={filters.typeName}
              onChange={(event) => handleFilterChange('typeName', event.target.value)}
            >
              <option value="">All types</option>
              {visiblePropertyTypes.filter(Boolean).map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

          <details className="advanced-filters">
            <summary>Advanced filters</summary>
            <div className="advanced-filter-content">
              <div className="filter-group">
                <label>Budget (₹)</label>
                <div className="price-inputs">
                  <input
                    type="number"
                    min="0"
                    placeholder="Min"
                    aria-label="Minimum price"
                    value={filters.minPrice}
                    onChange={(event) => handleFilterChange('minPrice', event.target.value)}
                  />
                  <span>to</span>
                  <input
                    type="number"
                    min="0"
                    placeholder="Max"
                    aria-label="Maximum price"
                    value={filters.maxPrice}
                    onChange={(event) => handleFilterChange('maxPrice', event.target.value)}
                  />
                </div>
              </div>

              <div className="filter-group">
                <label>Area</label>
                <div className="price-inputs area-inputs">
                  <input
                    type="number"
                    min="0"
                    placeholder="Min"
                    aria-label="Minimum area"
                    value={filters.minArea}
                    onChange={(event) => handleFilterChange('minArea', event.target.value)}
                  />
                  <span>to</span>
                  <input
                    type="number"
                    min="0"
                    placeholder="Max"
                    aria-label="Maximum area"
                    value={filters.maxArea}
                    onChange={(event) => handleFilterChange('maxArea', event.target.value)}
                  />
                </div>
              </div>

              <div className="filter-group">
                <label htmlFor="filter-area-unit">Area unit</label>
                <select
                  id="filter-area-unit"
                  value={filters.areaUnit}
                  onChange={(event) => handleFilterChange('areaUnit', event.target.value)}
                >
                  <option value="">Any unit</option>
                  {AREA_UNITS.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              <div className="filter-group filter-number-grid">
                <label htmlFor="filter-bhk">BHK</label>
                <input
                  id="filter-bhk"
                  type="number"
                  min="0"
                  step="1"
                  value={filters.bhk}
                  onChange={(event) => handleFilterChange('bhk', event.target.value)}
                />
                <label htmlFor="filter-bedrooms">Bedrooms</label>
                <input
                  id="filter-bedrooms"
                  type="number"
                  min="0"
                  step="1"
                  value={filters.bedrooms}
                  onChange={(event) => handleFilterChange('bedrooms', event.target.value)}
                />
                <label htmlFor="filter-bathrooms">Bathrooms</label>
                <input
                  id="filter-bathrooms"
                  type="number"
                  min="0"
                  step="1"
                  value={filters.bathrooms}
                  onChange={(event) => handleFilterChange('bathrooms', event.target.value)}
                />
              </div>

              <div className="filter-group">
                <label htmlFor="filter-furnishing">Furnishing</label>
                <select
                  id="filter-furnishing"
                  value={filters.furnishingStatus}
                  onChange={(event) => handleFilterChange('furnishingStatus', event.target.value)}
                >
                  <option value="">Any furnishing</option>
                  <option value="FURNISHED">Fully furnished</option>
                  <option value="SEMI_FURNISHED">Semi-furnished</option>
                  <option value="UNFURNISHED">Unfurnished</option>
                </select>
              </div>

              <div className="filter-group">
                <label htmlFor="filter-facing">Facing</label>
                <input
                  id="filter-facing"
                  type="text"
                  placeholder="e.g. East"
                  value={filters.facing}
                  onChange={(event) => handleFilterChange('facing', event.target.value)}
                />
              </div>

              <div className="filter-group">
                <label htmlFor="filter-parking">Parking</label>
                <select
                  id="filter-parking"
                  value={filters.parking}
                  onChange={(event) => handleFilterChange('parking', event.target.value)}
                >
                  <option value="">Any</option>
                  <option value="true">Parking available</option>
                  <option value="false">No parking</option>
                </select>
              </div>

              <div className="filter-group">
                <label htmlFor="filter-availability">Availability</label>
                <select
                  id="filter-availability"
                  value={filters.availability}
                  onChange={(event) => handleFilterChange('availability', event.target.value)}
                >
                  <option value="">Any availability</option>
                  <option value="AVAILABLE">Available</option>
                  <option value="UNDER_OFFER">Under offer</option>
                  <option value="UNAVAILABLE">Unavailable</option>
                </select>
              </div>

              <div className="filter-group">
                <label htmlFor="filter-city">City</label>
                <input
                  id="filter-city"
                  type="text"
                  value={filters.city}
                  onChange={(event) => handleFilterChange('city', event.target.value)}
                />
              </div>

              <div className="filter-group">
                <label htmlFor="filter-district">District</label>
                <input
                  id="filter-district"
                  type="text"
                  value={filters.district}
                  onChange={(event) => handleFilterChange('district', event.target.value)}
                />
              </div>

              <div className="filter-group">
                <label htmlFor="filter-locality">Locality</label>
                <input
                  id="filter-locality"
                  type="text"
                  value={filters.locality}
                  onChange={(event) => handleFilterChange('locality', event.target.value)}
                />
              </div>

              <div className="filter-group">
                <label htmlFor="filter-pincode">Pincode</label>
                <input
                  id="filter-pincode"
                  type="text"
                  inputMode="numeric"
                  value={filters.pincode}
                  onChange={(event) => handleFilterChange('pincode', event.target.value)}
                />
              </div>
            </div>
          </details>

          {validationError && <p className="filter-validation-error" role="alert">{validationError}</p>}
          <button type="submit" className="apply-filters-btn">Search properties</button>
        </form>
      </aside>

      <main className="results-section">
        <div className="results-header">
          <div>
            <h1>{total} {total === 1 ? 'Property' : 'Properties'} Found</h1>
            {!loading && !error && totalPages > 0 && (
              <p className="results-count">Page {meta.page || page} of {totalPages}</p>
            )}
          </div>
          <label className="sort-control">
            <span>Sort by</span>
            <select
              value={sort}
              onChange={(event) => updateResultsUrl(event.target.value, 1)}
              className="sort-select"
              aria-label="Sort properties"
            >
              <option value="LATEST">Newest first</option>
              <option value="OLDEST">Oldest first</option>
              <option value="PRICE_ASC">Price: low to high</option>
              <option value="PRICE_DESC">Price: high to low</option>
              <option value="AREA_DESC">Largest area</option>
              <option value="AREA_ASC">Smallest area</option>
            </select>
          </label>
        </div>

        {error && (
          <div className="results-error" role="alert">
            <p>{error}</p>
            <button type="button" onClick={() => setRetryCount((count) => count + 1)}>Retry</button>
          </div>
        )}

        {loading ? (
          <div className="results-grid" aria-label="Loading properties" aria-busy="true">
            {Array.from({ length: 6 }, (_, index) => (
              <div className="property-skeleton" key={index}>
                <div className="skeleton-image" />
                <div className="skeleton-line skeleton-price" />
                <div className="skeleton-line" />
                <div className="skeleton-line skeleton-short" />
              </div>
            ))}
          </div>
        ) : !error && results.length > 0 ? (
          <>
            <div className="results-grid">
              {results.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="pagination-bar">
                <button
                  type="button"
                  className="page-btn"
                  disabled={!canGoPrevious}
                  onClick={() => updateResultsUrl(sort, Math.max(1, page - 1))}
                >
                  Previous
                </button>
                <span className="page-info">
                  Page {meta.page || page} of {totalPages} · {total} properties
                </span>
                <button
                  type="button"
                  className="page-btn"
                  disabled={!canGoNext}
                  onClick={() => updateResultsUrl(sort, page + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </>
        ) : !error ? (
          <div className="no-results">
            <span className="no-results-icon" aria-hidden="true">⌂</span>
            <h2>No properties found</h2>
            <p>Try adjusting your filters to find more properties.</p>
            <button type="button" className="clear-filters" onClick={handleClearFilters}>
              Clear filters
            </button>
          </div>
        ) : null}
      </main>
    </div>
  );
};

export default Properties;
