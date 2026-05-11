import React, { useEffect, useState } from 'react';
import { productApi } from '../../api/productApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatCurrency } from '../../utils/helpers';
import { PRODUCT_STATUS } from '../../utils/constants';
import { toast } from 'react-toastify';

// Must match backend @JsonProperty values on the Category enum
const PRODUCT_CATEGORIES = [
  { value: 'TERM_LOAN',    label: 'Term Loan' },
  { value: 'OVERDRAFT',    label: 'Overdraft' },
  { value: 'CASH_CREDIT',  label: 'Cash Credit' },
  { value: 'MORTGAGE',     label: 'Mortgage' },
];

// Must match backend @JsonProperty values on the InterestMethod enum
const INTEREST_METHODS = [
  { value: 'FLAT_RATE',     label: 'Flat Rate' },
  { value: 'REDUCING_RATE', label: 'Reducing Rate' },
];

const blank = {
  name: '',
  productCategory: 'TERM_LOAN',
  minAmount: '',
  maxAmount: '',
  minTenure: '',
  maxTenure: '',
  interestMethod: 'FLAT_RATE',
  status: PRODUCT_STATUS.ACTIVE,
};

const Products = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState(blank);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const data = await productApi.getAll({ size: 100 });
      const list = Array.isArray(data) ? data : data?.content || [];
      setProducts(list);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setFormData(blank);
    setShowModal(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setFormData({
      name: p.name || '',
      // Response returns `category` with the @JsonProperty serialized value e.g. "TERM_LOAN"
      productCategory: p.category || p.productCategory || 'TERM_LOAN',
      minAmount: p.minAmount?.toString() || '',
      maxAmount: p.maxAmount?.toString() || '',
      minTenure: p.minTenure?.toString() || '',
      maxTenure: p.maxTenure?.toString() || '',
      interestMethod: p.interestMethod || 'FLAT_RATE',
      status: p.status || PRODUCT_STATUS.ACTIVE,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      name: formData.name,
      productCategory: formData.productCategory,   // "TERM_LOAN" | "OVERDRAFT" | ...
      minAmount: parseFloat(formData.minAmount),
      maxAmount: parseFloat(formData.maxAmount),
      minTenure: formData.minTenure ? parseInt(formData.minTenure, 10) : null,
      maxTenure: parseInt(formData.maxTenure, 10),
      interestMethod: formData.interestMethod,      // "FLAT_RATE" | "REDUCING_RATE"
      status: formData.status,                      // "ACTIVE" | "INACTIVE" | "RETIRED"
    };
    try {
      if (editing) {
        await productApi.update(editing.productId, payload);
        toast.success('Product updated');
      } else {
        await productApi.create(payload);
        toast.success('Product created');
      }
      setShowModal(false);
      fetchAll();
    } catch {
      // handled by interceptor
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    try {
      await productApi.delete(id);
      toast.success('Product deleted');
      fetchAll();
    } catch {
      // handled
    }
  };

  const handleStatus = async (id, status) => {
    try {
      await productApi.updateStatus(id, status);
      toast.success(`Status updated to ${status}`);
      fetchAll();
    } catch {
      // handled
    }
  };

  // Helper: turn a serialized enum value into a readable label
  const categoryLabel = (value) =>
    PRODUCT_CATEGORIES.find((c) => c.value === value)?.label ?? value;

  const interestLabel = (value) =>
    INTEREST_METHODS.find((m) => m.value === value)?.label ?? value;

  if (loading) return <Loader />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Loan Products</h1>
          <p className="page-subtitle">Configure loan products and parameters</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          + New Product
        </button>
      </div>

      {products.length === 0 ? (
        <EmptyState icon="🏦" title="No loan products" message="Create your first product" />
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Category</th>
                <th>Amount Range</th>
                <th>Tenure</th>
                <th>Method</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.productId}>
                  <td>#{p.productId}</td>
                  <td><strong>{p.name}</strong></td>
                  {/* Backend returns `category`, not `productCategory` */}
                  <td>{categoryLabel(p.category || p.productCategory)}</td>
                  <td>{formatCurrency(p.minAmount)} – {formatCurrency(p.maxAmount)}</td>
                  <td>{p.minTenure || '—'} – {p.maxTenure}m</td>
                  <td>{interestLabel(p.interestMethod)}</td>
                  <td><Badge status={p.status} /></td>
                  <td>
                    <button className="btn btn-outline btn-sm" onClick={() => openEdit(p)}>
                      Edit
                    </button>{' '}
                    {p.status !== PRODUCT_STATUS.RETIRED && (
                      <button
                        className="btn btn-warning btn-sm"
                        onClick={() => handleStatus(
                          p.productId,
                          p.status === PRODUCT_STATUS.ACTIVE
                            ? PRODUCT_STATUS.INACTIVE
                            : PRODUCT_STATUS.ACTIVE
                        )}
                      >
                        {p.status === PRODUCT_STATUS.ACTIVE ? 'Deactivate' : 'Activate'}
                      </button>
                    )}{' '}
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(p.productId)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editing ? 'Edit Product' : 'New Product'}
        size="lg"
      >
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input
                type="text"
                className="form-control"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                maxLength={150}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select
                className="form-control"
                value={formData.productCategory}
                onChange={(e) => setFormData({ ...formData, productCategory: e.target.value })}
              >
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Min Amount *</label>
              <input
                type="number"
                step="0.01"
                className="form-control"
                value={formData.minAmount}
                onChange={(e) => setFormData({ ...formData, minAmount: e.target.value })}
                required
                min="0.01"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Max Amount *</label>
              <input
                type="number"
                step="0.01"
                className="form-control"
                value={formData.maxAmount}
                onChange={(e) => setFormData({ ...formData, maxAmount: e.target.value })}
                required
                min="0.01"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Min Tenure (months)</label>
              <input
                type="number"
                className="form-control"
                value={formData.minTenure}
                onChange={(e) => setFormData({ ...formData, minTenure: e.target.value })}
                min="1"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Max Tenure (months) *</label>
              <input
                type="number"
                className="form-control"
                value={formData.maxTenure}
                onChange={(e) => setFormData({ ...formData, maxTenure: e.target.value })}
                required
                min="1"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Interest Method *</label>
              <select
                className="form-control"
                value={formData.interestMethod}
                onChange={(e) => setFormData({ ...formData, interestMethod: e.target.value })}
              >
                {INTEREST_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status *</label>
              <select
                className="form-control"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                <option value={PRODUCT_STATUS.ACTIVE}>Active</option>
                <option value={PRODUCT_STATUS.INACTIVE}>Inactive</option>
                <option value={PRODUCT_STATUS.RETIRED}>Retired</option>
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-primary">
            {editing ? 'Update' : 'Create'} Product
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default Products;