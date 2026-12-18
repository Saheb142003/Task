import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { productService } from '../services/productService';
import { getApiErrorMessage } from '../services/apiClient';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import { StatusBadge, StockBadge } from '../components/StatusBadge';
import Loader from '../components/Loader';
import ConfirmDialog from '../components/ConfirmDialog';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadProduct() {
      try {
        setIsLoading(true);
        const data = await productService.getById(id);
        if (isMounted) {
          setProduct(data);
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

    loadProduct();
    return () => {
      isMounted = false;
    };
  }, [id]);

  async function handleDelete() {
    try {
      setIsDeleting(true);
      await productService.remove(id);
      showToast('Product deleted.');
      navigate('/products', { replace: true });
    } catch (error) {
      showToast(getApiErrorMessage(error), 'error');
    } finally {
      setIsDeleting(false);
    }
  }

  if (isLoading) return <Loader message="Loading product details..." />;

  if (errorMessage || !product) {
    return (
      <div className="card">
        <p className="form-error" style={{ marginBottom: 14 }}>
          {errorMessage || 'Product not found.'}
        </p>
        <Link to="/products" className="btn btn-secondary">
          Back to Products
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <Link to="/products" className="btn btn-secondary">
          <ArrowLeft size={16} />
          Back to Products
        </Link>

        <div style={{ display: 'flex', gap: 10 }}>
          <Link to={`/products/${product.id}/edit`} className="btn btn-primary">
            <Pencil size={16} />
            Edit Product
          </Link>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => setShowDeleteConfirm(true)}
          >
            <Trash2 size={16} />
            Delete
          </button>
        </div>
      </div>

      <div
        className="card"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 24,
          alignItems: 'start',
        }}
      >
        <img
          src={product.imageUrl}
          alt={product.name}
          style={{
            width: '100%',
            maxHeight: 340,
            objectFit: 'cover',
            borderRadius: 10,
            border: '1px solid var(--border)',
          }}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <StatusBadge status={product.status} />
            <StockBadge quantity={product.quantity} />
          </div>

          <h1 style={{ fontSize: 26, fontWeight: 700 }}>{product.name}</h1>

          <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--primary)' }}>
            {formatCurrency(product.price)}
          </div>

          <p style={{ color: 'var(--muted)', fontSize: 15 }}>
            {product.description || 'No description provided.'}
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 12,
              paddingTop: 12,
              borderTop: '1px solid var(--border)',
              fontSize: 14,
            }}
          >
            <div>
              <div style={{ color: 'var(--muted)', fontSize: 12 }}>Product ID</div>
              <div style={{ fontWeight: 600 }}>{product.id}</div>
            </div>
            <div>
              <div style={{ color: 'var(--muted)', fontSize: 12 }}>SKU Code</div>
              <div style={{ fontWeight: 600 }}>{product.sku}</div>
            </div>
            <div>
              <div style={{ color: 'var(--muted)', fontSize: 12 }}>Category</div>
              <div style={{ fontWeight: 600 }}>{product.categoryName}</div>
            </div>
            <div>
              <div style={{ color: 'var(--muted)', fontSize: 12 }}>Available Quantity</div>
              <div style={{ fontWeight: 600 }}>{product.quantity} units</div>
            </div>
            <div>
              <div style={{ color: 'var(--muted)', fontSize: 12 }}>Last Updated</div>
              <div style={{ fontWeight: 600 }}>{formatDateTime(product.updatedAt)}</div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        title="Delete Product"
        message={`Are you sure you want to delete "${product.name}"?`}
        isBusy={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </div>
  );
}
