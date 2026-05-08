import React, { useState } from 'react';
import { loanAccountApi } from '../../api/loanAccountApi';
import { accrualApi } from '../../api/repaymentApi';
import EmptyState from '../../components/common/EmptyState';
import { formatCurrency, formatDate, todayIso } from '../../utils/helpers';
import { toast } from 'react-toastify';

const InterestAccrual = () => {
  const [loanAccountId, setLoanAccountId] = useState('');
  const [account, setAccount] = useState(null);
  const [accruals, setAccruals] = useState([]);
  const [posting, setPosting] = useState(false);
  const [formData, setFormData] = useState({
    periodStart: '',
    periodEnd: todayIso(),
    interestAmount: '',
    postedDate: todayIso(),
  });

  const lookup = async () => {
    if (!loanAccountId) return;
    try {
      const acc = await loanAccountApi.getById(loanAccountId);
      setAccount(acc);
    } catch {
      setAccount(null);
      toast.error('Loan account not found');
    }
    try {
      const data = await accrualApi.getByLoan(loanAccountId);
      setAccruals(data || []);
    } catch {
      setAccruals([]);
    }
  };

  const computeInterest = () => {
    // helper: simple daily-rate computation if user wants assistance
    if (!account || !formData.periodStart || !formData.periodEnd) {
      toast.error('Lookup the loan and pick a period first');
      return;
    }
    const start = new Date(formData.periodStart);
    const end = new Date(formData.periodEnd);
    const days = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
    const principal = parseFloat(account.sanctionedAmount || 0);
    const rate = parseFloat(account.interestRate || 0);
    const interest = (principal * rate * days) / (100 * 365);
    setFormData((f) => ({ ...f, interestAmount: interest.toFixed(2) }));
  };

  const postAccrual = async (e) => {
    e.preventDefault();
    setPosting(true);
    try {
      // InterestAccrualRequest fields
      await accrualApi.create({
        loanAccountId: parseInt(loanAccountId, 10),
        periodStart: formData.periodStart,
        periodEnd: formData.periodEnd,
        interestAmount: parseFloat(formData.interestAmount),
        postedDate: formData.postedDate,
      });
      toast.success('Interest accrual posted');
      lookup();
    } catch {
      // handled
    } finally {
      setPosting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this accrual?')) return;
    try {
      await accrualApi.delete(id);
      toast.success('Accrual deleted');
      lookup();
    } catch {
      // handled
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Interest Accrual</h1>
      </div>

      <div className="card">
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Loan Account ID</label>
            <input
              type="number"
              className="form-control"
              value={loanAccountId}
              onChange={(e) => setLoanAccountId(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button className="btn btn-primary" onClick={lookup}>Lookup</button>
          </div>
        </div>
      </div>

      {account && (
        <div className="card">
          <h3 className="card-title">Post Accrual — Loan #{account.loanAccountId}</h3>
          <form onSubmit={postAccrual}>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Period Start *</label>
                <input
                  type="date"
                  className="form-control"
                  value={formData.periodStart}
                  onChange={(e) => setFormData({ ...formData, periodStart: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Period End *</label>
                <input
                  type="date"
                  className="form-control"
                  value={formData.periodEnd}
                  onChange={(e) => setFormData({ ...formData, periodEnd: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Interest Amount *</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-control"
                  value={formData.interestAmount}
                  onChange={(e) => setFormData({ ...formData, interestAmount: e.target.value })}
                  required
                  min="0.01"
                />
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ marginTop: 6 }}
                  onClick={computeInterest}
                >
                  Auto-compute (simple interest)
                </button>
              </div>
              <div className="form-group">
                <label className="form-label">Posted Date *</label>
                <input
                  type="date"
                  className="form-control"
                  value={formData.postedDate}
                  onChange={(e) => setFormData({ ...formData, postedDate: e.target.value })}
                  required
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={posting}>
              {posting ? 'Posting...' : 'Post Accrual'}
            </button>
          </form>
        </div>
      )}

      {account && (
        <div className="card">
          <h3 className="card-title">Accrual History</h3>
          {accruals.length === 0 ? (
            <EmptyState icon="📈" title="No accruals posted" />
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Period Start</th>
                    <th>Period End</th>
                    <th>Interest</th>
                    <th>Posted</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {accruals.map((a) => (
                    <tr key={a.accrualId}>
                      <td>#{a.accrualId}</td>
                      <td>{formatDate(a.periodStart)}</td>
                      <td>{formatDate(a.periodEnd)}</td>
                      <td><strong>{formatCurrency(a.interestAmount)}</strong></td>
                      <td>{formatDate(a.postedDate)}</td>
                      <td>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(a.accrualId)}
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
    </div>
  );
};

export default InterestAccrual;
