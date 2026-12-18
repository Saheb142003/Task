import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ImagePlus, Trash2 } from 'lucide-react';
import { productService } from '../services/productService';
import { categoryService } from '../services/categoryService';
import { getApiErrorMessage } from '../services/apiClient';
import { useToast } from '../context/ToastContext';
import { validateProductForm } from '../utils/validators';
import { PRODUCT_STATUS } from '../utils/constants';
import Loader from '../components/Loader';

const EMPTY_FORM = {
  name: '',
  sku: '',
  categoryId: '',
  description: '',
  price: '',
  quantity: '0',
  imageUrl: '',
  status: PRODUCT_STATUS.ACTIVE,
};

const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024;

export default function ProductFormPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [formValues, setFormValues] = useState(EMPTY_FORM);
  const [categories, setCategories] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [isLoading, setIsLoading] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadFormData() {
      try {
        const categoryList = await categoryService.getAll();
        if (!isMounted) return;
        setCategories(categoryList);

        if (isEditMode) {
          const existing = await productService.getById(id);
          if (!isMounted) return;
          setFormValues({
            name: existing.name || '',
            sku: existing.sku || '',
            categoryId: existing.categoryId || '',
            description: existing.description || '',
            price: String(existing.price ?? ''),
            quantity: String(existing.quantity ?? '0'),
            imageUrl: existing.imageUrl || '',
            status: existing.status || PRODUCT_STATUS.ACTIVE,
          });
        } else if (categoryList.length > 0) {
          setFormValues((prev) => ({
            ...prev,
            categoryId: prev.categoryId || categoryList[0].id,
          }));
        }
      } catch (error) {
        if (isMounted) {
          showToast(getApiErrorMessage(error), 'error');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadFormData();
    return () => {
      isMounted = false;
    };
  }, [id, isEditMode, showToast]);

  function handleChange(field, value) {
    setFormValues((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
  }

  // Stage uploaded photo in frontend state first; it is only persisted to DB on form submit
  function handlePhotoUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'error');
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      showToast('Image size must be 2 MB or smaller.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormValues((prev) => ({ ...prev, imageUrl: reader.result }));
        setUploadedFileName(file.name);
        showToast('Photo staged in frontend. Click save to store in database.');
      }
    };
    reader.readAsDataURL(file);
  }

  function handleClearPhoto() {
    setFormValues((prev) => ({ ...prev, imageUrl: '' }));
    setUploadedFileName('');
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const errors = validateProductForm(formValues);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    try {
      setIsSubmitting(true);
      if (isEditMode) {
        await productService.update(id, formValues);
        showToast('Product updated successfully.');
      } else {
        await productService.create(formValues);
        showToast('Product created successfully.');
      }
      navigate('/products');
    } catch (error) {
      showToast(getApiErrorMessage(error), 'error');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) return <Loader message="Loading product form..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {isEditMode ? 'Edit Product' : 'Add New Product'}
          </h1>
          <p className="page-subtitle">
            {isEditMode
              ? 'Update product specifications and pricing'
              : 'Create a new product in your catalog'}
          </p>
        </div>

        <Link to="/products" className="btn btn-secondary">
          <ArrowLeft size={16} />
          Back to Products
        </Link>
      </div>

      <form className="card" onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label" htmlFor="name">
              Product Name *
            </label>
            <input
              id="name"
              type="text"
              className="form-control"
              value={formValues.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="e.g. UltraSharp 27 Monitor"
            />
            {fieldErrors.name && <span className="form-error">{fieldErrors.name}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="sku">
              SKU Code *
            </label>
            <input
              id="sku"
              type="text"
              className="form-control"
              value={formValues.sku}
              onChange={(e) => handleChange('sku', e.target.value)}
              placeholder="e.g. ELEC-1005"
            />
            {fieldErrors.sku && <span className="form-error">{fieldErrors.sku}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="categoryId">
              Category
            </label>
            <select
              id="categoryId"
              className="form-control"
              value={formValues.categoryId}
              onChange={(e) => handleChange('categoryId', e.target.value)}
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="status">
              Product Status
            </label>
            <select
              id="status"
              className="form-control"
              value={formValues.status}
              onChange={(e) => handleChange('status', e.target.value)}
            >
              <option value={PRODUCT_STATUS.ACTIVE}>ACTIVE</option>
              <option value={PRODUCT_STATUS.INACTIVE}>INACTIVE</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="price">
              Price (USD) *
            </label>
            <input
              id="price"
              type="number"
              step="0.01"
              className="form-control"
              value={formValues.price}
              onChange={(e) => handleChange('price', e.target.value)}
              placeholder="0.00"
            />
            {fieldErrors.price && <span className="form-error">{fieldErrors.price}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="quantity">
              Available Quantity *
            </label>
            <input
              id="quantity"
              type="number"
              className="form-control"
              value={formValues.quantity}
              onChange={(e) => handleChange('quantity', e.target.value)}
              placeholder="0"
            />
            {fieldErrors.quantity && (
              <span className="form-error">{fieldErrors.quantity}</span>
            )}
          </div>

          {/* Frontend Photo Upload + Optional URL */}
          <div className="form-group full">
            <label className="form-label">Product Photo</label>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                flexWrap: 'wrap',
                padding: 14,
                borderRadius: 10,
                border: '1px dashed var(--border)',
                background: 'var(--surface-alt)',
              }}
            >
              {formValues.imageUrl ? (
                <img
                  src={formValues.imageUrl}
                  alt="Product preview"
                  style={{
                    width: 84,
                    height: 84,
                    borderRadius: 10,
                    objectFit: 'cover',
                    border: '1px solid var(--border)',
                  }}
                />
              ) : (
                <div
                  style={{
                    width: 84,
                    height: 84,
                    borderRadius: 10,
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--muted)',
                  }}
                >
                  <ImagePlus size={26} />
                </div>
              )}

              <div style={{ flex: 1, minWidth: 220, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                    <ImagePlus size={15} />
                    Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      style={{ display: 'none' }}
                    />
                  </label>

                  {formValues.imageUrl && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={handleClearPhoto}
                    >
                      <Trash2 size={14} />
                      Remove
                    </button>
                  )}

                  {uploadedFileName && (
                    <span className="badge badge-success">
                      Staged: {uploadedFileName}
                    </span>
                  )}
                </div>

                <input
                  id="imageUrl"
                  type="url"
                  className="form-control"
                  value={formValues.imageUrl.startsWith('data:') ? '' : formValues.imageUrl}
                  onChange={(e) => {
                    setUploadedFileName('');
                    handleChange('imageUrl', e.target.value);
                  }}
                  placeholder="Or paste an image URL (https://...)"
                />
              </div>
            </div>
          </div>

          <div className="form-group full">
            <label className="form-label" htmlFor="description">
              Description
            </label>
            <textarea
              id="description"
              rows={3}
              className="form-control"
              value={formValues.description}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Write a brief product description..."
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
          <Link to="/products" className="btn btn-secondary">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting
              ? 'Saving...'
              : isEditMode
              ? 'Save Changes'
              : 'Create Product'}
          </button>
        </div>
      </form>
    </div>
  );
}
