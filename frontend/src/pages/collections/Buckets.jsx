import React, { useEffect, useState } from 'react';
import { analyticsApi } from '../../api/analyticsApi';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import { formatCurrency } from '../../utils/helpers';

const Buckets = () => {
  const [overdue, setOverdue] = useState(null);
  const [par, setPar] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const [o, p] = await Promise.all([
          analyticsApi.getOverdue().catch(() => null),
          analyticsApi.getPar().catch(() => null),
        ]);
        setOverdue(o);
        setPar(p);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  if (loading) return <Loader />;

  const buckets = overdue?.buckets || overdue?.bucketBreakdown || {};
  const entries = Object.entries(buckets);

  const grandCount = entries.reduce(
    (s, [, v]) => s + (typeof v === 'object' ? v.count || v.accounts || 0 : Number(v) || 0),
    0
  );
  const grandTotal = entries.reduce(
    (s, [, v]) => s + (typeof v === 'object' ? v.amount || v.totalAmount || 0 : 0),
    0
  );

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Bucket Analysis</h1>
      </div>

      {entries.length === 0 ? (
        <EmptyState icon="📊" title="No bucket data" message="Analytics service did not return bucket information." />
      ) : (
        <>
          <div className="stats-grid">
            {entries.map(([key, v]) => {
              const obj = typeof v === 'object' && v !== null ? v : { count: v };
              const type = key.includes('90') ? 'danger' : key.includes('60') ? 'warning' : '';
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

          <div className="card">
            <h3 className="card-title">Bucket-wise Distribution</h3>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Bucket</th>
                    <th>Account Count</th>
                    <th>Total Overdue</th>
                    <th>% of Portfolio</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map(([key, v]) => {
                    const obj = typeof v === 'object' && v !== null ? v : { count: v };
                    const cnt = obj.count ?? obj.accounts ?? 0;
                    const amt = obj.amount ?? obj.totalAmount ?? 0;
                    return (
                      <tr key={key}>
                        <td><strong>{key} Days</strong></td>
                        <td>{cnt}</td>
                        <td>{formatCurrency(amt)}</td>
                        <td>{grandTotal > 0 ? ((amt / grandTotal) * 100).toFixed(1) : '0'}%</td>
                      </tr>
                    );
                  })}
                  <tr style={{ background: '#f1f5f9', fontWeight: 600 }}>
                    <td>Total</td>
                    <td>{grandCount}</td>
                    <td>{formatCurrency(grandTotal)}</td>
                    <td>100%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {par && (
        <div className="card">
          <h3 className="card-title">Portfolio At Risk (PAR)</h3>
          <div className="form-row">
            <div>
              <p className="text-muted" style={{ fontSize: 12 }}>PAR &gt; 30</p>
              <p><strong>{par.par30Count ?? par.par30 ?? 0}</strong></p>
            </div>
            <div>
              <p className="text-muted" style={{ fontSize: 12 }}>PAR &gt; 60</p>
              <p><strong>{par.par60Count ?? par.par60 ?? 0}</strong></p>
            </div>
            <div>
              <p className="text-muted" style={{ fontSize: 12 }}>PAR &gt; 90</p>
              <p><strong>{par.par90Count ?? par.par90 ?? 0}</strong></p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Buckets;
