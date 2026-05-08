import React, { useEffect, useState } from 'react';
import { productApi, interestRuleApi } from '../../api/productApi';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatDate, todayIso } from '../../utils/helpers';
import { toast } from 'react-toastify';

const blank = {
  Rate: '',
  effectiveFrom: todayIso(),
  effectiveTo: '',
};

const InterestRules = () => {
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState(blank);
  const [closingRuleId, setClosingRuleId] = useState(null);
  const [closeDate, setCloseDate] = useState('');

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

  const loadRules = async (productId) => {
    setSelectedProduct(productId);
    if (!productId) {
      setRules([]);
      return;
    }
    try {
      const data = await interestRuleApi.list(productId);
      setRules(data || []);
    } catch {
      setRules([]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Backend field name is `Rate` (capital R)
      const payload = {
        Rate: parseFloat(formData.Rate),
        effectiveFrom: formData.effectiveFrom,
        effectiveTo: formData.effectiveTo || null,
      };
      await interestRuleApi.add(selectedProduct, payload);
      toast.success('Interest rule added');
      setShowModal(false);
      setFormData(blank);
      loadRules(selectedProduct);
    } catch {
      // handled
    }
  };

  const handleClose = async (e) => {
    e.preventDefault();
    try {
      await interestRuleApi.close(selectedProduct, closingRuleId, {
        effectiveTo: closeDate,
      });
      toast.success('Rule closed');
      setClosingRuleId(null);
      setCloseDate('');
      loadRules(selectedProduct);
    } catch {
      // handled
    }
  };

  const handleDelete = async (ruleId) => {
    if (!window.confirm('Delete this rule?')) return;
    try {
      await interestRuleApi.delete(selectedProduct, ruleId);
      toast.success('Rule deleted');
      loadRules(selectedProduct);
    } catch {
      // handled
    }
  };

  if (loading) return <Loader />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Interest Rules</h1>
      </div>

      <div className="card">
        <div className="form-group">
          <label className="form-label">Select Product</label>
          <select
            className="form-control"
            value={selectedProduct}
            onChange={(e) => loadRules(e.target.value)}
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
            <h3 className="card-title">Interest Rules</h3>
            <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
              + Add Rule
            </button>
          </div>
          {rules.length === 0 ? (
            <EmptyState icon="📈" title="No interest rules" />
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Rule ID</th>
                    <th>Rate (%)</th>
                    <th>Effective From</th>
                    <th>Effective To</th>
                    <th>Active</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rules.map((r) => (
                    <tr key={r.ruleId}>
                      <td>#{r.ruleId}</td>
                      <td><strong>{r.rate ?? r.Rate}%</strong></td>
                      <td>{formatDate(r.effectiveFrom)}</td>
                      <td>{r.effectiveTo ? formatDate(r.effectiveTo) : 'Ongoing'}</td>
                      <td>{r.currentlyActive ? 'Yes' : 'No'}</td>
                      <td>
                        {!r.effectiveTo && (
                          <button
                            className="btn btn-warning btn-sm"
                            onClick={() => {
                              setClosingRuleId(r.ruleId);
                              setCloseDate(todayIso());
                            }}
                          >
                            Close
                          </button>
                        )}{' '}
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(r.ruleId)}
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

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add Interest Rule">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Rate (%) *</label>
            <input
              type="number"
              step="0.01"
              className="form-control"
              value={formData.Rate}
              onChange={(e) => setFormData({ ...formData, Rate: e.target.value })}
              required
              min="0.01"
              max="100"
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Effective From *</label>
              <input
                type="date"
                className="form-control"
                value={formData.effectiveFrom}
                onChange={(e) => setFormData({ ...formData, effectiveFrom: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Effective To</label>
              <input
                type="date"
                className="form-control"
                value={formData.effectiveTo}
                onChange={(e) => setFormData({ ...formData, effectiveTo: e.target.value })}
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary">Add Rule</button>
        </form>
      </Modal>

      <Modal
        isOpen={!!closingRuleId}
        onClose={() => setClosingRuleId(null)}
        title="Close Active Rule"
      >
        <form onSubmit={handleClose}>
          <div className="form-group">
            <label className="form-label">Effective To *</label>
            <input
              type="date"
              className="form-control"
              value={closeDate}
              onChange={(e) => setCloseDate(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-warning">Close Rule</button>
        </form>
      </Modal>
    </div>
  );
};

export default InterestRules;
