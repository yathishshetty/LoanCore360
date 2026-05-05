import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { approvalApi } from '../../api/approvalApi';
import StatCard from '../../components/common/StatCard';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import { formatCurrency, formatDate } from '../../utils/helpers';

const ApproverDashboard = () => {
  const navigate = useNavigate();
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const data = await approvalApi.getPendingApplications();
        setPending(data || []);
      } catch {
        // handled
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  if (loading) return <Loader />;

  const totalAmount = pending.reduce((sum, p) => sum + (p.requestedAmount || 0), 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Approver Dashboard</h1>
          <p className="page-subtitle">Review and approve loan applications</p>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          label="Pending Approvals"
          value={pending.length}
          icon="⏳"
          type="warning"
        />
        <StatCard
          label="Total Amount Pending"
          value={formatCurrency(totalAmount)}
          icon="💰"
        />
        <StatCard
          label="High Value (>10L)"
          value={pending.filter((p) => p.requestedAmount > 1000000).length}
          icon="💎"
          type="danger"
        />
      </div>

      <div className="card">
        <div className="flex-between mb-4">
          <h3 className="card-title">Pending Applications</h3>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => navigate('/approver/pending')}
          >
            View All
          </button>
        </div>
        {pending.length === 0 ? (
          <p className="text-muted">No pending applications 🎉</p>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>App ID</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Tenure</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pending.slice(0, 8).map((a) => (
                  <tr key={a.applicationId}>
                    <td>#{a.applicationId}</td>
                    <td><strong>{a.customerName || '-'}</strong></td>
                    <td>{formatCurrency(a.requestedAmount)}</td>
                    <td>{a.tenureMonths} mo</td>
                    <td>{formatDate(a.applicationDate)}</td>
                    <td><Badge status={a.status} /></td>
                    <td>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => navigate(`/approver/appraisal?id=${a.applicationId}`)}
                      >
                        Review
                      </button>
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

export default ApproverDashboard;
