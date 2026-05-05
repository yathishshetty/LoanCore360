import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { loanAccountApi } from '../../api/loanAccountApi';
import { applicationApi } from '../../api/applicationApi';
import StatCard from '../../components/common/StatCard';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import { formatCurrency, formatDate } from '../../utils/helpers';

const CustomerDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loans, setLoans] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const [loansData, appsData] = await Promise.all([
          loanAccountApi.getByCustomer(user.id),
          applicationApi.getByCustomer(user.id),
        ]);
        setLoans(loansData || []);
        setApplications(appsData || []);
      } catch {
        // handled
      } finally {
        setLoading(false);
      }
    };
    if (user?.id) fetch();
  }, [user]);

  if (loading) return <Loader />;

  const activeLoans = loans.filter((l) => l.status === 'Active').length;
  const totalOutstanding = loans.reduce(
    (sum, l) => sum + (l.outstandingAmount || 0),
    0
  );
  const totalSanctioned = loans.reduce(
    (sum, l) => sum + (l.sanctionedAmount || 0),
    0
  );
  const pendingApps = applications.filter(
    (a) => a.status !== 'Approved' && a.status !== 'Rejected'
  ).length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Dashboard</h1>
          <p className="page-subtitle">Manage your loans and applications</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => navigate('/customer/apply')}
        >
          + Apply for New Loan
        </button>
      </div>

      <div className="stats-grid">
        <StatCard label="Active Loans" value={activeLoans} icon="💰" type="success" />
        <StatCard
          label="Total Sanctioned"
          value={formatCurrency(totalSanctioned)}
          icon="🏦"
        />
        <StatCard
          label="Outstanding"
          value={formatCurrency(totalOutstanding)}
          icon="📊"
          type="warning"
        />
        <StatCard label="Pending Applications" value={pendingApps} icon="⏳" />
      </div>

      <div className="card">
        <div className="flex-between mb-4">
          <h3 className="card-title">My Loan Accounts</h3>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => navigate('/customer/loans')}
          >
            View All
          </button>
        </div>
        {loans.length === 0 ? (
          <p className="text-muted">No active loans</p>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Loan No.</th>
                  <th>Sanctioned</th>
                  <th>EMI</th>
                  <th>Tenure</th>
                  <th>Start Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loans.slice(0, 5).map((loan) => (
                  <tr key={loan.loanAccountId}>
                    <td><strong>{loan.loanNumber}</strong></td>
                    <td>{formatCurrency(loan.sanctionedAmount)}</td>
                    <td>{formatCurrency(loan.emiAmount)}</td>
                    <td>{loan.tenureMonths} months</td>
                    <td>{formatDate(loan.startDate)}</td>
                    <td><Badge status={loan.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <h3 className="card-title">Recent Applications</h3>
        {applications.length === 0 ? (
          <p className="text-muted">No applications yet</p>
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
                    <td><Badge status={app.status} /></td>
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
