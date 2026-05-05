import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { applicationApi } from '../../api/applicationApi';
import { customerApi } from '../../api/customerApi';
import StatCard from '../../components/common/StatCard';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import { formatCurrency, formatDate } from '../../utils/helpers';

const BranchDashboard = () => {
  const navigate = useNavigate();
  const [apps, setApps] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const [a, c] = await Promise.all([
          applicationApi.getAll(),
          customerApi.getAll(),
        ]);
        setApps(a || []);
        setCustomers(c || []);
      } catch {
        // handled
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  if (loading) return <Loader />;

  const draftCount = apps.filter((a) => a.status === 'Draft').length;
  const submittedCount = apps.filter((a) => a.status === 'Submitted').length;
  const approvedCount = apps.filter((a) => a.status === 'Approved').length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Branch Dashboard</h1>
          <p className="page-subtitle">Manage applications and customers</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => navigate('/branch/new-application')}
        >
          + New Application
        </button>
      </div>

      <div className="stats-grid">
        <StatCard label="Total Customers" value={customers.length} icon="👥" />
        <StatCard label="Draft Applications" value={draftCount} icon="📝" />
        <StatCard label="Submitted" value={submittedCount} icon="📤" type="warning" />
        <StatCard label="Approved" value={approvedCount} icon="✅" type="success" />
      </div>

      <div className="card">
        <div className="flex-between mb-4">
          <h3 className="card-title">Recent Applications</h3>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => navigate('/branch/applications')}
          >
            View All
          </button>
        </div>
        {apps.length === 0 ? (
          <p className="text-muted">No applications yet</p>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>App ID</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Tenure</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {apps.slice(0, 8).map((a) => (
                  <tr key={a.applicationId}>
                    <td>#{a.applicationId}</td>
                    <td>{a.customerName || '-'}</td>
                    <td>{formatCurrency(a.requestedAmount)}</td>
                    <td>{a.tenureMonths} mo</td>
                    <td>{formatDate(a.applicationDate)}</td>
                    <td><Badge status={a.status} /></td>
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

export default BranchDashboard;
