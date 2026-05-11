import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { productApi, interestRuleApi } from '../../api/productApi';
import { applicationApi } from '../../api/applicationApi';
import CustomerSetup from '../../components/common/CustomerSetup';
import { calculateEMI, formatCurrency } from '../../utils/helpers';
import { PRODUCT_STATUS } from '../../utils/constants';
import { toast } from 'react-toastify';

const ApplyLoan = () => {
  const navigate = useNavigate();
  const { customerId } = useAuth();
  const [products, setProducts] = useState([]);
  const [currentRate, setCurrentRate] = useState(null);
  const [formData, setFormData] = useState({
    productId: '',
    requestedAmount: '',
    tenureMonths: '',
    remarks: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const data = await productApi.getByStatus(PRODUCT_STATUS.ACTIVE);
        const list = Array.isArray(data) ? data : data?.content || [];
        setProducts(list);
      } catch {
        setProducts([]);
      }
    };
    fetchProducts();
  }, []);

  const selectedProduct = products.find(
    (p) => Number(p.productId) === Number(formData.productId)
  );

  useEffect(() => {
    const loadRate = async () => {
      if (!formData.productId) {
        setCurrentRate(null);
        return;
      }
      try {
        const rule = await interestRuleApi.current(formData.productId);
        setCurrentRate(rule?.interestRate ?? null);
      } catch {
        setCurrentRate(null);
      }
    };
    loadRate();
  }, [formData.productId]);

  const estimatedEMI =
    selectedProduct && formData.requestedAmount && formData.tenureMonths && currentRate
      ? calculateEMI(
          parseFloat(formData.requestedAmount),
          parseFloat(currentRate),
          parseInt(formData.tenureMonths, 10)
        )
      : 0;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customerId) {
      toast.error('Please complete your customer profile first');
      return;
    }
    setSubmitting(true);
    try {
      await applicationApi.create({
        customerId,
        productId: parseInt(formData.productId, 10),
        requestedAmount: parseFloat(formData.requestedAmount),
        tenureMonths: parseInt(formData.tenureMonths, 10),
        remarks: formData.remarks,
      });
      toast.success('Loan application created (Draft)');
      navigate('/customer/applications');
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  if (!customerId) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Apply for a Loan</h1>
        </div>
        <CustomerSetup />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Apply for a Loan</h1>
          <p className="page-subtitle">Fill in the details to submit your application</p>
        </div>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Loan Product *</label>
            <select
              name="productId"
              className="form-control"
              value={formData.productId}
              onChange={handleChange}
              required
            >
              <option value="">Select a loan product</option>
              {products.map((p) => (
                <option key={p.productId} value={p.productId}>
                  {p.name} ({p.category}) — {formatCurrency(p.minAmount)} to {formatCurrency(p.maxAmount)}
                </option>
              ))}
            </select>
          </div>

          {selectedProduct && (
            <div
              style={{
                background: '#eff6ff',
                padding: 16,
                borderRadius: 8,
                marginBottom: 16,
                fontSize: 14,
              }}
            >
              <strong>Product Details:</strong>
              <div style={{ marginTop: 8 }}>
                Tenure: <strong>{selectedProduct.minTenure}–{selectedProduct.maxTenure} months</strong>
                {currentRate != null && (
                  <> | Current Rate: <strong>{currentRate}% p.a.</strong></>
                )}
              </div>
            </div>
          )}

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Requested Amount (₹) *</label>
              <input
                type="number"
                name="requestedAmount"
                className="form-control"
                value={formData.requestedAmount}
                onChange={handleChange}
                min={selectedProduct?.minAmount || 1000}
                max={selectedProduct?.maxAmount}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Tenure (Months) *</label>
              <input
                type="number"
                name="tenureMonths"
                className="form-control"
                value={formData.tenureMonths}
                onChange={handleChange}
                min={selectedProduct?.minTenure || 1}
                max={selectedProduct?.maxTenure || 360}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Remarks</label>
            <textarea
              name="remarks"
              className="form-control"
              rows="3"
              value={formData.remarks}
              onChange={handleChange}
              placeholder="Describe the purpose of the loan..."
            />
          </div>

          {estimatedEMI > 0 && (
            <div
              style={{
                background: '#f0fdf4',
                padding: 16,
                borderRadius: 8,
                marginBottom: 16,
                border: '1px solid #86efac',
              }}
            >
              <div className="text-muted" style={{ fontSize: 13 }}>Estimated EMI</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: '#166534' }}>
                {formatCurrency(estimatedEMI)} / month
              </div>
              <small className="text-muted">
                * Final EMI may vary based on actual interest rate and approval
              </small>
            </div>
          )}

          <div className="flex gap-2">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Create Draft Application'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => navigate('/customer/dashboard')}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ApplyLoan;
