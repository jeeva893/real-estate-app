import { Link } from 'react-router-dom';
import { useProperty } from '../context/PropertyContext';
import './PropertyCard.css';

const PropertyCard = ({ property }) => {
  const { favorites, toggleFavorite } = useProperty();
  const isFav = favorites.includes(property.id);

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
        <img src={property.images?.[0]} alt={property.title} />
        <div className="card-badges">
          <span className={`badge badge-${property.purpose === 'rent' || purposeCode === 'RENT' || purposeCode === 'LEASE' ? 'rent' : 'sell'}`}>
            {purposeLabel}
          </span>
          {property.verified && <span className="badge badge-verified">✓ Verified</span>}
        </div>
        <button
          className={`btn-fav ${isFav ? 'active' : ''}`}
          onClick={(e) => {
            e.preventDefault();
            toggleFavorite(property);
          }}
          title={isFav ? 'Remove from favorites' : 'Save to favorites'}
        >
          {isFav ? '❤️' : '🤍'}
        </button>
      </div>

      <Link to={`/property/${property.id}`} className="card-content">
        <div className="card-price">
          {formatPrice(property.price, purposeCode, property.rentPeriod)}
        </div>
        <h3 className="card-title">{property.title}</h3>
        <p className="card-location">📍 {property.location}</p>

        <div className="card-features">
          {property.bedrooms > 0 && (
            <span className="feature">🛏️ {property.bedrooms} BHK</span>
          )}
          {property.area > 0 && (
            <span className="feature">
              📐 {property.area} {property.areaUnitLabel || 'sq.ft'}
            </span>
          )}
          {property.bathrooms > 0 && (
            <span className="feature">🚿 {property.bathrooms} Bath</span>
          )}
          {property.furnishing && property.furnishing !== 'N/A' && (
            <span className="feature">🪑 {property.furnishing}</span>
          )}
        </div>

        <div className="card-footer">
          <div className="posted-by">
            <span className={`poster-type ${property.postedByType || 'owner'}`}>
              {property.postedByType === 'broker' ? '🏢 Broker' : '👤 Owner'}
            </span>
            <span className="poster-name">{property.postedBy}</span>
          </div>
          <span className="posted-date">{property.postedDate}</span>
        </div>
      </Link>
    </div>
  );
};

export default PropertyCard;
