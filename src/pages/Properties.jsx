import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import PropertyCard from '../components/PropertyCard';
import { useProperty } from '../context/PropertyContext';
import { cities } from '../data/properties';
import './Properties.css';

const mapPurposeParam = (raw) => {
  if (!raw) return '';
  const upper = raw.toUpperCase();
  if (upper === 'BUY' || upper === 'SELL' || upper === 'SALE') return 'SALE';
  if (upper === 'RENT') return 'RENT';
  if (upper === 'LEASE') return 'LEASE';
  return '';
};

const Properties = () => {
  const { fetchProperties, categories, allPropertyTypes } = useProperty();
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState({
    purpose: mapPurposeParam(searchParams.get('purpose')),
    categoryName: searchParams.get('categoryName') || '',
    typeName: searchParams.get('typeName') || searchParams.get('type') || '',
    city: searchParams.get('city') || '',
    location: searchParams.get('location') || searchParams.get('search') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    bhk: searchParams.get('bhk') || '',
    furnishingStatus: searchParams.get('furnishingStatus') || '',
    availability: searchParams.get('availability') || ''
  });

  const [sort, setSort] = useState(searchParams.get('sort') || 'LATEST');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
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

  useEffect(() => {
    setFilters({
      purpose: mapPurposeParam(searchParams.get('purpose')),
      categoryName: searchParams.get('categoryName') || '',
      typeName: searchParams.get('typeName') || searchParams.get('type') || '',
      city: searchParams.get('city') || '',
      location: searchParams.get('location') || searchParams.get('search') || '',
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      bhk: searchParams.get('bhk') || '',
      furnishingStatus: searchParams.get('furnishingStatus') || '',
      availability: searchParams.get('availability') || ''
    });
  }, [searchParams]);

  const loadResults = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query = {
        ...filters,
        sort,
        page,
        limit: 12
      };
      const hasSearchFilters = Boolean(
        filters.purpose ||
          filters.categoryName ||
          filters.typeName ||
          filters.city ||
          filters.location ||
          filters.minPrice ||
          filters.maxPrice ||
          filters.bhk ||
          filters.furnishingStatus ||
          filters.availability
      );
      const res = await fetchProperties(query, { useSearch: hasSearchFilters });
      setResults(res.properties || []);
      if (res.meta) {
        setMeta(res.meta);
      } else {
        setMeta({
          page,
          limit: 12,
          total: res.properties?.length || 0,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false
        });
      }
    } catch (err) {
      setError(err.message || 'Failed to load properties');
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [filters, sort, page, fetchProperties]);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const selectedCatObj = categories.find(
    (c) => (typeof c === 'string' ? c : c.name) === filters.categoryName
  );
  const visiblePropertyTypes = filters.categoryName && selectedCatObj
    ? (selectedCatObj.propertyTypes || selectedCatObj.types || []).map((t) =>
        typeof t === 'string' ? t : t.name
      )
    : allPropertyTypes;

  const handleFilterChange = (key, value) => {
    setPage(1);
    if (key === 'categoryName') {
      setFilters((prev) => ({ ...prev, categoryName: value, typeName: '' }));
      return;
    }
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleClearFilters = () => {
    setPage(1);
    setSort('LATEST');
    setFilters({
      purpose: '',
      categoryName: '',
      typeName: '',
      city: '',
      location: '',
      minPrice: '',
      maxPrice: '',
      bhk: '',
      furnishingStatus: '',
      availability: ''
    });
    setSearchParams({});
  };

  return (
    <div className="properties-page">
      {/* Filters Sidebar */}
      <aside className="filters-sidebar">
        <h3 className="filter-heading">Filters</h3>

        <div className="filter-group">
          <label>Purpose</label>
          <div className="filter-buttons">
            {[
              { value: '', label: 'All' },
              { value: 'SALE', label: 'Buy' },
              { value: 'RENT', label: 'Rent' },
              { value: 'LEASE', label: 'Lease' }
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                className={`filter-btn ${filters.purpose === opt.value ? 'active' : ''}`}
                onClick={() => handleFilterChange('purpose', opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <label>Category</label>
          <select
            value={filters.categoryName}
            onChange={(e) => handleFilterChange('categoryName', e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((c) => {
              const name = typeof c === 'string' ? c : c.name;
              return (
                <option key={name} value={name}>
                  {name}
                </option>
              );
            })}
          </select>
        </div>

        <div className="filter-group">
          <label>Property Type</label>
          <select
            value={filters.typeName}
            onChange={(e) => handleFilterChange('typeName', e.target.value)}
          >
            <option value="">All Types</option>
            {visiblePropertyTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>City</label>
          <select
            value={filters.city}
            onChange={(e) => handleFilterChange('city', e.target.value)}
          >
            <option value="">All Cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>BHK / Bedrooms</label>
          <div className="filter-buttons">
            {['', '1', '2', '3', '4'].map((b) => (
              <button
                key={b}
                type="button"
                className={`filter-btn ${filters.bhk === b ? 'active' : ''}`}
                onClick={() => handleFilterChange('bhk', b)}
              >
                {b || 'Any'}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <label>Furnishing</label>
          <select
            value={filters.furnishingStatus}
            onChange={(e) => handleFilterChange('furnishingStatus', e.target.value)}
          >
            <option value="">Any Furnishing</option>
            <option value="FURNISHED">Fully Furnished</option>
            <option value="SEMI_FURNISHED">Semi-Furnished</option>
            <option value="UNFURNISHED">Unfurnished</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Availability</label>
          <select
            value={filters.availability}
            onChange={(e) => handleFilterChange('availability', e.target.value)}
          >
            <option value="">Any</option>
            <option value="AVAILABLE">Available</option>
            <option value="UNDER_OFFER">Under Offer</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Price Range (₹)</label>
          <div className="price-inputs">
            <input
              type="number"
              placeholder="Min"
              value={filters.minPrice}
              onChange={(e) => handleFilterChange('minPrice', e.target.value)}
            />
            <span>to</span>
            <input
              type="number"
              placeholder="Max"
              value={filters.maxPrice}
              onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
            />
          </div>
        </div>

        <div className="filter-group">
          <label>Location / Keyword</label>
          <input
            type="text"
            placeholder="Locality, city, pincode..."
            value={filters.location}
            onChange={(e) => handleFilterChange('location', e.target.value)}
            className="filter-search"
          />
        </div>

        <button type="button" className="clear-filters" onClick={handleClearFilters}>
          Clear All Filters
        </button>
      </aside>

      {/* Results */}
      <main className="results-section">
        <div className="results-header">
          <h2>{meta?.total ?? results.length} Properties Found</h2>
          <select
            value={sort}
            onChange={(e) => {
              setPage(1);
              setSort(e.target.value);
            }}
            className="sort-select"
          >
            <option value="LATEST">Newest First</option>
            <option value="OLDEST">Oldest First</option>
            <option value="PRICE_ASC">Price: Low to High</option>
            <option value="PRICE_DESC">Price: High to Low</option>
            <option value="AREA_DESC">Largest Area</option>
            <option value="AREA_ASC">Smallest Area</option>
          </select>
        </div>

        {error && <div className="results-error">{error}</div>}

        {loading ? (
          <div className="no-results">
            <span className="no-results-icon">⏳</span>
            <h3>Loading properties...</h3>
          </div>
        ) : results.length > 0 ? (
          <>
            <div className="results-grid">
              {results.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>

            {meta.totalPages > 1 && (
              <div className="pagination-bar">
                <button
                  type="button"
                  className="page-btn"
                  disabled={!meta.hasPreviousPage && page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  ← Previous
                </button>
                <span className="page-info">
                  Page {meta.page || page} of {meta.totalPages}
                </span>
                <button
                  type="button"
                  className="page-btn"
                  disabled={!meta.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next →
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="no-results">
            <span className="no-results-icon">🏠</span>
            <h3>No properties found</h3>
            <p>Try adjusting your filters to find more properties</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default Properties;
