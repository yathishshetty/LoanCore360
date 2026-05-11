import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { analyticsApi } from '../../api/analyticsApi';
import StatCard from '../../components/common/StatCard';
import Loader from '../../components/common/Loader';
import { formatCurrency } from '../../utils/helpers';

const CollectionsDashboard = () => {
  const navigate = useNavigate();
  const [overdue, setOverdue] = useState(null);
  const [par, setPar] = useState(null);
  const [npa, setNpa] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const [o, p, n] = await Promise.all([
          analyticsApi.getOverdue().catch(() => null),
          analyticsApi.getPar().catch(() => null),
          analyticsApi.getNpa().catch(() => null),
        ]);
        setOverdue(o);
        setPar(p);
        setNpa(n);
      } catch {
        // handled
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  if (loading) return <Loader />;

  const totalOverdue =
    overdue?.totalOverdueAmount ??
    overdue?.totalAmount ??
    overdue?.amount ??
    0;
  const totalAccounts =
    overdue?.totalAccounts ??
    overdue?.accountCount ??
    overdue?.count ??
    0;

  const buckets = overdue?.buckets || overdue?.bucketBreakdown || {};

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Collections Dashboard</h1>
          <p className="page-subtitle">Track overdue accounts and recovery</p>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard label="Total Overdue Accounts" value={totalAccounts} icon="⚠️" type="danger" />
        <StatCard label="Total Overdue Amount" value={formatCurrency(totalOverdue)} icon="💰" type="warning" />
        <StatCard
          label="PAR > 30"
          value={par?.par30Count ?? par?.par30 ?? 0}
          icon="🟡"
          type="warning"
        />
        <StatCard
          label="NPA Accounts"
          value={npa?.npaCount ?? npa?.count ?? 0}
          icon="🔴"
          type="danger"
        />
      </div>

      <div className="card">
        <h3 className="card-title">Bucket Distribution</h3>
        {Object.keys(buckets).length === 0 ? (
          <p className="text-muted">No bucket data available.</p>
        ) : (
          <div className="stats-grid">
            {Object.entries(buckets).map(([key, val]) => {
              const obj = typeof val === 'object' && val !== null ? val : { count: val };
              const type =
                key.includes('90') ? 'danger' : key.includes('60') ? 'warning' : '';
              return (
                <div key={key} className={`stat-card ${type}`}>
                  <div className="stat-label">Bucket {key}</div>
                  <div className="stat-value">{obj.count ?? obj.accounts ?? 0}</div>
                  <div className="stat-change" style={{ color: '#64748b' }}>
                    {formatCurrency(obj.amount ?? obj.totalAmount ?? 0)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="card">
        <h3 className="card-title">Quick Actions</h3>
        <div className="flex gap-2">
          <button className="btn btn-primary" onClick={() => navigate('/collections/overdue')}>
            View Overdue Accounts
          </button>
          <button className="btn btn-outline" onClick={() => navigate('/collections/buckets')}>
            Bucket Analysis
          </button>
          <button className="btn btn-outline" onClick={() => navigate('/collections/actions')}>
            Action Log
          </button>
        </div>
      </div>
    </div>
  );
};

export default CollectionsDashboard;
