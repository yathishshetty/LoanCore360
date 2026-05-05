import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { customerApi } from '../../api/customerApi';
import { productApi } from '../../api/productApi';
import { applicationApi } from '../../api/applicationApi';
import { calculateEMI, formatCurrency } from '../../utils/helpers';
import { toast } from 'react-toastify';

const NewApplication = () => {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [formData, setFormData] = useState({
    customerId: '',
    productId: '',
    requestedAmount: '',
    tenureMonths: '',
    purpose: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      try {
        const [c, p] = await Promise.all([
          customerApi.getAll(),
          productApi.getAll({ status: 'Active' }),
        ]);
        setCustomers(c || []);
        setProducts(p || []);
      } catch {
        // handled
      }
    };
    fetch();
  }, []);

  const selectedProduct = products.find(
    (p) => p.productId === parseInt(formData.productId)
  );

  const estimatedEMI =
    selectedProduct && formData.requestedAmount && formData.tenureMonths
      ? calculateEMI(
          parseFloat(formData.requestedAmount),
          selectedProduct.interestRate || 10,
          parseInt(formData.tenureMonths)
        )
      : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await applicationApi.create({
        ...formData,
        customerId: parseInt(formData.customerId),
        productId: parseInt(formData.productId),
        requestedAmount: parseFloat(formData.requestedAmount),
        tenureMonths: parseInt(formData.tenureMonths),
      });
      toast.success('Application created successfully');
      navigate('/branch/applications');
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">New Loan Application</h1>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Customer *</label>
              <select
                className="form-control"
                value={formData.customerId}
                onChange={(e) => setFormData({ ...formData, customerId: e.target.value })}
                required
              >
                <option value="">Select a customer</option>
                {customers.map((c) => (
                  <option key={c.customerId} value={c.customerId}>
                    {c.name} - {c.email}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Loan Product *</label>
              <select
                className="form-control"
                value={formData.productId}
                onChange={(e) => setFormData({ ...formData, productId: e.target.value })}
                required
              >
                <option value="">Select product</option>
                {products.map((p) => (
                  <option key={p.productId} value={p.productId}>
                    {p.name} ({p.category})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Requested Amount (₹) *</label>
              <input
                type="number"
                className="form-control"
                value={formData.requestedAmount}
                onChange={(e) =>
                  setFormData({ ...formData, requestedAmount: e.target.value })
                }
                min={selectedProduct?.minAmount}
                max={selectedProduct?.maxAmount}
                required
              />
              {selectedProduct && (
                <small className="text-muted">
                  Range: {formatCurrency(selectedProduct.minAmount)} - {formatCurrency(selectedProduct.maxAmount)}
                </small>
              )}
            </div>
            <div className="form-group">
              <label className="form-label">Tenure (Months) *</label>
              <input
                type="number"
                className="form-control"
                value={formData.tenureMonths}
                onChange={(e) =>
                  setFormData({ ...formData, tenureMonths: e.target.value })
                }
                min={selectedProduct?.minTenure}
                max={selectedProduct?.maxTenure}
                required
              />
              {selectedProduct && (
                <small className="text-muted">
                  Range: {selectedProduct.minTenure} - {selectedProduct.maxTenure} months
                </small>
              )}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Purpose</label>
            <textarea
              className="form-control"
              rows="3"
              value={formData.purpose}
              onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
            />
          </div>

          {estimatedEMI > 0 && (
            <div
              style={{
                background: '#eff6ff',
                padding: 16,
                borderRadius: 8,
                marginBottom: 16,
              }}
            >
              <div className="text-muted" style={{ fontSize: 13 }}>Estimated EMI</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#1e40af' }}>
                {formatCurrency(estimatedEMI)} / month
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Application'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => navigate('/branch/applications')}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewApplication;
