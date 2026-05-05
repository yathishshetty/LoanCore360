import React, { useState } from 'react';
import { collectionsApi } from '../../api/collectionsApi';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { formatDateTime } from '../../utils/helpers';
import { toast } from 'react-toastify';

const ActionLog = () => {
  const [loanAccountId, setLoanAccountId] = useState('');
  const [actions, setActions] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadActions = async () => {
    if (!loanAccountId) {
      toast.error('Enter a loan account ID');
      return;
    }
    setLoading(true);
    try {
      const data = await collectionsApi.getActions(loanAccountId);
      setActions(data || []);
    } catch {
      setActions([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Collection Action Log</h1>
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
            <button className="btn btn-primary" onClick={loadActions} disabled={loading}>
              {loading ? 'Loading...' : 'Load Actions'}
            </button>
          </div>
        </div>
      </div>

      {actions.length > 0 ? (
        <div className="card">
          <h3 className="card-title">Action History</h3>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Action ID</th>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Notes</th>
                  <th>By</th>
                </tr>
              </thead>
              <tbody>
                {actions.map((a) => (
                  <tr key={a.actionId}>
                    <td>#{a.actionId}</td>
                    <td>{formatDateTime(a.actionDate)}</td>
                    <td><Badge status="Initiated" label={a.actionType} /></td>
                    <td>{a.notes}</td>
                    <td>{a.officerName || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        loanAccountId && !loading && (
          <EmptyState icon="📞" title="No actions recorded" />
        )
      )}
    </div>
  );
};

export default ActionLog;
