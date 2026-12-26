import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProperty } from '../context/PropertyContext';
import LocationAutocomplete from './LocationAutocomplete';
import './SearchBar.css';

const SearchBar = () => {
  const navigate = useNavigate();
  const { categories, categoryError } = useProperty();
  const [purpose, setPurpose] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [typeName, setTypeName] = useState('');
  const [location, setLocation] = useState('');
  const [selectedLocation, setSelectedLocation] = useState(null);

  const selectedCategory = categories.find((category) =>
    (typeof category === 'string' ? category : category.name) === categoryName
  );
  const visibleTypes = selectedCategory
    ? (selectedCategory.types || selectedCategory.propertyTypes || []).map((type) =>
        typeof type === 'string' ? type : type.name
      )
    : categories.flatMap((category) =>
        (category.types || category.propertyTypes || []).map((type) =>
          typeof type === 'string' ? type : type.name
        )
      );

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (purpose) params.set('purpose', purpose);
    if (categoryName) params.set('categoryName', categoryName);
    if (typeName) params.set('typeName', typeName);
    if (selectedLocation) {
      params.set(selectedLocation.field, selectedLocation.value);
    } else if (location.trim()) {
      params.set('location', location.trim());
    }
    const query = params.toString();
    navigate(query ? `/properties?${query}` : '/properties');
  };

  const clearSearch = () => {
    setPurpose('');
    setCategoryName('');
    setTypeName('');
    setLocation('');
    setSelectedLocation(null);
  };

  return (
    <div className="search-bar-wrapper">
      <div className="search-tabs">
        <button
          type="button"
          className={`search-tab ${purpose === 'SALE' ? 'active' : ''}`}
          onClick={() => setPurpose('SALE')}
        >
          Buy
        </button>
        <button
          type="button"
          className={`search-tab ${purpose === 'RENT' ? 'active' : ''}`}
          onClick={() => setPurpose('RENT')}
        >
          Rent
        </button>
        <button
          type="button"
          className={`search-tab ${purpose === '' ? 'active' : ''}`}
          onClick={() => setPurpose('')}
        >
          All
        </button>
      </div>

      <form className="search-form" onSubmit={handleSearch}>
        <LocationAutocomplete
          value={location}
          onChange={(value) => {
            setLocation(value);
            setSelectedLocation(null);
          }}
          onSelect={(suggestion) => {
            setLocation(suggestion.value);
            setSelectedLocation(suggestion);
          }}
        />

        <select
          value={categoryName}
          onChange={(e) => {
            setCategoryName(e.target.value);
            setTypeName('');
          }}
          className="search-select"
          aria-label="Property category"
        >
          <option value="">All Categories</option>
          {categories.map((category) => {
            const name = typeof category === 'string' ? category : category.name;
            return <option key={name} value={name}>{name}</option>;
          })}
        </select>

        <select
          value={typeName}
          onChange={(e) => setTypeName(e.target.value)}
          className="search-select"
          aria-label="Property type"
        >
          <option value="">All Types</option>
          {Array.from(new Set(visibleTypes)).filter(Boolean).map((type) => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>

        <button type="submit" className="search-btn">
          Search
        </button>
        <button type="button" className="search-clear-btn" onClick={clearSearch}>
          Clear filters
        </button>
      </form>
      {categoryError && (
        <p className="search-category-error" role="status">
          {categoryError} Showing the available category options instead.
        </p>
      )}
    </div>
  );
};

export default SearchBar;
