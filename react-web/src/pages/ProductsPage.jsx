import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { productService } from '../services/productService';
import { categoryService } from '../services/categoryService';
import { getApiErrorMessage } from '../services/apiClient';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';
import { DEFAULT_PAGE_LIMIT, SEARCH_DEBOUNCE_MS } from '../utils/constants';
import SearchFilterBar from '../components/SearchFilterBar';
import { StatusBadge, StockBadge } from '../components/StatusBadge';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const debouncedSearch = useDebounce(searchTerm, SEARCH_DEBOUNCE_MS);
  const { showToast } = useToast();

  useEffect(() => {
    categoryService
      .getAll()
      .then(setCategories)
      .catch(() => {});
  }, []);

  const fetchProducts = useCallback(async () => {
    try {
      setIsLoading(true);
      setErrorMessage('');
      const data = await productService.getAll({
        search: debouncedSearch,
        category: selectedCategory,
      });
      setProducts(data);
      setCurrentPage(1);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, selectedCategory]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  async function handleConfirmDelete() {
    if (!deleteTarget) return;

    try {
      setIsDeleting(true);
      await productService.remove(deleteTarget.id);
      showToast(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      fetchProducts();
    } catch (error) {
      showToast(getApiErrorMessage(error), 'error');
    } finally {
      setIsDeleting(false);
    }
  }

  const paginatedProducts = products.slice(
    (currentPage - 1) * DEFAULT_PAGE_LIMIT,
    currentPage * DEFAULT_PAGE_LIMIT
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Products</h1>
          <p className="page-subtitle">Manage your product catalog and pricing</p>
        </div>

        <Link to="/products/new" className="btn btn-primary">
          <Plus size={16} />
          Add Product
        </Link>
      </div>

      <div className="card">
        <SearchFilterBar
          searchValue={searchTerm}
          onSearchChange={setSearchTerm}
          searchPlaceholder="Search by product name or SKU..."
          categories={categories}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
        />

        {isLoading && <Loader message="Fetching products..." />}

        {!isLoading && errorMessage && (
          <p className="form-error">{errorMessage}</p>
        )}

        {!isLoading && !errorMessage && products.length === 0 && (
          <EmptyState
            title="No products match your filters"
            description="Try clearing your search or create a new product."
            action={
              <Link to="/products/new" className="btn btn-primary">
                Add Product
              </Link>
            }
          />
        )}

        {!isLoading && !errorMessage && products.length > 0 && (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedProducts.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: 8,
                            objectFit: 'cover',
                            background: '#e2e8f0',
                          }}
                        />
                        <Link to={`/products/${product.id}`} style={{ fontWeight: 600 }}>
                          {product.name}
                        </Link>
                      </div>
                    </td>
                    <td>{product.sku}</td>
                    <td>{product.categoryName}</td>
                    <td>{formatCurrency(product.price)}</td>
                    <td>
                      <StockBadge quantity={product.quantity} />
                    </td>
                    <td>
                      <StatusBadge status={product.status} />
                    </td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                        <Link
                          to={`/products/${product.id}`}
                          className="btn btn-secondary btn-sm"
                          title="View details"
                        >
                          <Eye size={14} />
                        </Link>
                        <Link
                          to={`/products/${product.id}/edit`}
                          className="btn btn-secondary btn-sm"
                          title="Edit product"
                        >
                          <Pencil size={14} />
                        </Link>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          title="Delete product"
                          onClick={() => setDeleteTarget(product)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <Pagination
              currentPage={currentPage}
              totalItems={products.length}
              pageSize={DEFAULT_PAGE_LIMIT}
              onPageChange={setCurrentPage}
              itemLabel="products"
            />
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        isBusy={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
