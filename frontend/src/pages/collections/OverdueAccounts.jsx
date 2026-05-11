import React, { useState } from 'react';
import { collectionsApi } from '../../api/collectionsApi';
import { scheduleApi } from '../../api/repaymentApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { ACTION_TYPES } from '../../utils/constants';
import { toast } from 'react-toastify';

const OverdueAccounts = () => {
  const [loanAccountId, setLoanAccountId] = useState('');
  const [delinquency, setDelinquency] = useState(null);
  const [overdueSchedule, setOverdueSchedule] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAction, setShowAction] = useState(false);
  const [formData, setFormData] = useState({
    actionType: 'Call',
    notes: '',
  });

  const lookup = async () => {
    if (!loanAccountId) {
      toast.error('Enter a loan account ID');
      return;
    }
    setLoading(true);
    try {
      // Force-refresh DPD/bucket from servicing data
      const d = await collectionsApi.syncStatus(loanAccountId);
      setDelinquency(d);
      try {
        const sched = await scheduleApi.getByLoanStatus(loanAccountId, 'OVERDUE');
        setOverdueSchedule(sched || []);
      } catch {
        setOverdueSchedule([]);
      }
    } catch {
      setDelinquency(null);
      setOverdueSchedule([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (e) => {
    e.preventDefault();
    try {
      // CollectionActionRequest fields
      await collectionsApi.recordAction({
        loanAccountId: parseInt(loanAccountId, 10),
        actionType: formData.actionType,
        notes: formData.notes,
      });
      toast.success('Action recorded');
      setShowAction(false);
      setFormData({ actionType: 'Call', notes: '' });
    } catch {
      // handled
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Overdue Accounts</h1>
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
            <button className="btn btn-primary" onClick={lookup} disabled={loading}>
              {loading ? 'Syncing...' : 'Sync & Lookup'}
            </button>
          </div>
        </div>
      </div>

      {loading && <Loader />}

      {delinquency && (
        <div className="card">
          <div className="flex-between mb-4">
            <h3 className="card-title">Delinquency — Loan #{delinquency.loanId || loanAccountId}</h3>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => setShowAction(true)}
            >
              Record Action
            </button>
          </div>
          <div className="form-row">
            <div>
              <p className="text-muted" style={{ fontSize: 12 }}>DPD (Days Past Due)</p>
              <p><strong>{delinquency.dpd ?? delinquency.daysPastDue ?? 0}</strong></p>
            </div>
            <div>
              <p className="text-muted" style={{ fontSize: 12 }}>Bucket</p>
              <p><Badge status={delinquency.bucket === '90+' ? 'NPA' : delinquency.bucket} label={delinquency.bucket} /></p>
            </div>
            <div>
              <p className="text-muted" style={{ fontSize: 12 }}>Status</p>
              <p><Badge status={delinquency.status} /></p>
            </div>
          </div>
        </div>
      )}

      {overdueSchedule.length > 0 && (
        <div className="card">
          <h3 className="card-title">Overdue Installments</h3>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Due Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {overdueSchedule.map((s) => (
                  <tr key={s.scheduleId}>
                    <td>{s.installmentNumber || s.installmentNo}</td>
                    <td>{formatDate(s.dueDate)}</td>
                    <td>{formatCurrency(s.amount || s.totalDue)}</td>
                    <td><Badge status={s.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && delinquency === null && loanAccountId && (
        <EmptyState icon="✅" title="No delinquency data" />
      )}

      <Modal
        isOpen={showAction}
        onClose={() => setShowAction(false)}
        title={`Record Collection Action — Loan #${loanAccountId}`}
      >
        <form onSubmit={handleAction}>
          <div className="form-group">
            <label className="form-label">Action Type *</label>
            <select
              className="form-control"
              value={formData.actionType}
              onChange={(e) => setFormData({ ...formData, actionType: e.target.value })}
            >
              {ACTION_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Notes *</label>
            <textarea
              className="form-control"
              rows="4"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Describe the conversation/action taken..."
              required
            />
          </div>
          <button type="submit" className="btn btn-primary">Save Action</button>
        </form>
      </Modal>
    </div>
  );
};

export default OverdueAccounts;
