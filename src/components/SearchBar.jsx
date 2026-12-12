import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cities } from '../data/properties';
import { useProperty } from '../context/PropertyContext';
import './SearchBar.css';

const SearchBar = () => {
  const navigate = useNavigate();
  const { allPropertyTypes } = useProperty();
  const [purpose, setPurpose] = useState('SALE');
  const [city, setCity] = useState('');
  const [typeName, setTypeName] = useState('');
  const [location, setLocation] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (purpose) params.set('purpose', purpose);
    if (city) params.set('city', city);
    if (typeName) params.set('typeName', typeName);
    if (location.trim()) params.set('location', location.trim());
    navigate(`/properties?${params.toString()}`);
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
          className={`search-tab ${purpose === 'LEASE' ? 'active' : ''}`}
          onClick={() => setPurpose('LEASE')}
        >
          Lease
        </button>
      </div>

      <form className="search-form" onSubmit={handleSearch}>
        <select value={city} onChange={(e) => setCity(e.target.value)} className="search-select">
          <option value="">All Cities</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select value={typeName} onChange={(e) => setTypeName(e.target.value)} className="search-select">
          <option value="">Property Type</option>
          {allPropertyTypes.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Search by city, locality, pincode, or address..."
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="search-input"
        />

        <button type="submit" className="search-btn">
          🔍 Search
        </button>
      </form>
    </div>
  );
};

export default SearchBar;
