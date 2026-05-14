import React, { useEffect, useState } from 'react';
import { productApi } from '../../api/productApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatCurrency } from '../../utils/helpers';
import {
  PRODUCT_CATEGORIES,
  PRODUCT_CATEGORY_LABEL,
  INTEREST_METHODS,
  INTEREST_METHOD_LABEL,
} from '../../utils/constants';
import { toast } from 'react-toastify';

const Products = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    category: 'TERM_LOAN',
    minAmount: '',
    maxAmount: '',
    minTenure: '',
    maxTenure: '',
    interestMethod: 'REDUCING_RATE',
    interestRate: '',
    status: 'Active',
  });

  const fetch = async () => {
    try {
      const data = await productApi.getAll();
      setProducts(Array.isArray(data) ? data : (data?.content || []));
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setFormData({
      name: '',
      category: 'TERM_LOAN',
      minAmount: '',
      maxAmount: '',
      minTenure: '',
      maxTenure: '',
      interestMethod: 'REDUCING_RATE',
      interestRate: '',
      status: 'Active',
    });
    setShowModal(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setFormData({
      name: p.name || '',
      category: p.category || 'TERM_LOAN',
      minAmount: p.minAmount?.toString() || '',
      maxAmount: p.maxAmount?.toString() || '',
      minTenure: p.minTenure?.toString() || '',
      maxTenure: p.maxTenure?.toString() || '',
      interestMethod: p.interestMethod || 'REDUCING_RATE',
      interestRate: p.interestRate?.toString() || '',
      status: p.status || 'Active',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Backend DTO is LoanProductRequest — field is `productCategory`, not `category`.
    // `interestRate` is not part of the DTO and is silently ignored; we omit it.
    const { category, interestRate, ...rest } = formData;
    const payload = {
      ...rest,
      productCategory: category,
      minAmount: parseFloat(formData.minAmount),
      maxAmount: parseFloat(formData.maxAmount),
      minTenure: parseInt(formData.minTenure),
      maxTenure: parseInt(formData.maxTenure),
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
      fetch();
    } catch {
      // handled
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    try {
      await productApi.delete(id);
      toast.success('Product deleted');
      fetch();
    } catch {
      // handled
    }
  };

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
                <th>Rate</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.productId}>
                  <td>#{p.productId}</td>
                  <td><strong>{p.name}</strong></td>
                  <td>{PRODUCT_CATEGORY_LABEL[p.category] || p.category}</td>
                  <td>{formatCurrency(p.minAmount)} - {formatCurrency(p.maxAmount)}</td>
                  <td>{p.minTenure}-{p.maxTenure}m</td>
                  <td>{INTEREST_METHOD_LABEL[p.interestMethod] || p.interestMethod}</td>
                  <td>{p.interestRate}%</td>
                  <td><Badge status={p.status} /></td>
                  <td>
                    <button className="btn btn-outline btn-sm" onClick={() => openEdit(p)}>
                      Edit
                    </button>{' '}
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
              />
            </div>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select
                className="form-control"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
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
                className="form-control"
                value={formData.minAmount}
                onChange={(e) => setFormData({ ...formData, minAmount: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Max Amount *</label>
              <input
                type="number"
                className="form-control"
                value={formData.maxAmount}
                onChange={(e) => setFormData({ ...formData, maxAmount: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Min Tenure (months) *</label>
              <input
                type="number"
                className="form-control"
                value={formData.minTenure}
                onChange={(e) => setFormData({ ...formData, minTenure: e.target.value })}
                required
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
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Interest Method *</label>
              <select
                className="form-control"
                value={formData.interestMethod}
                onChange={(e) =>
                  setFormData({ ...formData, interestMethod: e.target.value })
                }
              >
                {INTEREST_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Default Interest Rate (%) *</label>
              <input
                type="number"
                step="0.01"
                className="form-control"
                value={formData.interestRate}
                onChange={(e) =>
                  setFormData({ ...formData, interestRate: e.target.value })
                }
                required
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-control"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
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
