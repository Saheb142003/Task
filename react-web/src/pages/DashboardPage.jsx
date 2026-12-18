import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  FolderKanban,
  Package,
} from 'lucide-react';
import { inventoryService } from '../services/inventoryService';
import { getApiErrorMessage } from '../services/apiClient';
import { formatCurrency } from '../utils/formatters';
import StatCard from '../components/StatCard';
import { StatusBadge, StockBadge } from '../components/StatusBadge';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';

export default function DashboardPage() {
  const [inventoryData, setInventoryData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadDashboard() {
      try {
        setIsLoading(true);
        const data = await inventoryService.getInventory();
        if (isMounted) {
          setInventoryData(data);
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(getApiErrorMessage(error));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadDashboard();
    return () => {
      isMounted = false;
    };
  }, []);

  if (isLoading) return <Loader message="Loading dashboard..." />;

  if (errorMessage) {
    return (
      <div className="card">
        <p className="form-error">{errorMessage}</p>
      </div>
    );
  }

  const summary = inventoryData?.summary || {};
  const recentProducts = (inventoryData?.products || []).slice(0, 5);
  const lowStockProducts = inventoryData?.lowStockProducts || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">
            Overview of products, categories, and current inventory health
          </p>
        </div>

        <Link to="/products/new" className="btn btn-primary">
          Add Product
        </Link>
      </div>

      <div className="stats-grid">
        <StatCard
          title="Total Products"
          value={summary.totalProducts ?? 0}
          icon={Package}
          iconBg="#eff6ff"
          iconColor="#2563eb"
        />
        <StatCard
          title="Total Categories"
          value={summary.totalCategories ?? 0}
          icon={FolderKanban}
          iconBg="#f0fdf4"
          iconColor="#16a34a"
        />
        <StatCard
          title="Total Inventory Items"
          value={summary.totalInventoryItems ?? 0}
          icon={Boxes}
          iconBg="#f5f3ff"
          iconColor="#7c3aed"
          subtitle={`Value: ${formatCurrency(summary.totalInventoryValue)}`}
        />
        <StatCard
          title="Low Stock Products"
          value={summary.lowStockCount ?? 0}
          icon={AlertTriangle}
          iconBg="#fef3c7"
          iconColor="#d97706"
          subtitle="Threshold: 5 units or fewer"
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
        {/* Recent Products */}
        <section className="card">
          <div className="page-header" style={{ marginBottom: 12 }}>
            <h2 style={{ fontSize: 17, fontWeight: 700 }}>Recent Products</h2>
            <Link
              to="/products"
              style={{ fontSize: 13, color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              View all <ArrowRight size={14} />
            </Link>
          </div>

          {recentProducts.length === 0 ? (
            <EmptyState title="No products yet" description="Add your first product to see it here." />
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentProducts.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <Link to={`/products/${product.id}`} style={{ fontWeight: 600 }}>
                          {product.name}
                        </Link>
                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                          {product.sku}
                        </div>
                      </td>
                      <td>{formatCurrency(product.price)}</td>
                      <td>
                        <StockBadge quantity={product.quantity} />
                      </td>
                      <td>
                        <StatusBadge status={product.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Inventory Summary / Low Stock Alert */}
        <section className="card">
          <div className="page-header" style={{ marginBottom: 12 }}>
            <h2 style={{ fontSize: 17, fontWeight: 700 }}>Inventory Summary</h2>
            <Link
              to="/inventory"
              style={{ fontSize: 13, color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              Manage stock <ArrowRight size={14} />
            </Link>
          </div>

          {lowStockProducts.length === 0 ? (
            <EmptyState
              title="All stock levels healthy"
              description="No products are currently at or below the low-stock threshold."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {lowStockProducts.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: 'var(--surface-alt)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{item.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                      {item.sku} · {item.categoryName}
                    </div>
                  </div>
                  <StockBadge quantity={item.quantity} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
