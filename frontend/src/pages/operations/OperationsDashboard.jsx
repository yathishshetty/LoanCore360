import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { applicationApi } from '../../api/applicationApi';
import { analyticsApi } from '../../api/analyticsApi';
import StatCard from '../../components/common/StatCard';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import { formatCurrency, formatDate, formatStatusLabel } from '../../utils/helpers';
import { APPLICATION_STATUS } from '../../utils/constants';

const OperationsDashboard = () => {
  const navigate = useNavigate();
  const [approved, setApproved] = useState([]);
  const [portfolio, setPortfolio] = useState(null);
  const [npa, setNpa] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const [approvedResp, portfolioResp, npaResp] = await Promise.all([
          applicationApi.getByStatus(APPLICATION_STATUS.APPROVED).catch(() => []),
          analyticsApi.getPortfolio().catch(() => null),
          analyticsApi.getNpa().catch(() => null),
        ]);
        setApproved(approvedResp || []);
        setPortfolio(portfolioResp);
        setNpa(npaResp);
      } catch {
        // handled
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  if (loading) return <Loader />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Operations Dashboard</h1>
          <p className="page-subtitle">Loan accounts, disbursements & servicing</p>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          label="Total Loan Accounts"
          value={portfolio?.totalAccounts ?? portfolio?.accountCount ?? 0}
          icon="💼"
        />
        <StatCard
          label="Active Loans"
          value={portfolio?.activeAccounts ?? portfolio?.activeLoans ?? 0}
          icon="✅"
          type="success"
        />
        <StatCard
          label="Total Disbursed"
          value={formatCurrency(portfolio?.totalDisbursed ?? portfolio?.disbursedAmount ?? 0)}
          icon="💸"
        />
        <StatCard
          label="NPA Accounts"
          value={npa?.npaCount ?? npa?.count ?? 0}
          icon="⚠️"
          type="danger"
        />
      </div>

      <div className="card">
        <div className="flex-between mb-4">
          <h3 className="card-title">Approved Applications (ready for account creation)</h3>
          <button className="btn btn-outline btn-sm" onClick={() => navigate('/operations/accounts')}>
            View All
          </button>
        </div>
        {approved.length === 0 ? (
          <p className="text-muted">No approved applications</p>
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
                {approved.slice(0, 8).map((a) => (
                  <tr key={a.applicationId}>
                    <td>#{a.applicationId}</td>
                    <td>{a.customerName || `#${a.customerId}`}</td>
                    <td>{formatCurrency(a.requestedAmount)}</td>
                    <td>{a.tenureMonths} mo</td>
                    <td>{formatDate(a.applicationDate)}</td>
                    <td><Badge status={a.status} label={formatStatusLabel(a.status)} /></td>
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

export default OperationsDashboard;
