import React, { useEffect, useState } from 'react';
import { repaymentApi } from '../../api/repaymentApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { formatCurrency, formatDate, todayIso } from '../../utils/helpers';
import { REPAYMENT_MODES, REPAYMENT_COMPONENTS } from '../../utils/constants';
import { toast } from 'react-toastify';

const Repayments = () => {
  const [loanAccountId, setLoanAccountId] = useState('');
  const [repayments, setRepayments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [paying, setPaying] = useState(false);
  const [formData, setFormData] = useState({
    amount: '',
    mode: 'NETBANKING',
    component: 'PRINCIPAL',
    paidDate: todayIso(),
    referenceNo: '',
    remarks: '',
  });

  const loadRepayments = async (id) => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await repaymentApi.getRepayments(id);
      setRepayments(data || []);
    } catch {
      setRepayments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (loanAccountId) loadRepayments(loanAccountId);
  }, [loanAccountId]);

  const handlePay = async (e) => {
    e.preventDefault();
    if (!loanAccountId) {
      toast.error('Enter a loan account ID');
      return;
    }
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      toast.error('Enter a valid amount');
      return;
    }
    setPaying(true);
    try {
      // repaymentApi.recordRepayment(loanAccountId, {...rest}) - the helper
      // merges loanAccountId into the body, so we don't include it here.
      await repaymentApi.recordRepayment(parseInt(loanAccountId, 10), {
        amount: parseFloat(formData.amount),
        paidDate: formData.paidDate,
        mode: formData.mode,
        component: formData.component,
        referenceNo: formData.referenceNo,
        remarks: formData.remarks,
      });
      toast.success('Payment recorded');
      setFormData({
        ...formData,
        amount: '',
        referenceNo: '',
        remarks: '',
      });
      loadRepayments(loanAccountId);
    } catch {
      // handled
    } finally {
      setPaying(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Repayments</h1>
          <p className="page-subtitle">Make payments and view your repayment history</p>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">Make a Payment</h3>
        <form onSubmit={handlePay}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Loan Account ID *</label>
              <input
                type="number"
                className="form-control"
                value={loanAccountId}
                onChange={(e) => setLoanAccountId(e.target.value)}
                placeholder="e.g. 101"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                className="form-control"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                required
                min="0.01"
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Paid Date *</label>
              <input
                type="date"
                className="form-control"
                value={formData.paidDate}
                onChange={(e) => setFormData({ ...formData, paidDate: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Mode *</label>
              <select
                className="form-control"
                value={formData.mode}
                onChange={(e) => setFormData({ ...formData, mode: e.target.value })}
              >
                {REPAYMENT_MODES.map((m) => (
                  <option key={m} value={m.toUpperCase()}>{m}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Component *</label>
              <select
                className="form-control"
                value={formData.component}
                onChange={(e) => setFormData({ ...formData, component: e.target.value })}
              >
                {REPAYMENT_COMPONENTS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Reference No.</label>
              <input
                type="text"
                className="form-control"
                value={formData.referenceNo}
                onChange={(e) => setFormData({ ...formData, referenceNo: e.target.value })}
                placeholder="(optional)"
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Remarks</label>
            <input
              type="text"
              className="form-control"
              value={formData.remarks}
              onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={paying}>
            {paying ? 'Processing…' : 'Pay Now'}
          </button>
        </form>
      </div>

      <div className="card">
        <h3 className="card-title">Payment History</h3>
        {loading ? (
          <Loader />
        ) : !loanAccountId ? (
          <p className="text-muted">Enter a loan account ID to view payment history.</p>
        ) : repayments.length === 0 ? (
          <EmptyState title="No payments yet" />
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Payment ID</th>
                  <th>Paid Date</th>
                  <th>Amount</th>
                  <th>Component</th>
                  <th>Mode</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {repayments.map((r) => (
                  <tr key={r.repaymentId}>
                    <td>#{r.repaymentId}</td>
                    <td>{formatDate(r.paidDate)}</td>
                    <td>{formatCurrency(r.amount)}</td>
                    <td>{r.component}</td>
                    <td>{r.mode}</td>
                    <td><Badge status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Repayments;
