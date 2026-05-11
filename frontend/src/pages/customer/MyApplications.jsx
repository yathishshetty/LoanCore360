import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { applicationApi } from '../../api/applicationApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import CustomerSetup from '../../components/common/CustomerSetup';
import { formatCurrency, formatDate, formatStatusLabel } from '../../utils/helpers';
import { APPLICATION_STATUS } from '../../utils/constants';
import { toast } from 'react-toastify';

const MyApplications = () => {
  const { customerId } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!customerId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await applicationApi.getByCustomer(customerId);
      setApplications(data || []);
    } catch {
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleSubmit = async (id) => {
    try {
      await applicationApi.submit(id);
      toast.success('Application submitted for review');
      fetchAll();
    } catch {
      // handled
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this draft application?')) return;
    try {
      await applicationApi.delete(id);
      toast.success('Application deleted');
      fetchAll();
    } catch {
      // handled
    }
  };

  if (!customerId) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">My Applications</h1></div>
        <CustomerSetup onComplete={fetchAll} />
      </div>
    );
  }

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
        <EmptyState icon="📋" title="No applications yet" message="Apply for a loan to get started" />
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
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app) => (
                <tr key={app.applicationId}>
                  <td><strong>#{app.applicationId}</strong></td>
                  <td>{app.productName || `#${app.productId}`}</td>
                  <td>{formatCurrency(app.requestedAmount)}</td>
                  <td>{app.tenureMonths} months</td>
                  <td>{formatDate(app.applicationDate)}</td>
                  <td><Badge status={app.status} label={formatStatusLabel(app.status)} /></td>
                  <td>
                    {app.status === APPLICATION_STATUS.DRAFT && (
                      <>
                        <button
                          className="btn btn-success btn-sm"
                          onClick={() => handleSubmit(app.applicationId)}
                        >
                          Submit
                        </button>{' '}
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(app.applicationId)}
                        >
                          Delete
                        </button>
                      </>
                    )}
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

export default MyApplications;
