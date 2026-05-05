import React, { useEffect, useState } from 'react';
import { userApi } from '../../api/reportsApi';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import { formatDateTime } from '../../utils/helpers';

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        const data = await userApi.getAuditLogs();
        setLogs(data || []);
      } catch {
        // handled
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  if (loading) return <Loader />;

  const filtered = logs.filter(
    (l) =>
      l.action?.toLowerCase().includes(search.toLowerCase()) ||
      l.userName?.toLowerCase().includes(search.toLowerCase()) ||
      l.resource?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Logs</h1>
      </div>

      <div className="card">
        <input
          type="text"
          className="form-control"
          placeholder="Search by action, user, or resource..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ marginBottom: 16 }}
        />

        {filtered.length === 0 ? (
          <EmptyState icon="🔍" title="No audit logs" />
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
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l.auditId}>
                    <td>#{l.auditId}</td>
                    <td>{formatDateTime(l.timestamp)}</td>
                    <td><strong>{l.userName || `User #${l.userId}`}</strong></td>
                    <td>{l.action}</td>
                    <td>{l.resource}</td>
                    <td style={{ maxWidth: 300, fontSize: 12 }}>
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
