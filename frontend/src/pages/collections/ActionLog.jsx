import React, { useState } from 'react';
import { collectionsApi } from '../../api/collectionsApi';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { formatDateTime } from '../../utils/helpers';
import { toast } from 'react-toastify';

const ACTION_LABEL = {
  CALL: 'Phone Call',
  VISIT: 'Field Visit',
  EMAIL: 'Email',
  NOTICE: 'Legal Notice',
};

const ActionLog = () => {
  const [loanId, setLoanId] = useState('');
  const [actions, setActions] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadHistory = async () => {
    if (!loanId) {
      toast.error('Enter a Loan ID');
      return;
    }
    setLoading(true);
    setSearched(false);
    try {
      const data = await collectionsApi.getHistory(loanId);
      setActions(data || []);
    } catch (err) {
      // 404 means no history yet — not a real error
      setActions([]);
    } finally {
      setLoading(false);
      setSearched(true);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Collection Action Log</h1>
        <p className="page-subtitle">View all collection actions recorded against a loan</p>
      </div>

      <div className="card">
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Loan Account ID</label>
            <input
              type="number"
              className="form-control"
              placeholder="e.g. 2"
              value={loanId}
              onChange={(e) => setLoanId(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadHistory()}
            />
          </div>
          <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button className="btn btn-primary" onClick={loadHistory} disabled={loading}>
              {loading ? 'Loading...' : 'Load History'}
            </button>
          </div>
        </div>
      </div>

      {searched && actions.length === 0 && (
        <EmptyState icon="📞" title="No actions recorded" description={`No collection actions found for Loan ID ${loanId}.`} />
      )}

      {actions.length > 0 && (
        <div className="card">
          <h3 className="card-title">Action History — Loan ID {loanId}</h3>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Action ID</th>
                  <th>Date &amp; Time</th>
                  <th>Action Type</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {actions.map((a) => (
                  <tr key={a.actionId}>
                    <td>#{a.actionId}</td>
                    <td>{formatDateTime(a.actionDate)}</td>
                    <td>
                      <Badge status="Initiated" label={ACTION_LABEL[a.actionType] || a.actionType} />
                    </td>
                    <td>{a.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default ActionLog;
