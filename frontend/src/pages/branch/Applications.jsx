import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { applicationApi } from '../../api/applicationApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { formatCurrency, formatDate, formatStatusLabel } from '../../utils/helpers';
import { APPLICATION_STATUS, APPLICATION_STATUS_OPTIONS } from '../../utils/constants';
import { toast } from 'react-toastify';

const Applications = () => {
  const navigate = useNavigate();
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const data = statusFilter
        ? await applicationApi.getByStatus(statusFilter)
        : await applicationApi.getAll();
      setApps(data || []);
    } catch {
      setApps([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleSubmit = async (id) => {
    try {
      await applicationApi.submit(id);
      toast.success('Application submitted for approval');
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
        <div className="form-group" style={{ maxWidth: 280 }}>
          <label className="form-label">Filter by Status</label>
          <select
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All</option>
            {APPLICATION_STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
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
                    <td><strong>{a.customerName || `#${a.customerId}`}</strong></td>
                    <td>{a.productName || `#${a.productId}`}</td>
                    <td>{formatCurrency(a.requestedAmount)}</td>
                    <td>{a.tenureMonths} mo</td>
                    <td>{formatDate(a.applicationDate)}</td>
                    <td><Badge status={a.status} label={formatStatusLabel(a.status)} /></td>
                    <td>
                      {a.status === APPLICATION_STATUS.DRAFT && (
                        <>
                          <button
                            className="btn btn-success btn-sm"
                            onClick={() => handleSubmit(a.applicationId)}
                          >
                            Submit
                          </button>{' '}
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(a.applicationId)}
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
    </div>
  );
};

export default Applications;
