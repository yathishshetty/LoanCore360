import React, { useEffect, useState } from 'react';
import { loanAccountApi } from '../../api/loanAccountApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { toast } from 'react-toastify';

const Disbursements = () => {
  const [loans, setLoans] = useState([]);
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [disbursements, setDisbursements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ amount: '', mode: 'NEFT' });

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

  useEffect(() => {
    fetch();
  }, []);

  const viewDisbursements = async (loan) => {
    setSelectedLoan(loan);
    try {
      const data = await loanAccountApi.getDisbursements(loan.loanAccountId);
      setDisbursements(data || []);
    } catch {
      setDisbursements([]);
    }
  };

  const openDisburse = (loan) => {
    setSelectedLoan(loan);
    setFormData({ amount: loan.sanctionedAmount?.toString() || '', mode: 'NEFT' });
    setShowModal(true);
  };

  const handleDisburse = async (e) => {
    e.preventDefault();
    try {
      await loanAccountApi.disburse(selectedLoan.loanAccountId, {
        amount: parseFloat(formData.amount),
        mode: formData.mode,
        disbursementDate: new Date().toISOString(),
      });
      toast.success('Disbursement initiated');
      setShowModal(false);
      fetch();
    } catch {
      // handled
    }
  };

  if (loading) return <Loader />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Disbursements</h1>
      </div>

      {loans.length === 0 ? (
        <EmptyState icon="💸" title="No active loans" />
      ) : (
        <div className="card">
          <h3 className="card-title">Active Loan Accounts</h3>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Loan No.</th>
                  <th>Customer</th>
                  <th>Sanctioned</th>
                  <th>Disbursed</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loans.map((l) => (
                  <tr key={l.loanAccountId}>
                    <td><strong>{l.loanNumber}</strong></td>
                    <td>{l.customerName || '-'}</td>
                    <td>{formatCurrency(l.sanctionedAmount)}</td>
                    <td>{formatCurrency(l.disbursedAmount || 0)}</td>
                    <td><Badge status={l.status} /></td>
                    <td>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => openDisburse(l)}
                      >
                        Disburse
                      </button>{' '}
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => viewDisbursements(l)}
                      >
                        History
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedLoan && disbursements.length > 0 && (
        <div className="card">
          <h3 className="card-title">
            Disbursement History - {selectedLoan.loanNumber}
          </h3>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Mode</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {disbursements.map((d) => (
                  <tr key={d.disbursementId}>
                    <td>#{d.disbursementId}</td>
                    <td>{formatCurrency(d.amount)}</td>
                    <td>{formatDate(d.disbursementDate)}</td>
                    <td>{d.mode}</td>
                    <td><Badge status={d.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={`Disburse - ${selectedLoan?.loanNumber}`}
      >
        <form onSubmit={handleDisburse}>
          <div className="form-group">
            <label className="form-label">Amount (₹) *</label>
            <input
              type="number"
              className="form-control"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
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
              <option value="NEFT">NEFT</option>
              <option value="RTGS">RTGS</option>
              <option value="Transfer">Transfer</option>
            </select>
          </div>
          <button type="submit" className="btn btn-success">Confirm Disbursement</button>
        </form>
      </Modal>
    </div>
  );
};

export default Disbursements;
