import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { categoryService } from '../services/categoryService';
import { getApiErrorMessage } from '../services/apiClient';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../context/ToastContext';
import { validateCategoryForm } from '../utils/validators';
import {
  DEFAULT_PAGE_LIMIT,
  PRODUCT_STATUS,
  SEARCH_DEBOUNCE_MS,
} from '../utils/constants';
import SearchFilterBar from '../components/SearchFilterBar';
import { StatusBadge } from '../components/StatusBadge';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';

const EMPTY_CATEGORY = {
  name: '',
  description: '',
  status: PRODUCT_STATUS.ACTIVE,
};

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formValues, setFormValues] = useState(EMPTY_CATEGORY);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const debouncedSearch = useDebounce(searchTerm, SEARCH_DEBOUNCE_MS);
  const { showToast } = useToast();

  const fetchCategories = useCallback(async () => {
    try {
      setIsLoading(true);
      setErrorMessage('');
      const data = await categoryService.getAll({ search: debouncedSearch });
      setCategories(data);
      setCurrentPage(1);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  function openAddModal() {
    setEditingCategory(null);
    setFormValues(EMPTY_CATEGORY);
    setFieldErrors({});
    setModalOpen(true);
  }

  function openEditModal(category) {
    setEditingCategory(category);
    setFormValues({
      name: category.name || '',
      description: category.description || '',
      status: category.status || PRODUCT_STATUS.ACTIVE,
    });
    setFieldErrors({});
    setModalOpen(true);
  }

  async function handleSaveCategory(event) {
    event.preventDefault();

    const errors = validateCategoryForm(formValues);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    try {
      setIsSaving(true);
      if (editingCategory) {
        await categoryService.update(editingCategory.id, formValues);
        showToast('Category updated.');
      } else {
        await categoryService.create(formValues);
        showToast('Category created.');
      }
      setModalOpen(false);
      fetchCategories();
    } catch (error) {
      showToast(getApiErrorMessage(error), 'error');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;

    try {
      setIsDeleting(true);
      await categoryService.remove(deleteTarget.id);
      showToast(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      fetchCategories();
    } catch (error) {
      showToast(getApiErrorMessage(error), 'error');
    } finally {
      setIsDeleting(false);
    }
  }

  const paginatedCategories = categories.slice(
    (currentPage - 1) * DEFAULT_PAGE_LIMIT,
    currentPage * DEFAULT_PAGE_LIMIT
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Categories</h1>
          <p className="page-subtitle">Organize products into clear inventory groups</p>
        </div>

        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          <Plus size={16} />
          Add Category
        </button>
      </div>

      <div className="card">
        <SearchFilterBar
          searchValue={searchTerm}
          onSearchChange={setSearchTerm}
          searchPlaceholder="Search categories by name or description..."
        />

        {isLoading && <Loader message="Loading categories..." />}
        {!isLoading && errorMessage && <p className="form-error">{errorMessage}</p>}

        {!isLoading && !errorMessage && categories.length === 0 && (
          <EmptyState
            title="No categories found"
            description="Create a category to start grouping your products."
          />
        )}

        {!isLoading && !errorMessage && categories.length > 0 && (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Category Name</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedCategories.map((category) => (
                  <tr key={category.id}>
                    <td style={{ color: 'var(--muted)' }}>{category.id}</td>
                    <td style={{ fontWeight: 600 }}>{category.name}</td>
                    <td>{category.description || '—'}</td>
                    <td>
                      <StatusBadge status={category.status} />
                    </td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEditModal(category)}
                          title="Edit category"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setDeleteTarget(category)}
                          title="Delete category"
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
              totalItems={categories.length}
              pageSize={DEFAULT_PAGE_LIMIT}
              onPageChange={setCurrentPage}
              itemLabel="categories"
            />
          </div>
        )}
      </div>

      {/* Add / Edit Category Modal */}
      {modalOpen && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h2 style={{ fontSize: 18, marginBottom: 16 }}>
              {editingCategory ? 'Edit Category' : 'Add Category'}
            </h2>

            <form onSubmit={handleSaveCategory}>
              <div className="form-group">
                <label className="form-label" htmlFor="catName">
                  Category Name *
                </label>
                <input
                  id="catName"
                  type="text"
                  className="form-control"
                  value={formValues.name}
                  onChange={(e) => {
                    setFormValues((prev) => ({ ...prev, name: e.target.value }));
                    setFieldErrors({});
                  }}
                />
                {fieldErrors.name && (
                  <span className="form-error">{fieldErrors.name}</span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="catDesc">
                  Description
                </label>
                <textarea
                  id="catDesc"
                  rows={3}
                  className="form-control"
                  value={formValues.description}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, description: e.target.value }))
                  }
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="catStatus">
                  Status
                </label>
                <select
                  id="catStatus"
                  className="form-control"
                  value={formValues.status}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, status: e.target.value }))
                  }
                >
                  <option value={PRODUCT_STATUS.ACTIVE}>ACTIVE</option>
                  <option value={PRODUCT_STATUS.INACTIVE}>INACTIVE</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalOpen(false)}
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={isSaving}>
                  {isSaving ? 'Saving...' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Category"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        isBusy={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
