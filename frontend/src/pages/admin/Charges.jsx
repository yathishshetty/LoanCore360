import React, { useEffect, useState } from 'react';
import { productApi, chargeRuleApi } from '../../api/productApi';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatCurrency } from '../../utils/helpers';
import { CHARGE_TYPES, CHARGE_MODES } from '../../utils/constants';
import { toast } from 'react-toastify';

const blank = {
  chargeType: 'PROCESSING',
  amount: '',
  mode: 'FLAT',
};

const Charges = () => {
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [charges, setCharges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState(blank);

  useEffect(() => {
    const fetch = async () => {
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
    fetch();
  }, []);

  const loadCharges = async (productId) => {
    setSelectedProduct(productId);
    if (!productId) {
      setCharges([]);
      return;
    }
    try {
      const data = await chargeRuleApi.list(productId);
      setCharges(data || []);
    } catch {
      setCharges([]);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setFormData(blank);
    setShowModal(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setFormData({
      chargeType: c.chargeType || 'PROCESSING',
      amount: c.amount?.toString() || '',
      mode: c.mode || 'FLAT',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      chargeType: formData.chargeType,
      amount: parseFloat(formData.amount),
      mode: formData.mode,
    };
    try {
      if (editing) {
        await chargeRuleApi.update(selectedProduct, editing.chargeId, payload);
        toast.success('Charge updated');
      } else {
        await chargeRuleApi.add(selectedProduct, payload);
        toast.success('Charge added');
      }
      setShowModal(false);
      loadCharges(selectedProduct);
    } catch {
      // handled
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this charge?')) return;
    try {
      await chargeRuleApi.delete(selectedProduct, id);
      toast.success('Charge deleted');
      loadCharges(selectedProduct);
    } catch {
      // handled
    }
  };

  if (loading) return <Loader />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Charges Configuration</h1>
      </div>

      <div className="card">
        <div className="form-group">
          <label className="form-label">Select Product</label>
          <select
            className="form-control"
            value={selectedProduct}
            onChange={(e) => loadCharges(e.target.value)}
          >
            <option value="">Select a product</option>
            {products.map((p) => (
              <option key={p.productId} value={p.productId}>
                #{p.productId} — {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {selectedProduct && (
        <div className="card">
          <div className="flex-between mb-4">
            <h3 className="card-title">Charges</h3>
            <button className="btn btn-primary btn-sm" onClick={openCreate}>
              + Add Charge
            </button>
          </div>
          {charges.length === 0 ? (
            <EmptyState icon="💵" title="No charges configured" />
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Charge ID</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Mode</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {charges.map((c) => (
                    <tr key={c.chargeId}>
                      <td>#{c.chargeId}</td>
                      <td><strong>{c.chargeType}</strong></td>
                      <td>{c.mode === 'PERCENT' ? `${c.amount}%` : formatCurrency(c.amount)}</td>
                      <td>{c.modeLabel || c.mode}</td>
                      <td>
                        <button className="btn btn-outline btn-sm" onClick={() => openEdit(c)}>
                          Edit
                        </button>{' '}
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(c.chargeId)}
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
        </div>
      )}

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editing ? 'Edit Charge' : 'Add Charge'}
      >
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Charge Type *</label>
            <select
              className="form-control"
              value={formData.chargeType}
              onChange={(e) => setFormData({ ...formData, chargeType: e.target.value })}
            >
              {CHARGE_TYPES.map((t) => (
                <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Amount *</label>
              <input
                type="number"
                step="0.01"
                className="form-control"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                required
                min="0"
              />
              <small className="text-muted">
                {formData.mode === 'PERCENT' ? 'Percentage value (e.g. 2.5 for 2.5%)' : 'Flat amount in ₹'}
              </small>
            </div>
            <div className="form-group">
              <label className="form-label">Mode *</label>
              <select
                className="form-control"
                value={formData.mode}
                onChange={(e) => setFormData({ ...formData, mode: e.target.value })}
              >
                {CHARGE_MODES.map((m) => (
                  <option key={m} value={m}>{m === 'FLAT' ? 'Flat Amount' : 'Percentage'}</option>
                ))}
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn-primary">
            {editing ? 'Update' : 'Add'} Charge
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default Charges;
