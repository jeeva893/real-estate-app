import './BrandName.css';

const BrandName = ({ className = '' }) => (
  <span className={`brand-name ${className}`} aria-label="Asal Owner">
    <span className="brand-asal">Asal</span>
    <span className="brand-owner">Owner</span>
  </span>
);

export default BrandName;
