import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { applicationApi } from '../../api/applicationApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { formatCurrency, formatDate } from '../../utils/helpers';

const MyApplications = () => {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const data = await applicationApi.getByCustomer(user.id);
        setApplications(data || []);
      } catch {
        // handled
      } finally {
        setLoading(false);
      }
    };
    if (user?.id) fetch();
  }, [user]);

  if (loading) return <Loader />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Applications</h1>
          <p className="page-subtitle">Track all your loan applications</p>
        </div>
      </div>

      {applications.length === 0 ? (
        <EmptyState
          icon="📋"
          title="No applications yet"
          message="Apply for a loan to get started"
        />
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Application ID</th>
                <th>Product</th>
                <th>Amount</th>
                <th>Tenure</th>
                <th>Applied On</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app) => (
                <tr key={app.applicationId}>
                  <td><strong>#{app.applicationId}</strong></td>
                  <td>{app.productName || '-'}</td>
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
  );
};

export default MyApplications;
