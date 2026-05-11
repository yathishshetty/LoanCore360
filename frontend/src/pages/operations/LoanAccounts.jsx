import React, { useEffect, useState, useCallback } from 'react';
import { applicationApi } from '../../api/applicationApi';
import { loanAccountApi } from '../../api/loanAccountApi';
import { calculateEMI, formatCurrency } from '../../utils/helpers';
import { APPLICATION_STATUS, LOAN_STATUS } from '../../utils/constants';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { toast } from 'react-toastify';

const LoanAccounts = () => {
  const [approvedApps, setApprovedApps] = useState([]);
  const [accountsByApp, setAccountsByApp] = useState({});
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [lookupId, setLookupId] = useState('');
  const [lookupAccount, setLookupAccount] = useState(null);
  const [formData, setFormData] = useState({
    applicationId: '',
    sanctionedAmount: '',
    interestRate: '',
    tenureMonths: '',
    loanNumber: '',
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const apps = await applicationApi.getByStatus(APPLICATION_STATUS.APPROVED).catch(() => []);
      setApprovedApps(apps || []);
      const map = {};
      await Promise.all(
        (apps || []).map(async (a) => {
          try {
            const acc = await loanAccountApi.getById(a.applicationId);
            if (acc) map[a.applicationId] = acc;
          } catch {
            // not yet created
          }
        })
      );
      setAccountsByApp(map);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const emi = calculateEMI(
    parseFloat(formData.sanctionedAmount),
    parseFloat(formData.interestRate),
    parseInt(formData.tenureMonths, 10)
  );

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      // LoanAccountDTO fields
      await loanAccountApi.create({
        applicationId: parseInt(formData.applicationId, 10),
        loanNumber: formData.loanNumber || null,
        sanctionedAmount: parseFloat(formData.sanctionedAmount),
        interestRate: parseFloat(formData.interestRate),
        tenureMonths: parseInt(formData.tenureMonths, 10),
        emiAmount: emi,
      });
      toast.success('Loan account created');
      setShowCreate(false);
      fetchData();
    } catch {
      // handled
    }
  };

  const handleStatus = async (id, status) => {
    try {
      await loanAccountApi.updateStatus(id, status);
      toast.success(`Status updated to ${status}`);
      fetchData();
    } catch {
      // handled
    }
  };

  const lookupOne = async () => {
    if (!lookupId) return;
    try {
      const acc = await loanAccountApi.getById(lookupId);
      setLookupAccount(acc);
    } catch {
      setLookupAccount(null);
      toast.error('Loan account not found');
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

      <div className="card">
        <h3 className="card-title">Lookup by Loan Account ID</h3>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Loan Account ID</label>
            <input
              type="number"
              className="form-control"
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button className="btn btn-outline" onClick={lookupOne}>Lookup</button>
          </div>
        </div>
        {lookupAccount && (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Loan No.</th>
                  <th>Application</th>
                  <th>Sanctioned</th>
                  <th>Rate</th>
                  <th>Tenure</th>
                  <th>EMI</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>#{lookupAccount.loanAccountId}</td>
                  <td>{lookupAccount.loanNumber || '—'}</td>
                  <td>#{lookupAccount.applicationId}</td>
                  <td>{formatCurrency(lookupAccount.sanctionedAmount)}</td>
                  <td>{lookupAccount.interestRate}%</td>
                  <td>{lookupAccount.tenureMonths} mo</td>
                  <td>{formatCurrency(lookupAccount.emiAmount)}</td>
                  <td><Badge status={lookupAccount.status} /></td>
                  <td>
                    {lookupAccount.status !== LOAN_STATUS.CLOSED && (
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleStatus(lookupAccount.loanAccountId, LOAN_STATUS.CLOSED)}
                      >
                        Close
                      </button>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <h3 className="card-title">Approved Applications</h3>
        {approvedApps.length === 0 ? (
          <EmptyState icon="📋" title="No approved applications" />
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>App ID</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Tenure</th>
                  <th>Loan Account</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {approvedApps.map((a) => {
                  const acc = accountsByApp[a.applicationId];
                  return (
                    <tr key={a.applicationId}>
                      <td>#{a.applicationId}</td>
                      <td>{a.customerName || `#${a.customerId}`}</td>
                      <td>{formatCurrency(a.requestedAmount)}</td>
                      <td>{a.tenureMonths} mo</td>
                      <td>{acc ? `#${acc.loanAccountId}` : '—'}</td>
                      <td>
                        {acc ? <Badge status={acc.status} /> : (
                          <button
                            className="btn btn-success btn-sm"
                            onClick={() => {
                              setFormData({
                                applicationId: String(a.applicationId),
                                sanctionedAmount: String(a.requestedAmount),
                                interestRate: '',
                                tenureMonths: String(a.tenureMonths),
                                loanNumber: '',
                              });
                              setShowCreate(true);
                            }}
                          >
                            Create Account
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        title="Create Loan Account"
      >
        <form onSubmit={handleCreate}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Application ID *</label>
              <input
                type="number"
                className="form-control"
                value={formData.applicationId}
                onChange={(e) => setFormData({ ...formData, applicationId: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Loan Number</label>
              <input
                type="text"
                className="form-control"
                value={formData.loanNumber}
                onChange={(e) => setFormData({ ...formData, loanNumber: e.target.value })}
                placeholder="(optional)"
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Sanctioned Amount *</label>
              <input
                type="number"
                step="0.01"
                className="form-control"
                value={formData.sanctionedAmount}
                onChange={(e) => setFormData({ ...formData, sanctionedAmount: e.target.value })}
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
                onChange={(e) => setFormData({ ...formData, interestRate: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Tenure (Months) *</label>
            <input
              type="number"
              className="form-control"
              value={formData.tenureMonths}
              onChange={(e) => setFormData({ ...formData, tenureMonths: e.target.value })}
              required
            />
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
