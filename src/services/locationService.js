import { searchPublishedProperties } from './propertyService';

const LOCATION_FIELDS = ['city', 'district', 'locality'];

export const searchPropertyLocations = async (query, { signal } = {}) => {
  const normalizedQuery = query.trim();
  if (normalizedQuery.length < 2) return [];

  const { properties } = await searchPublishedProperties(
    { location: normalizedQuery, page: 1, limit: 100 },
    { signal }
  );
  const normalizedNeedle = normalizedQuery.toLocaleLowerCase();
  const suggestions = new Map();

  properties.forEach((property) => {
    LOCATION_FIELDS.forEach((field) => {
      const value = property.locationObj?.[field];
      if (typeof value !== 'string' || !value.trim()) return;
      const normalizedValue = value.trim();
      if (!normalizedValue.toLocaleLowerCase().includes(normalizedNeedle)) return;

      const key = `${field}:${normalizedValue.toLocaleLowerCase()}`;
      if (!suggestions.has(key)) {
        suggestions.set(key, {
          field,
          value: normalizedValue,
          label: `${normalizedValue} (${field})`
        });
      }
    });
  });

  return Array.from(suggestions.values()).slice(0, 8);
};
