import React, { useEffect, useState } from 'react';
import { loanAccountApi } from '../../api/loanAccountApi';
import { repaymentApi } from '../../api/repaymentApi';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { toast } from 'react-toastify';

const InterestAccrual = () => {
  const [loans, setLoans] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [accruals, setAccruals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      try {
        const data = await loanAccountApi.getAll({ status: 'Active' });
        setLoans(data || []);
      } catch {
        // handled
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    const fetch = async () => {
      try {
        const data = await repaymentApi.getAccruals(selectedId);
        setAccruals(data || []);
      } catch {
        setAccruals([]);
      }
    };
    fetch();
  }, [selectedId]);

  const postAccrual = async () => {
    setPosting(true);
    try {
      const today = new Date();
      const start = new Date(today.getFullYear(), today.getMonth(), 1).toISOString();
      const end = today.toISOString();
      await repaymentApi.postAccrual(selectedId, {
        periodStart: start,
        periodEnd: end,
      });
      toast.success('Interest accrual posted');
      const data = await repaymentApi.getAccruals(selectedId);
      setAccruals(data || []);
    } catch {
      // handled
    } finally {
      setPosting(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Interest Accrual</h1>
      </div>

      <div className="card">
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Select Loan Account</label>
            <select
              className="form-control"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              <option value="">Select loan</option>
              {loans.map((l) => (
                <option key={l.loanAccountId} value={l.loanAccountId}>
                  {l.loanNumber} - {l.customerName}
                </option>
              ))}
            </select>
          </div>
          {selectedId && (
            <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button className="btn btn-primary" onClick={postAccrual} disabled={posting}>
                {posting ? 'Posting...' : 'Post Current Period Accrual'}
              </button>
            </div>
          )}
        </div>
      </div>

      {selectedId && (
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
                    <th>Interest Amount</th>
                    <th>Posted Date</th>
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
