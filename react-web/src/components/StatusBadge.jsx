import { LOW_STOCK_THRESHOLD } from '../utils/constants';

export function StatusBadge({ status }) {
  const isActive = status === 'ACTIVE';
  return (
    <span className={`badge ${isActive ? 'badge-success' : 'badge-neutral'}`}>
      {status || 'ACTIVE'}
    </span>
  );
}

export function StockBadge({ quantity }) {
  const qty = Number(quantity || 0);

  if (qty <= 0) {
    return <span className="badge badge-danger">Out of Stock (0)</span>;
  }

  if (qty <= LOW_STOCK_THRESHOLD) {
    return <span className="badge badge-warning">Low Stock ({qty})</span>;
  }

  return <span className="badge badge-success">In Stock ({qty})</span>;
}
