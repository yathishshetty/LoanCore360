import React, { useState } from 'react';
import { auditApi } from '../../api/userApi';
import EmptyState from '../../components/common/EmptyState';
import { formatDateTime } from '../../utils/helpers';
import { toast } from 'react-toastify';

const AuditLogs = () => {
  const [searchType, setSearchType] = useState('user');
  const [query, setQuery] = useState('');
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  const search = async () => {
    if (!query) {
      toast.error('Enter a value to search');
      return;
    }
    setLoading(true);
    try {
      const data = searchType === 'user'
        ? await auditApi.getByUser(query)
        : await auditApi.getByAction(query);
      setLogs(data || []);
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
      </div>

      <div className="card">
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Search By</label>
            <select
              className="form-control"
              value={searchType}
              onChange={(e) => {
                setSearchType(e.target.value);
                setLogs([]);
                setQuery('');
              }}
            >
              <option value="user">User ID</option>
              <option value="action">Action</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Value</label>
            <input
              type={searchType === 'user' ? 'number' : 'text'}
              className="form-control"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchType === 'user' ? 'User ID' : 'e.g. CREATE_LOAN_APPLICATION'}
            />
          </div>
          <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button className="btn btn-primary" onClick={search} disabled={loading}>
              {loading ? 'Searching...' : 'Search'}
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">Audit Log Results</h3>
        {logs.length === 0 ? (
          <EmptyState icon="🔍" title="No results" message="Run a search to see audit logs." />
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Timestamp</th>
                  <th>User</th>
                  <th>Action</th>
                  <th>Resource</th>
                  <th>Metadata</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.auditId || l.id}>
                    <td>#{l.auditId || l.id}</td>
                    <td>{formatDateTime(l.timestamp)}</td>
                    <td>#{l.userId}</td>
                    <td><strong>{l.action}</strong></td>
                    <td>{l.resource || '-'}</td>
                    <td style={{ maxWidth: 360, fontSize: 12 }}>
                      {typeof l.metadata === 'object'
                        ? JSON.stringify(l.metadata)
                        : l.metadata || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuditLogs;
