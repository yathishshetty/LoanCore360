import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { applicationApi } from '../../api/applicationApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { toast } from 'react-toastify';

const Applications = () => {
  const navigate = useNavigate();
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const fetch = async () => {
    try {
      const data = await applicationApi.getAll(
        statusFilter ? { status: statusFilter } : {}
      );
      setApps(data || []);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch();
  }, [statusFilter]);

  const handleSubmit = async (id) => {
    try {
      await applicationApi.submit(id);
      toast.success('Application submitted for approval');
      fetch();
    } catch {
      // handled
    }
  };

  if (loading) return <Loader />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Loan Applications</h1>
          <p className="page-subtitle">View and manage all applications</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => navigate('/branch/new-application')}
        >
          + New Application
        </button>
      </div>

      <div className="card">
        <div className="form-group" style={{ maxWidth: 250 }}>
          <label className="form-label">Filter by Status</label>
          <select
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All</option>
            <option value="Draft">Draft</option>
            <option value="Submitted">Submitted</option>
            <option value="UnderReview">Under Review</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        {apps.length === 0 ? (
          <EmptyState icon="📋" title="No applications found" />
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
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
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
                      {a.status === 'Draft' && (
                        <button
                          className="btn btn-success btn-sm"
                          onClick={() => handleSubmit(a.applicationId)}
                        >
                          Submit
                        </button>
                      )}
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

export default Applications;
