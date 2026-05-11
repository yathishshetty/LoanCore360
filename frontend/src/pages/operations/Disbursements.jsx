import React, { useState } from 'react';
import { disbursementApi, loanAccountApi } from '../../api/loanAccountApi';
import { ledgerApi } from '../../api/ledgerApi';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { DISBURSEMENT_MODES } from '../../utils/constants';
import { toast } from 'react-toastify';

const Disbursements = () => {
  const [loanAccountId, setLoanAccountId] = useState('');
  const [account, setAccount] = useState(null);
  const [ledger, setLedger] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    amount: '',
    mode: 'NEFT',
  });

  const lookup = async () => {
    if (!loanAccountId) return;
    setLoading(true);
    try {
      const acc = await loanAccountApi.getById(loanAccountId);
      setAccount(acc);
      setFormData((f) => ({
        ...f,
        amount: String(acc?.sanctionedAmount || ''),
      }));
      try {
        const entries = await ledgerApi.getBySource('DISBURSEMENT');
        setLedger((entries || []).filter((e) => Number(e.loanAccountId) === Number(loanAccountId)));
      } catch {
        setLedger([]);
      }
    } catch {
      setAccount(null);
      setLedger([]);
      toast.error('Loan account not found');
    } finally {
      setLoading(false);
    }
  };

  const handleDisburse = async (e) => {
    e.preventDefault();
    if (!loanAccountId) {
      toast.error('Lookup a loan account first');
      return;
    }
    setSubmitting(true);
    try {
      // DisbursementDTO: loanAccountId, amount, mode
      await disbursementApi.disburse({
        loanAccountId: parseInt(loanAccountId, 10),
        amount: parseFloat(formData.amount),
        mode: formData.mode,
      });
      toast.success('Disbursement initiated');
      lookup();
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Disbursements</h1>
      </div>

      <div className="card">
        <h3 className="card-title">Lookup Loan Account</h3>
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
            <button className="btn btn-primary" onClick={lookup} disabled={loading}>
              {loading ? 'Loading...' : 'Lookup'}
            </button>
          </div>
        </div>
        {account && (
          <div style={{ background: '#eff6ff', padding: 12, borderRadius: 8 }}>
            <strong>#{account.loanAccountId}</strong> | App #{account.applicationId} | Sanctioned{' '}
            {formatCurrency(account.sanctionedAmount)} | <Badge status={account.status} />
          </div>
        )}
      </div>

      {account && (
        <div className="card">
          <h3 className="card-title">Disburse Funds</h3>
          <form onSubmit={handleDisburse}>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Amount (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-control"
                  value={formData.amount}
                  onChange={(e) =>
                    setFormData({ ...formData, amount: e.target.value })
                  }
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
                  {DISBURSEMENT_MODES.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-success" disabled={submitting}>
              {submitting ? 'Processing...' : 'Confirm Disbursement'}
            </button>
          </form>
        </div>
      )}

      {account && (
        <div className="card">
          <h3 className="card-title">Disbursement Ledger Entries</h3>
          {ledger.length === 0 ? (
            <EmptyState icon="📒" title="No disbursement entries" />
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Entry ID</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Source</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.map((e) => (
                    <tr key={e.entryId}>
                      <td>#{e.entryId}</td>
                      <td>{e.entryType}</td>
                      <td>{formatCurrency(e.amount)}</td>
                      <td>{e.source}</td>
                      <td>{formatDate(e.entryDate)}</td>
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

export default Disbursements;
