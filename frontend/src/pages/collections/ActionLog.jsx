import React, { useState } from 'react';
import { collectionsApi } from '../../api/collectionsApi';
import EmptyState from '../../components/common/EmptyState';
import { formatDateTime } from '../../utils/helpers';
import { ACTION_TYPES } from '../../utils/constants';
import { toast } from 'react-toastify';

const ActionLog = () => {
  const [loanId, setLoanId] = useState('');
  const [actions, setActions] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadActions = async () => {
    if (!loanId) {
      toast.error('Enter a loan account ID');
      return;
    }
    setLoading(true);
    try {
      const data = await collectionsApi.getHistory(loanId);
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
              value={loanId}
              onChange={(e) => setLoanId(e.target.value)}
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
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {actions.map((a) => (
                  <tr key={a.id || a.actionId}>
                    <td>#{a.id || a.actionId}</td>
                    <td>{formatDateTime(a.actionDate || a.timestamp)}</td>
                    <td>
                      {ACTION_TYPES.includes(a.actionType || a.action)
                        ? a.actionType || a.action
                        : a.actionType || a.action || '-'}
                    </td>
                    <td>{a.remarks || a.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        loanId && !loading && <EmptyState icon="📞" title="No actions recorded" />
      )}
    </div>
  );
};

export default ActionLog;
