import React, { useEffect, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { productApi } from '../../api/productApi';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatDate } from '../../utils/helpers';
import { toast } from 'react-toastify';

const InterestRules = () => {
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    rate: '',
    effectiveFrom: new Date().toISOString().split('T')[0],
    effectiveTo: '',
  });

  useEffect(() => {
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
    fetch();
  }, []);

  const loadRules = async (productId) => {
    setSelectedProduct(productId);
    try {
      const data = await productApi.getInterestRules(productId);
      setRules(Array.isArray(data) ? data : (data?.content || []));
    } catch {
      setRules([]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Backend DTO uses LocalDate for effectiveTo, with null meaning open-ended.
      // An empty-string "" fails Jackson date parsing and the server returns 400,
      // so we coerce blank → null here.
      await productApi.addInterestRule(selectedProduct, {
        rate: parseFloat(formData.rate),
        effectiveFrom: formData.effectiveFrom,
        effectiveTo: formData.effectiveTo || null,
      });
      toast.success('Interest rule added');
      setShowModal(false);
      setFormData({
        rate: '',
        effectiveFrom: new Date().toISOString().split('T')[0],
        effectiveTo: '',
      });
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
                {p.name}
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
            <EmptyState icon={<TrendingUp size={28} strokeWidth={1.6} />} title="No interest rules" />
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Rule ID</th>
                    <th>Rate (%)</th>
                    <th>Effective From</th>
                    <th>Effective To</th>
                  </tr>
                </thead>
                <tbody>
                  {rules.map((r) => (
                    <tr key={r.ruleId}>
                      <td>#{r.ruleId}</td>
                      <td><strong>{r.rate}%</strong></td>
                      <td>{formatDate(r.effectiveFrom)}</td>
                      <td>{r.effectiveTo ? formatDate(r.effectiveTo) : 'Ongoing'}</td>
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
        title="Add Interest Rule"
      >
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Rate (%) *</label>
            <input
              type="number"
              step="0.01"
              className="form-control"
              value={formData.rate}
              onChange={(e) => setFormData({ ...formData, rate: e.target.value })}
              required
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Effective From *</label>
              <input
                type="date"
                className="form-control"
                value={formData.effectiveFrom}
                onChange={(e) =>
                  setFormData({ ...formData, effectiveFrom: e.target.value })
                }
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Effective To</label>
              <input
                type="date"
                className="form-control"
                value={formData.effectiveTo}
                onChange={(e) =>
                  setFormData({ ...formData, effectiveTo: e.target.value })
                }
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary">Add Rule</button>
        </form>
      </Modal>
    </div>
  );
};

export default InterestRules;
