import React, { useEffect, useState } from 'react';
import { CheckCircle2, Check } from 'lucide-react';
import { collectionsApi } from '../../api/collectionsApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatCurrency } from '../../utils/helpers';
import { toast } from 'react-toastify';

const OverdueAccounts = () => {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bucketFilter, setBucketFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [showAction, setShowAction] = useState(false);
  const [formData, setFormData] = useState({
    actionType: 'CALL',
    notes: '',
  });

  const fetch = async () => {
    try {
      const data = await collectionsApi.getOverdueAccounts();
      setAccounts(Array.isArray(data) ? data : (data?.content || data?.accounts || []));
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch();
  }, []);

  const handleAction = async (e) => {
    e.preventDefault();
    try {
      await collectionsApi.recordAction(selected.loanId, {
        ...formData,
        actionDate: new Date().toISOString(),
      });
      toast.success('Action recorded');
      setShowAction(false);
      setFormData({ actionType: 'CALL', notes: '' });
      fetch();
    } catch {
      // handled
    }
  };

  const handleResolve = async (loanId) => {
    if (!window.confirm(
      `Mark loan #${loanId} as resolved? This clears the delinquency record and returns the account to current.`
    )) {
      return;
    }
    try {
      await collectionsApi.resolve(loanId);
      toast.success(`Loan #${loanId} marked resolved.`);
      fetch();
    } catch {
      // handled
    }
  };

  if (loading) return <Loader />;

  const filtered = bucketFilter
    ? accounts.filter((a) => a.currentBucket === bucketFilter)
    : accounts;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Overdue Accounts</h1>
      </div>

      <div className="card">
        <div className="form-group" style={{ maxWidth: 250 }}>
          <label className="form-label">Filter by Bucket</label>
          <select
            className="form-control"
            value={bucketFilter}
            onChange={(e) => setBucketFilter(e.target.value)}
          >
            <option value="">All Buckets</option>
            <option value="0-30">0-30 Days</option>
            <option value="31-60">31-60 Days</option>
            <option value="61-90">61-90 Days</option>
            <option value="90+">90+ Days (NPA)</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon={<CheckCircle2 size={28} strokeWidth={1.6} />} title="No overdue accounts" />
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Loan No.</th>
                  <th>Customer</th>
                  <th>DPD</th>
                  <th>Bucket</th>
                  <th>Overdue</th>
                  <th>Contact</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a.loanId}>
                    <td><strong>LN-{a.loanId}</strong></td>
                    <td>{a.customerName || '-'}</td>
                    <td>{a.dpd}</td>
                    <td>
                      <Badge
                        status={a.currentBucket === '90+' ? 'NPA' : 'Overdue'}
                        label={a.currentBucket}
                      />
                    </td>
                    <td>{formatCurrency(a.overdueAmount || 0)}</td>
                    <td>-</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            setSelected(a);
                            setShowAction(true);
                          }}
                        >
                          Record Action
                        </button>
                        <button
                          className="btn btn-success btn-sm"
                          onClick={() => handleResolve(a.loanId)}
                          title="Mark this delinquency resolved (customer caught up)"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <Check size={14} strokeWidth={2.2} />
                          Resolve
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={showAction}
        onClose={() => setShowAction(false)}
        title={`Record Collection Action - LN-${selected?.loanId}`}
      >
        <form onSubmit={handleAction}>
          <div className="form-group">
            <label className="form-label">Action Type *</label>
            <select
              className="form-control"
              value={formData.actionType}
              onChange={(e) => setFormData({ ...formData, actionType: e.target.value })}
            >
              <option value="CALL">Phone Call</option>
              <option value="VISIT">Field Visit</option>
              <option value="EMAIL">Email</option>
              <option value="NOTICE">Legal Notice</option>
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
