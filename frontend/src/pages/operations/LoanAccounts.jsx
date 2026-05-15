import React, { useEffect, useState } from 'react';
import { Briefcase } from 'lucide-react';
import { loanAccountApi } from '../../api/loanAccountApi';
import { applicationApi } from '../../api/applicationApi';
import { productApi } from '../../api/productApi';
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
      // loanAccountApi.getAll() is stubbed (the backend has no list endpoint
      // for loan accounts yet - we documented this earlier). Swallow the
      // rejection so the rest of the page renders. The accounts table just
      // stays empty until that backend endpoint exists.
      const [l, a] = await Promise.all([
        loanAccountApi.getAll().catch(() => []),
        // Backend expects /api/v1/applications/status/APPROVED, not ?status=Approved.
        applicationApi.getByStatus('APPROVED').catch(() => []),
      ]);
      setLoans(Array.isArray(l) ? l : (l?.content || []));
      setApprovedApps(Array.isArray(a) ? a : (a?.content || []));
    } catch {
      // handled by axios interceptor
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
        <EmptyState icon={<Briefcase size={28} strokeWidth={1.6} />} title="No loan accounts yet" />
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
          <div
            style={{
              background: '#eff6ff',
              border: '1px solid #93c5fd',
              padding: 10,
              borderRadius: 6,
              marginBottom: 14,
              fontSize: 13,
              color: '#1e3a8a',
            }}
          >
            Loan terms (amount, rate, tenure) were finalized at approval and
            cannot be changed here. Your only decision is the{' '}
            <strong>start date</strong>; clicking Create Account books the
            loan with the approved terms.
          </div>
          <div className="form-group">
            <label className="form-label">Approved Application *</label>
            <select
              className="form-control"
              value={formData.applicationId}
              onChange={async (e) => {
                const app = approvedApps.find(
                  (a) => a.applicationId === parseInt(e.target.value)
                );
                // Pre-fill from the application
                setFormData((d) => ({
                  ...d,
                  applicationId: e.target.value,
                  sanctionedAmount: app?.requestedAmount?.toString() || '',
                  tenureMonths: app?.tenureMonths?.toString() || '',
                  interestRate: '', // clear while we fetch the real rate
                }));
                // Look up the product's currently-active interest rule.
                // Operations cannot change the rate - it comes from product config.
                if (app?.productId) {
                  try {
                    const rules = await productApi.getInterestRules(app.productId);
                    const list = Array.isArray(rules) ? rules : (rules?.content || []);
                    const active = list.find((r) => !r.effectiveTo) || list[0];
                    if (active?.rate != null) {
                      setFormData((d) => ({ ...d, interestRate: String(active.rate) }));
                    }
                  } catch {
                    // non-fatal - user will see empty rate and the read-only field
                    // tells them it'll be set from product config
                  }
                }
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
              <label className="form-label">Sanctioned Amount</label>
              <input
                type="number"
                className="form-control"
                value={formData.sanctionedAmount}
                readOnly
                disabled
                title="Sanctioned at approval - inherited from the application"
                style={{ background: '#f3f4f6', cursor: 'not-allowed' }}
              />
              <small className="text-muted" style={{ fontSize: 12 }}>
                Inherited from approved application
              </small>
            </div>
            <div className="form-group">
              <label className="form-label">Interest Rate (%)</label>
              <input
                type="number"
                step="0.01"
                className="form-control"
                value={formData.interestRate}
                readOnly
                disabled
                title="Rate is determined by the product's active interest rule"
                style={{ background: '#f3f4f6', cursor: 'not-allowed' }}
              />
              <small className="text-muted" style={{ fontSize: 12 }}>
                Set automatically from the loan product's active rate
              </small>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Tenure (Months)</label>
              <input
                type="number"
                className="form-control"
                value={formData.tenureMonths}
                readOnly
                disabled
                title="Tenure was agreed at approval"
                style={{ background: '#f3f4f6', cursor: 'not-allowed' }}
              />
              <small className="text-muted" style={{ fontSize: 12 }}>
                Inherited from approved application
              </small>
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
