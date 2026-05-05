import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { approvalApi } from '../../api/approvalApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { formatCurrency, formatDate } from '../../utils/helpers';

const PendingApprovals = () => {
  const navigate = useNavigate();
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const data = await approvalApi.getPendingApplications();
        setApps(data || []);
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
        <h1 className="page-title">Pending Approvals</h1>
      </div>

      {apps.length === 0 ? (
        <EmptyState icon="✅" title="All caught up!" message="No pending approvals" />
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>App ID</th>
                <th>Customer</th>
                <th>Product</th>
                <th>Amount</th>
                <th>Tenure</th>
                <th>Submitted</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {apps.map((a) => (
                <tr key={a.applicationId}>
                  <td>#{a.applicationId}</td>
                  <td><strong>{a.customerName || '-'}</strong></td>
                  <td>{a.productName || '-'}</td>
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
  );
};

export default PendingApprovals;
