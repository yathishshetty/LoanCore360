import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { applicationApi } from '../../api/applicationApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { formatCurrency, formatDate, formatStatusLabel } from '../../utils/helpers';
import { APPLICATION_STATUS } from '../../utils/constants';

const PendingApprovals = () => {
  const navigate = useNavigate();
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        // Only UNDER_REVIEW belongs in the approver's queue. Applications
        // returned by the approver flip back to SUBMITTED and are owned by
        // the branch officer until they're pushed forward again - so they
        // must NOT appear here.
        const data = await applicationApi.getByStatus(APPLICATION_STATUS.UNDER_REVIEW);
        setApps(Array.isArray(data) ? data : (data?.content || []));
      } catch {
        setApps([]);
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
        <EmptyState icon={<CheckCircle2 size={28} strokeWidth={1.6} />} title="All caught up!" message="No pending approvals" />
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
                  <td><strong>{a.customerName || `#${a.customerId}`}</strong></td>
                  <td>{a.productName || `#${a.productId}`}</td>
                  <td>{formatCurrency(a.requestedAmount)}</td>
                  <td>{a.tenureMonths} mo</td>
                  <td>{formatDate(a.applicationDate)}</td>
                  <td><Badge status={a.status} label={formatStatusLabel(a.status)} /></td>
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
