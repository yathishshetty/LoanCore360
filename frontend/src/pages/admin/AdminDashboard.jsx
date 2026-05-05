import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { reportsApi } from '../../api/reportsApi';
import StatCard from '../../components/common/StatCard';
import Loader from '../../components/common/Loader';
import { formatCurrency } from '../../utils/helpers';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const data = await reportsApi.getDashboardStats();
        setStats(data || {});
      } catch {
        setStats({});
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  if (loading) return <Loader />;

  const s = stats || {};

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">System overview and configuration</p>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard label="Total Customers" value={s.totalCustomers || 0} icon="👥" />
        <StatCard label="Active Loans" value={s.activeLoans || 0} icon="💼" type="success" />
        <StatCard
          label="Total Disbursed"
          value={formatCurrency(s.totalDisbursed || 0)}
          icon="💸"
        />
        <StatCard label="NPA %" value={`${s.npaPercentage || 0}%`} icon="⚠️" type="danger" />
      </div>

      <div className="stats-grid">
        <StatCard label="Loan Products" value={s.totalProducts || 0} icon="🏦" />
        <StatCard label="Pending Approvals" value={s.pendingApprovals || 0} icon="⏳" type="warning" />
        <StatCard label="System Users" value={s.totalUsers || 0} icon="👤" />
        <StatCard
          label="Today's Collections"
          value={formatCurrency(s.todaysCollections || 0)}
          icon="💰"
          type="success"
        />
      </div>

      <div className="card">
        <h3 className="card-title">Quick Actions</h3>
        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => navigate('/admin/products')}>
            🏦 Manage Products
          </button>
          <button className="btn btn-primary" onClick={() => navigate('/admin/users')}>
            👤 Manage Users
          </button>
          <button className="btn btn-primary" onClick={() => navigate('/admin/reports')}>
            📊 View Reports
          </button>
          <button className="btn btn-primary" onClick={() => navigate('/admin/audit-logs')}>
            🔍 Audit Logs
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
