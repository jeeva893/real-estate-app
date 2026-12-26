import { Link } from 'react-router-dom';
import './PropertyCard.css';

const FALLBACK_IMAGE = '/Gemini_Generated_Image_asalowner.png';

const PropertyCard = ({ property }) => {
  const formatPrice = (price, purposeCode, rentPeriod) => {
    const num = Number(price || 0);
    if (purposeCode === 'RENT' || purposeCode === 'LEASE') {
      const periodSuffix =
        rentPeriod === 'YEARLY'
          ? '/year'
          : rentPeriod === 'WEEKLY'
            ? '/week'
            : rentPeriod === 'DAILY'
              ? '/day'
              : '/month';
      return `₹${num.toLocaleString('en-IN')}${periodSuffix}`;
    }
    if (num >= 10000000) {
      return `₹${(num / 10000000).toFixed(2)} Cr`;
    }
    if (num >= 100000) {
      return `₹${(num / 100000).toFixed(2)} Lac`;
    }
    return `₹${num.toLocaleString('en-IN')}`;
  };

  const purposeCode = property.purposeCode || (property.purpose === 'rent' ? 'RENT' : 'SALE');
  const purposeLabel =
    purposeCode === 'RENT' ? 'FOR RENT' : purposeCode === 'LEASE' ? 'FOR LEASE' : 'FOR SALE';

  return (
    <div className="property-card">
      <div className="card-image">
        <img
          src={property.images?.[0] || FALLBACK_IMAGE}
          alt={property.title || 'Property'}
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = FALLBACK_IMAGE;
          }}
        />
        <div className="card-badges">
          <span className={`badge badge-${property.purpose === 'rent' || purposeCode === 'RENT' || purposeCode === 'LEASE' ? 'rent' : 'sell'}`}>
            {purposeLabel}
          </span>
          {property.verified && <span className="badge badge-verified">✓ Verified</span>}
        </div>
      </div>

      <Link to={`/property/${property.id}`} className="card-content">
        <div className="card-price">
          {formatPrice(property.price, purposeCode, property.rentPeriod)}
        </div>
        <h3 className="card-title">{property.title || 'Property listing'}</h3>
        <p className="card-location">📍 {property.location}</p>

        <div className="card-features">
          {(property.bhk > 0 || property.bedrooms > 0) && (
            <span className="feature">
              🛏️ {property.bhk > 0 ? `${property.bhk} BHK` : `${property.bedrooms} Bedrooms`}
            </span>
          )}
          {property.area > 0 && (
            <span className="feature">
              📐 {property.area} {property.areaUnitLabel || 'sq.ft'}
            </span>
          )}
          {property.bathrooms > 0 && (
            <span className="feature">🚿 {property.bathrooms} Bath</span>
          )}
          {property.parking > 0 && (
            <span className="feature">🚗 Parking</span>
          )}
          {property.furnishing && property.furnishing !== 'N/A' && (
            <span className="feature">🪑 {property.furnishing}</span>
          )}
          {property.type && property.type !== 'Property' && (
            <span className="feature">{property.type}</span>
          )}
        </div>

        {property.amenities?.length > 0 && (
          <div className="card-amenities">
            {property.amenities.slice(0, 3).map((amenity, index) => (
              <span key={`${amenity}-${index}`}>{amenity}</span>
            ))}
            {property.amenities.length > 3 && (
              <span>+{property.amenities.length - 3} more</span>
            )}
          </div>
        )}

        <div className="card-footer">
          <div className="posted-by">
            <span className={`poster-type ${property.postedByType || 'owner'}`}>
              {property.postedByType === 'broker' ? '🏢 Broker' : '👤 Owner'}
            </span>
            {property.postedBy && property.postedBy !== 'Owner' && (
              <span className="poster-name">{property.postedBy}</span>
            )}
          </div>
          {property.postedDate && <span className="posted-date">{property.postedDate}</span>}
        </div>
      </Link>
    </div>
  );
};

export default PropertyCard;
