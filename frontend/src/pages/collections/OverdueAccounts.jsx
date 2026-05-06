import React, { useEffect, useState } from 'react';
import { collectionsApi } from '../../api/collectionsApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatCurrency, formatDate } from '../../utils/helpers';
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
      setAccounts(data || []);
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
      await collectionsApi.recordAction({
        loanAccountId: selected.loanAccountId,
        actionType: formData.actionType,
        notes: formData.notes,
      });
      toast.success('Action recorded');
      setShowAction(false);
      setFormData({ actionType: 'CALL', notes: '' });
      fetch();
    } catch {
      // handled
    }
  };

  if (loading) return <Loader />;

  const filtered = bucketFilter
    ? accounts.filter((a) => a.bucket === bucketFilter)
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
          <EmptyState icon="✅" title="No overdue accounts" />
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
                  <tr key={a.delinquencyId}>
                    <td><strong>{a.loanNumber}</strong></td>
                    <td>{a.customerName || '-'}</td>
                    <td>{a.daysPastDue}</td>
                    <td>
                      <Badge
                        status={a.bucket === '90+' ? 'NPA' : 'Overdue'}
                        label={a.bucket}
                      />
                    </td>
                    <td>{formatCurrency(a.overdueAmount)}</td>
                    <td>{a.phone || '-'}</td>
                    <td>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          setSelected(a);
                          setShowAction(true);
                        }}
                      >
                        Record Action
                      </button>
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
        title={`Record Collection Action - ${selected?.loanNumber}`}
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
