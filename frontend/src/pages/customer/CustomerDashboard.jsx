import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { applicationApi } from '../../api/applicationApi';
import StatCard from '../../components/common/StatCard';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import CustomerSetup from '../../components/common/CustomerSetup';
import { formatCurrency, formatCurrencyCompact, formatDate, formatStatusLabel } from '../../utils/helpers';
import { APPLICATION_STATUS } from '../../utils/constants';

const CustomerDashboard = () => {
  const { customerId } = useAuth();
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!customerId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const apps = await applicationApi.getByCustomer(customerId);
      setApplications(apps || []);
    } catch {
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  if (!customerId) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">My Dashboard</h1>
        </div>
        <CustomerSetup onComplete={fetchAll} />
      </div>
    );
  }

  if (loading) return <Loader />;

  const draft = applications.filter((a) => a.status === APPLICATION_STATUS.DRAFT).length;
  const submitted = applications.filter(
    (a) => a.status === APPLICATION_STATUS.SUBMITTED || a.status === APPLICATION_STATUS.UNDER_REVIEW
  ).length;
  const approved = applications.filter((a) => a.status === APPLICATION_STATUS.APPROVED).length;
  const rejected = applications.filter((a) => a.status === APPLICATION_STATUS.REJECTED).length;
  const totalRequested = applications
    .filter((a) => a.status === APPLICATION_STATUS.APPROVED)
    .reduce((s, a) => s + Number(a.requestedAmount || 0), 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Dashboard</h1>
          <p className="page-subtitle">Manage your loan applications</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/customer/apply')}>
          + Apply for New Loan
        </button>
      </div>

      <div className="stats-grid">
        <StatCard label="Draft" value={draft} icon="📝" />
        <StatCard label="In Review" value={submitted} icon="⏳" type="warning" />
        <StatCard label="Approved" value={approved} icon="✅" type="success" />
        <StatCard
          label="Approved Loan Value"
          value={formatCurrencyCompact(totalRequested)}
          icon="💰"
        />
        <StatCard label="Rejected" value={rejected} icon="❌" type="danger" />
      </div>

      <div className="card">
        <div className="flex-between mb-4">
          <h3 className="card-title">Recent Applications</h3>
          <button className="btn btn-outline btn-sm" onClick={() => navigate('/customer/applications')}>
            View All
          </button>
        </div>
        {applications.length === 0 ? (
          <p className="text-muted">No applications yet — click "Apply for New Loan" to get started.</p>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Application ID</th>
                  <th>Amount</th>
                  <th>Tenure</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {applications.slice(0, 5).map((app) => (
                  <tr key={app.applicationId}>
                    <td>#{app.applicationId}</td>
                    <td>{formatCurrency(app.requestedAmount)}</td>
                    <td>{app.tenureMonths} months</td>
                    <td>{formatDate(app.applicationDate)}</td>
                    <td><Badge status={app.status} label={formatStatusLabel(app.status)} /></td>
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

export default CustomerDashboard;
