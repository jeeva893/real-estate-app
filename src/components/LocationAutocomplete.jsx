import { useEffect, useRef, useState } from 'react';
import { MapPin, LoaderCircle } from 'lucide-react';
import { searchPropertyLocations } from '../services/locationService';
import './LocationAutocomplete.css';

const LocationAutocomplete = ({ value, onChange, onSelect, placeholder }) => {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const selectionApplied = useRef(false);

  useEffect(() => {
    if (selectionApplied.current) {
      selectionApplied.current = false;
      return undefined;
    }

    const query = value.trim();
    if (query.length < 2) {
      setSuggestions([]);
      setLoading(false);
      setError('');
      return undefined;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const results = await searchPropertyLocations(query, { signal: controller.signal });
        if (!controller.signal.aborted) {
          setSuggestions(results);
          setOpen(true);
        }
      } catch (requestError) {
        if (requestError.name !== 'AbortError' && !controller.signal.aborted) {
          setSuggestions([]);
          setError('Location suggestions could not be loaded. You can still search this location.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 400);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [value]);

  const handleSelect = (suggestion) => {
    selectionApplied.current = true;
    onSelect(suggestion);
    setSuggestions([]);
    setOpen(false);
  };

  return (
    <div className="location-autocomplete">
      <MapPin className="location-autocomplete-icon" size={18} aria-hidden="true" />
      <input
        type="search"
        role="combobox"
        aria-label="Search city, district, or locality"
        aria-autocomplete="list"
        aria-expanded={open && suggestions.length > 0}
        aria-controls="location-suggestions"
        placeholder={placeholder || 'City, district, or locality'}
        value={value}
        onChange={(event) => {
          selectionApplied.current = false;
          onChange(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        autoComplete="off"
      />
      {loading && <LoaderCircle className="location-autocomplete-spinner" size={17} aria-label="Loading locations" />}
      {open && suggestions.length > 0 && (
        <ul id="location-suggestions" className="location-suggestions" role="listbox">
          {suggestions.map((suggestion) => (
            <li key={`${suggestion.field}:${suggestion.value}`} role="option" aria-selected="false">
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => handleSelect(suggestion)}
              >
                <MapPin size={15} aria-hidden="true" />
                <span>{suggestion.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && error && <div className="location-suggestions-message" role="status">{error}</div>}
    </div>
  );
};

export default LocationAutocomplete;
