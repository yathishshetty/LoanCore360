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
        // TODO[design]: ideally resolve customerId from logged-in user.userId via
        // GET /api/v1/customers?userId=... once the backend exposes that filter.
        // For now, the local demo uses the seed customer (customerId=1).
        const customerId = 1;
        const data = await applicationApi.getByCustomer(customerId);
        // Backend can return a plain array (List<>) or a Page<> wrapper depending on
        // the endpoint. Handle both safely.
        const list = Array.isArray(data) ? data : (data?.content || []);
        setApplications(list);
      } catch {
        // handled by axios interceptor
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [user]);

  if (loading) return <Loader />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Applications</h1>
          <p className="page-subtitle">
            Track all your loan applications. New requests stay in{' '}
            <strong>Draft</strong> until a branch officer reviews them and
            collects your KYC documents — that's normal.
          </p>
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
