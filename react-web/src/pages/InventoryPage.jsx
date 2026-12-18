import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  History,
  Minus,
  Plus,
  Warehouse,
} from 'lucide-react';
import { inventoryService } from '../services/inventoryService';
import { getApiErrorMessage } from '../services/apiClient';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import { DEFAULT_PAGE_LIMIT, SEARCH_DEBOUNCE_MS } from '../utils/constants';
import StatCard from '../components/StatCard';
import { StockBadge } from '../components/StatusBadge';
import SearchFilterBar from '../components/SearchFilterBar';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';

export default function InventoryPage() {
  const [inventoryData, setInventoryData] = useState(null);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [productQuery, setProductQuery] = useState('');
  const [adjustMode, setAdjustMode] = useState('ADD');
  const [adjustmentQty, setAdjustmentQty] = useState('1');
  const [reason, setReason] = useState('');
  const [movementSearch, setMovementSearch] = useState('');
  const [movementPage, setMovementPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdjusting, setIsAdjusting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const debouncedProductQuery = useDebounce(productQuery, SEARCH_DEBOUNCE_MS);
  const debouncedMovementSearch = useDebounce(movementSearch, SEARCH_DEBOUNCE_MS);
  const { showToast } = useToast();

  const fetchInventory = useCallback(async () => {
    try {
      setIsLoading(true);
      setErrorMessage('');
      const data = await inventoryService.getInventory();
      setInventoryData(data);

      if (data.products?.length > 0) {
        setSelectedProductId((prev) => prev || data.products[0].id);
      }
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  useEffect(() => {
    setMovementPage(1);
  }, [debouncedMovementSearch]);

  const selectedProduct = useMemo(() => {
    return (inventoryData?.products || []).find(
      (item) => item.id === selectedProductId
    );
  }, [inventoryData, selectedProductId]);

  const matchingProducts = useMemo(() => {
    const list = inventoryData?.products || [];
    const term = debouncedProductQuery.trim().toLowerCase();
    if (!term) return [];

    return list
      .filter(
        (item) =>
          item.name.toLowerCase().includes(term) ||
          item.sku.toLowerCase().includes(term)
      )
      .slice(0, 8);
  }, [inventoryData, debouncedProductQuery]);

  const filteredMovements = useMemo(() => {
    const list = inventoryData?.movements || [];
    const term = debouncedMovementSearch.trim().toLowerCase();
    if (!term) return list;

    return list.filter(
      (mov) =>
        mov.productName.toLowerCase().includes(term) ||
        mov.sku.toLowerCase().includes(term) ||
        (mov.reason || '').toLowerCase().includes(term)
    );
  }, [inventoryData, debouncedMovementSearch]);

  const paginatedMovements = filteredMovements.slice(
    (movementPage - 1) * DEFAULT_PAGE_LIMIT,
    movementPage * DEFAULT_PAGE_LIMIT
  );

  const parsedQty = Number(adjustmentQty || 0);
  const projectedStock = selectedProduct
    ? adjustMode === 'ADD'
      ? Number(selectedProduct.quantity) + (Number.isNaN(parsedQty) ? 0 : parsedQty)
      : Number(selectedProduct.quantity) - (Number.isNaN(parsedQty) ? 0 : parsedQty)
    : 0;

  async function handleSubmitAdjustment(event) {
    event.preventDefault();

    if (!selectedProductId) {
      showToast('Please select a product first.', 'error');
      return;
    }

    if (Number.isNaN(parsedQty) || parsedQty <= 0) {
      showToast('Quantity must be greater than zero.', 'error');
      return;
    }

    try {
      setIsAdjusting(true);
      await inventoryService.adjustStock({
        productId: selectedProductId,
        type: adjustMode,
        quantity: parsedQty,
        reason,
      });

      showToast(
        adjustMode === 'ADD'
          ? `Added ${parsedQty} units to ${selectedProduct?.name}.`
          : `Reduced ${parsedQty} units from ${selectedProduct?.name}.`
      );
      setReason('');
      setAdjustmentQty('1');
      await fetchInventory();
    } catch (error) {
      showToast(getApiErrorMessage(error), 'error');
    } finally {
      setIsAdjusting(false);
    }
  }

  if (isLoading && !inventoryData) {
    return <Loader message="Loading inventory..." />;
  }

  if (errorMessage) {
    return (
      <div className="card">
        <p className="form-error">{errorMessage}</p>
      </div>
    );
  }

  const summary = inventoryData?.summary || {};
  const products = inventoryData?.products || [];
  const lowStockProducts = inventoryData?.lowStockProducts || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Inventory Management</h1>
          <p className="page-subtitle">
            Monitor stock health, adjust quantities, and audit every movement
          </p>
        </div>
      </div>

      {/* Top Inventory Metrics */}
      <div className="stats-grid">
        <StatCard
          title="Total Stock Units"
          value={summary.totalInventoryItems ?? 0}
          icon={Boxes}
          iconBg="#eff6ff"
          iconColor="#2563eb"
        />
        <StatCard
          title="Inventory Value"
          value={formatCurrency(summary.totalInventoryValue)}
          icon={Warehouse}
          iconBg="#f0fdf4"
          iconColor="#16a34a"
        />
        <StatCard
          title="Low Stock Alerts"
          value={lowStockProducts.length}
          icon={AlertTriangle}
          iconBg="#fef3c7"
          iconColor="#d97706"
          subtitle="5 units or fewer"
        />
        <StatCard
          title="Recorded Movements"
          value={(inventoryData?.movements || []).length}
          icon={History}
          iconBg="#f5f3ff"
          iconColor="#7c3aed"
        />
      </div>

      {/* Adjustment & Low Stock Panels */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: 20,
          marginBottom: 24,
        }}
      >
        {/* Stock Adjustment Panel */}
        <section className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 17, fontWeight: 700 }}>Stock Adjustment</h2>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className={`btn btn-sm ${adjustMode === 'ADD' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setAdjustMode('ADD')}
              >
                <Plus size={14} /> Add
              </button>
              <button
                type="button"
                className={`btn btn-sm ${adjustMode === 'REDUCE' ? 'btn-danger' : 'btn-secondary'}`}
                onClick={() => setAdjustMode('REDUCE')}
              >
                <Minus size={14} /> Reduce
              </button>
            </div>
          </div>

          {products.length === 0 ? (
            <EmptyState
              title="No products available"
              description="Add products before adjusting stock."
            />
          ) : (
            <form onSubmit={handleSubmitAdjustment}>
              <div className="form-group">
                <label className="form-label" htmlFor="invProductSearch">
                  Find Product by Name or SKU
                </label>
                <input
                  id="invProductSearch"
                  type="text"
                  className="form-control"
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  placeholder="Type product name or SKU (800ms debounce)..."
                />

                {debouncedProductQuery.trim() !== '' && (
                  <div
                    style={{
                      marginTop: 8,
                      maxHeight: 170,
                      overflowY: 'auto',
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                      background: 'var(--surface)',
                    }}
                  >
                    {matchingProducts.length === 0 ? (
                      <div style={{ padding: 10, fontSize: 13, color: 'var(--muted)' }}>
                        No matching products found.
                      </div>
                    ) : (
                      matchingProducts.map((product) => {
                        const isSelected = product.id === selectedProductId;
                        return (
                          <button
                            key={product.id}
                            type="button"
                            onClick={() => {
                              setSelectedProductId(product.id);
                              setProductQuery('');
                            }}
                            style={{
                              width: '100%',
                              textAlign: 'left',
                              padding: '8px 12px',
                              border: 'none',
                              borderBottom: '1px solid var(--border)',
                              background: isSelected ? 'var(--primary-soft)' : 'transparent',
                              color: 'var(--text)',
                              cursor: 'pointer',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 8,
                              fontSize: 13,
                            }}
                          >
                            <span style={{ fontWeight: isSelected ? 700 : 500 }}>
                              {product.name}{' '}
                              <span style={{ color: 'var(--muted)' }}>({product.sku})</span>
                            </span>
                            <span style={{ color: 'var(--muted)', fontSize: 12 }}>
                              {product.quantity} in stock
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              {selectedProduct && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: 12,
                    borderRadius: 10,
                    background: 'var(--surface-alt)',
                    border: '1px solid var(--border)',
                    marginBottom: 16,
                  }}
                >
                  <img
                    src={selectedProduct.imageUrl}
                    alt={selectedProduct.name}
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: 8,
                      objectFit: 'cover',
                      background: '#e2e8f0',
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>
                      {selectedProduct.name}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                      SKU: {selectedProduct.sku} · {selectedProduct.categoryName}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <StockBadge quantity={selectedProduct.quantity} />
                    <div
                      style={{
                        fontSize: 12,
                        marginTop: 4,
                        color: projectedStock < 0 ? 'var(--danger)' : 'var(--muted)',
                        fontWeight: 600,
                      }}
                    >
                      After: {projectedStock} units
                    </div>
                  </div>
                </div>
              )}

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="adjustQty">
                    Quantity
                  </label>
                  <input
                    id="adjustQty"
                    type="number"
                    min="1"
                    className="form-control"
                    value={adjustmentQty}
                    onChange={(e) => setAdjustmentQty(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="adjustReason">
                    Reason (optional)
                  </label>
                  <input
                    id="adjustReason"
                    type="text"
                    className="form-control"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g. Vendor restock"
                  />
                </div>
              </div>

              <button
                type="submit"
                className={`btn ${adjustMode === 'ADD' ? 'btn-primary' : 'btn-danger'}`}
                style={{ width: '100%' }}
                disabled={isAdjusting}
              >
                {adjustMode === 'ADD' ? <Plus size={16} /> : <Minus size={16} />}
                {isAdjusting
                  ? 'Updating Stock...'
                  : adjustMode === 'ADD'
                  ? `Confirm Add (${parsedQty || 0} units)`
                  : `Confirm Reduce (${parsedQty || 0} units)`}
              </button>
            </form>
          )}
        </section>

        {/* Low Stock Products */}
        <section className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ fontSize: 17, fontWeight: 700 }}>
              Low Stock Alerts ({lowStockProducts.length})
            </h2>
            <span className="badge badge-warning">Threshold ≤ 5</span>
          </div>

          {lowStockProducts.length === 0 ? (
            <EmptyState
              title="No low-stock alerts"
              description="All products currently have healthy stock levels."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {lowStockProducts.map((item) => {
                const isSelected = item.id === selectedProductId;
                return (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: isSelected ? 'var(--primary-soft)' : 'var(--surface-alt)',
                      border: `1px solid ${isSelected ? 'var(--primary)' : 'var(--border)'}`,
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{item.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                        {item.sku} · {item.categoryName}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <StockBadge quantity={item.quantity} />
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setSelectedProductId(item.id);
                          setAdjustMode('ADD');
                        }}
                      >
                        Restock
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Stock Movement History */}
      <section className="card">
        <div className="page-header" style={{ marginBottom: 14 }}>
          <div>
            <h2 style={{ fontSize: 17, fontWeight: 700 }}>Stock Movement History</h2>
            <p style={{ fontSize: 13, color: 'var(--muted)' }}>
              Complete audit log of stock additions and reductions
            </p>
          </div>
        </div>

        <SearchFilterBar
          searchValue={movementSearch}
          onSearchChange={setMovementSearch}
          searchPlaceholder="Search movements by product, SKU, or reason (800ms debounce)..."
        />

        {paginatedMovements.length === 0 ? (
          <EmptyState
            title="No stock movements found"
            description="Stock additions and reductions will appear here."
          />
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Type</th>
                  <th>Change</th>
                  <th>Before → After</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {paginatedMovements.map((mov) => (
                  <tr key={mov.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(mov.timestamp)}</td>
                    <td style={{ fontWeight: 600 }}>{mov.productName}</td>
                    <td>{mov.sku}</td>
                    <td>
                      <span
                        className={`badge ${
                          mov.type === 'ADD' ? 'badge-success' : 'badge-warning'
                        }`}
                        style={{ gap: 4 }}
                      >
                        {mov.type === 'ADD' ? (
                          <ArrowUpRight size={13} />
                        ) : (
                          <ArrowDownRight size={13} />
                        )}
                        {mov.type}
                      </span>
                    </td>
                    <td style={{ fontWeight: 700 }}>
                      {mov.type === 'ADD' ? `+${mov.quantity}` : `-${mov.quantity}`}
                    </td>
                    <td>
                      {mov.previousStock} → {mov.newStock}
                    </td>
                    <td>{mov.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <Pagination
              currentPage={movementPage}
              totalItems={filteredMovements.length}
              pageSize={DEFAULT_PAGE_LIMIT}
              onPageChange={setMovementPage}
              itemLabel="movements"
            />
          </div>
        )}
      </section>
    </div>
  );
}
