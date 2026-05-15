import React, { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { applicationApi } from '../../api/applicationApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { formatCurrency, formatDate, formatStatusLabel } from '../../utils/helpers';
import { APPLICATION_STATUS } from '../../utils/constants';

const DecisionHistory = () => {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const [approved, rejected] = await Promise.all([
          applicationApi.getByStatus(APPLICATION_STATUS.APPROVED).catch(() => []),
          applicationApi.getByStatus(APPLICATION_STATUS.REJECTED).catch(() => []),
        ]);
        setApps([...(approved || []), ...(rejected || [])]);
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
        <h1 className="page-title">Decision History</h1>
      </div>

      {apps.length === 0 ? (
        <EmptyState icon={<BookOpen size={28} strokeWidth={1.6} />} title="No decisions yet" />
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>App ID</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>Applied</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {apps.map((a) => (
                <tr key={a.applicationId}>
                  <td>#{a.applicationId}</td>
                  <td>{a.customerName || `#${a.customerId}`}</td>
                  <td>{formatCurrency(a.requestedAmount)}</td>
                  <td>{formatDate(a.applicationDate)}</td>
                  <td><Badge status={a.status} label={formatStatusLabel(a.status)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default DecisionHistory;
