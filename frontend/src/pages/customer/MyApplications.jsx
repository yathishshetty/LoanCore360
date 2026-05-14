import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { applicationApi } from '../../api/applicationApi';
import { productApi } from '../../api/productApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { toast } from 'react-toastify';

const MyApplications = () => {
  const { customerId } = useAuth();
  const [applications, setApplications] = useState([]);
  // productId → name lookup. The backend's LoanApplicationResponse only
  // carries productId, so we fetch the product catalog once and join on the
  // client to show readable names instead of "-".
  const [productMap, setProductMap] = useState({});
  const [loading, setLoading] = useState(true);

  const fetchApps = useCallback(async () => {
    if (!customerId) {
      setApplications([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [data, prodData] = await Promise.all([
        applicationApi.getByCustomer(customerId),
        productApi.getAll().catch(() => []),
      ]);
      const list = Array.isArray(data) ? data : (data?.content || []);
      setApplications(list);

      const prodList = Array.isArray(prodData) ? prodData : (prodData?.content || []);
      const map = {};
      for (const p of prodList) {
        if (p?.productId != null) map[p.productId] = p.name;
      }
      setProductMap(map);
    } catch {
      // handled by axios interceptor
    } finally {
      setLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    fetchApps();
  }, [fetchApps]);

  const handleDelete = async (id) => {
    if (!window.confirm(`Delete draft application #${id}? This can't be undone.`)) {
      return;
    }
    try {
      await applicationApi.delete(id);
      toast.success('Application deleted');
      fetchApps();
    } catch (err) {
      // axios interceptor toasts most errors, but log anything it didn't so
      // bugs like "endpoint missing on client" don't fail silently again.
      console.error('Delete application failed:', err);
    }
  };

  if (loading) return <Loader />;

  if (!customerId) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">My Applications</h1>
        </div>
        <EmptyState
          icon="📋"
          title="No customer profile yet"
          message="Complete your profile from the dashboard before you can see your applications."
        />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Applications</h1>
          <p className="page-subtitle">
            Track all your loan applications. You can only modify or delete
            applications still in <strong>Draft</strong>. Once the branch
            officer submits them, they're locked until the bank gets back to
            you. If the approver returns an application for more info, it
            comes back to <strong>Draft</strong> so you can update it.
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
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app) => (
                <tr key={app.applicationId}>
                  <td><strong>#{app.applicationId}</strong></td>
                  <td>
                    {app.productName ||
                      productMap[app.productId] ||
                      (app.productId ? `Product #${app.productId}` : '-')}
                  </td>
                  <td>{formatCurrency(app.requestedAmount)}</td>
                  <td>{app.tenureMonths} months</td>
                  <td>{formatDate(app.applicationDate)}</td>
                  <td><Badge status={app.status} /></td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {app.status === 'DRAFT' ? (
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(app.applicationId)}
                        title="Delete this draft application"
                      >
                        Delete
                      </button>
                    ) : (
                      <span className="text-muted" style={{ fontSize: 12 }}>
                        Locked — being processed by the bank
                      </span>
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
