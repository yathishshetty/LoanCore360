import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { loanAccountApi } from '../../api/loanAccountApi';
import { repaymentApi } from '../../api/repaymentApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { toast } from 'react-toastify';

const Repayments = () => {
  const { user } = useAuth();
  const [loans, setLoans] = useState([]);
  const [selectedLoanId, setSelectedLoanId] = useState('');
  const [repayments, setRepayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [payAmount, setPayAmount] = useState('');

  useEffect(() => {
    const fetchLoans = async () => {
      try {
        const data = await loanAccountApi.getByCustomer(user.id);
        const active = (data || []).filter((l) => l.status === 'Active');
        setLoans(active);
        if (active[0]) setSelectedLoanId(active[0].loanAccountId);
      } catch {
        // handled
      } finally {
        setLoading(false);
      }
    };
    if (user?.id) fetchLoans();
  }, [user]);

  useEffect(() => {
    if (!selectedLoanId) return;
    const fetchRepayments = async () => {
      try {
        const data = await repaymentApi.getRepayments(selectedLoanId);
        setRepayments(data || []);
      } catch {
        setRepayments([]);
      }
    };
    fetchRepayments();
  }, [selectedLoanId]);

  const handlePay = async () => {
    if (!payAmount || parseFloat(payAmount) <= 0) {
      toast.error('Enter a valid amount');
      return;
    }
    setPaying(true);
    try {
      await repaymentApi.recordRepayment(selectedLoanId, {
        amount: parseFloat(payAmount),
        mode: 'NetBanking',
        paidDate: new Date().toISOString(),
      });
      toast.success('Payment recorded successfully!');
      setPayAmount('');
      const data = await repaymentApi.getRepayments(selectedLoanId);
      setRepayments(data || []);
    } catch {
      // handled
    } finally {
      setPaying(false);
    }
  };

  if (loading) return <Loader />;

  const selectedLoan = loans.find((l) => l.loanAccountId === parseInt(selectedLoanId));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Repayments</h1>
          <p className="page-subtitle">Make payments and view history</p>
        </div>
      </div>

      {loans.length === 0 ? (
        <EmptyState icon="💳" title="No active loans" />
      ) : (
        <>
          <div className="card">
            <h3 className="card-title">Make a Payment</h3>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Select Loan</label>
                <select
                  className="form-control"
                  value={selectedLoanId}
                  onChange={(e) => setSelectedLoanId(e.target.value)}
                >
                  {loans.map((l) => (
                    <option key={l.loanAccountId} value={l.loanAccountId}>
                      {l.loanNumber} - EMI {formatCurrency(l.emiAmount)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Amount (₹)</label>
                <input
                  type="number"
                  className="form-control"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  placeholder={selectedLoan?.emiAmount?.toString() || ''}
                />
              </div>
            </div>
            <button className="btn btn-primary" onClick={handlePay} disabled={paying}>
              {paying ? 'Processing...' : '💳 Pay Now'}
            </button>
          </div>

          <div className="card">
            <h3 className="card-title">Payment History</h3>
            {repayments.length === 0 ? (
              <p className="text-muted">No payments yet</p>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Payment ID</th>
                      <th>Date</th>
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
        </>
      )}
    </div>
  );
};

export default Repayments;
