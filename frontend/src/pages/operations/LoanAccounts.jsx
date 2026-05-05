import React, { useEffect, useState } from 'react';
import { loanAccountApi } from '../../api/loanAccountApi';
import { applicationApi } from '../../api/applicationApi';
import { calculateEMI, formatCurrency, formatDate } from '../../utils/helpers';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { toast } from 'react-toastify';

const LoanAccounts = () => {
  const [loans, setLoans] = useState([]);
  const [approvedApps, setApprovedApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [formData, setFormData] = useState({
    applicationId: '',
    sanctionedAmount: '',
    interestRate: '',
    tenureMonths: '',
    startDate: new Date().toISOString().split('T')[0],
  });

  const fetch = async () => {
    try {
      const [l, a] = await Promise.all([
        loanAccountApi.getAll(),
        applicationApi.getAll({ status: 'Approved' }),
      ]);
      setLoans(l || []);
      setApprovedApps(a || []);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch();
  }, []);

  const emi = calculateEMI(
    parseFloat(formData.sanctionedAmount),
    parseFloat(formData.interestRate),
    parseInt(formData.tenureMonths)
  );

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await loanAccountApi.create({
        ...formData,
        applicationId: parseInt(formData.applicationId),
        sanctionedAmount: parseFloat(formData.sanctionedAmount),
        interestRate: parseFloat(formData.interestRate),
        tenureMonths: parseInt(formData.tenureMonths),
        emiAmount: emi,
      });
      toast.success('Loan account created successfully');
      setShowCreate(false);
      fetch();
    } catch {
      // handled
    }
  };

  const handleClose = async (id) => {
    if (!window.confirm('Close this loan account?')) return;
    try {
      await loanAccountApi.close(id);
      toast.success('Loan account closed');
      fetch();
    } catch {
      // handled
    }
  };

  if (loading) return <Loader />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Loan Accounts</h1>
          <p className="page-subtitle">Create and manage loan accounts</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          + Create Loan Account
        </button>
      </div>

      {loans.length === 0 ? (
        <EmptyState icon="💼" title="No loan accounts yet" />
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Loan No.</th>
                <th>Customer</th>
                <th>Sanctioned</th>
                <th>Rate</th>
                <th>EMI</th>
                <th>Tenure</th>
                <th>Start</th>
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
                  <td>{l.interestRate}%</td>
                  <td>{formatCurrency(l.emiAmount)}</td>
                  <td>{l.tenureMonths}m</td>
                  <td>{formatDate(l.startDate)}</td>
                  <td><Badge status={l.status} /></td>
                  <td>
                    {l.status === 'Active' && (
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleClose(l.loanAccountId)}
                      >
                        Close
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        title="Create Loan Account"
      >
        <form onSubmit={handleCreate}>
          <div className="form-group">
            <label className="form-label">Approved Application *</label>
            <select
              className="form-control"
              value={formData.applicationId}
              onChange={(e) => {
                const app = approvedApps.find(
                  (a) => a.applicationId === parseInt(e.target.value)
                );
                setFormData({
                  ...formData,
                  applicationId: e.target.value,
                  sanctionedAmount: app?.requestedAmount?.toString() || '',
                  tenureMonths: app?.tenureMonths?.toString() || '',
                });
              }}
              required
            >
              <option value="">Select application</option>
              {approvedApps.map((a) => (
                <option key={a.applicationId} value={a.applicationId}>
                  #{a.applicationId} - {a.customerName} - {formatCurrency(a.requestedAmount)}
                </option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Sanctioned Amount *</label>
              <input
                type="number"
                className="form-control"
                value={formData.sanctionedAmount}
                onChange={(e) =>
                  setFormData({ ...formData, sanctionedAmount: e.target.value })
                }
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Interest Rate (%) *</label>
              <input
                type="number"
                step="0.01"
                className="form-control"
                value={formData.interestRate}
                onChange={(e) =>
                  setFormData({ ...formData, interestRate: e.target.value })
                }
                required
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Tenure (Months) *</label>
              <input
                type="number"
                className="form-control"
                value={formData.tenureMonths}
                onChange={(e) =>
                  setFormData({ ...formData, tenureMonths: e.target.value })
                }
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Start Date *</label>
              <input
                type="date"
                className="form-control"
                value={formData.startDate}
                onChange={(e) =>
                  setFormData({ ...formData, startDate: e.target.value })
                }
                required
              />
            </div>
          </div>
          {emi > 0 && (
            <div style={{ background: '#eff6ff', padding: 12, borderRadius: 8, marginBottom: 16 }}>
              <strong>Computed EMI: {formatCurrency(emi)} / month</strong>
            </div>
          )}
          <button type="submit" className="btn btn-primary">Create Account</button>
        </form>
      </Modal>
    </div>
  );
};

export default LoanAccounts;
