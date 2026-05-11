import React, { useState, useEffect } from 'react';
import { analyticsApi, reportsApi } from '../../api/analyticsApi';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import { formatCurrency, formatDateTime, todayIso } from '../../utils/helpers';
import { toast } from 'react-toastify';

const REPORT_TYPES = [
  { value: 'PORTFOLIO', label: 'Portfolio Summary' },
  { value: 'PAR', label: 'Portfolio at Risk' },
  { value: 'NPA', label: 'NPA Report' },
  { value: 'DISBURSEMENT', label: 'Disbursement Report' },
  { value: 'OVERDUE', label: 'Overdue Report' },
  { value: 'COLLECTION_EFFICIENCY', label: 'Collection Efficiency' },
];

const SCOPES = ['BRANCH', 'PRODUCT', 'PERIOD', 'OVERALL'];

const Reports = () => {
  const [reportType, setReportType] = useState('PORTFOLIO');
  const [scope, setScope] = useState('OVERALL');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState(todayIso());
  const [data, setData] = useState(null);
  const [savedReport, setSavedReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);

  const loadHistory = async () => {
    try {
      const list = await reportsApi.list({ size: 50 });
      const arr = Array.isArray(list) ? list : list?.content || [];
      setHistory(arr);
    } catch {
      setHistory([]);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const generate = async () => {
    setLoading(true);
    setData(null);
    setSavedReport(null);
    try {
      let analytics;
      switch (reportType) {
        case 'PORTFOLIO':
          analytics = await analyticsApi.getPortfolio();
          break;
        case 'PAR':
          analytics = await analyticsApi.getPar();
          break;
        case 'NPA':
          analytics = await analyticsApi.getNpa();
          break;
        case 'DISBURSEMENT':
          analytics = await analyticsApi.getDisbursement(from, to);
          break;
        case 'OVERDUE':
          analytics = await analyticsApi.getOverdue();
          break;
        case 'COLLECTION_EFFICIENCY':
          analytics = await analyticsApi.getCollectionEfficiency(from, to);
          break;
        default:
          analytics = null;
      }
      setData(analytics);
      // Persist via reports API
      try {
        const saved = await reportsApi.generate({
          reportType,
          scope,
          fromDate: from || null,
          toDate: to || null,
        });
        setSavedReport(saved);
        loadHistory();
      } catch {
        // Persist failure isn't fatal — analytics already loaded
      }
      toast.success('Report generated');
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this saved report?')) return;
    try {
      await reportsApi.delete(id);
      toast.success('Report deleted');
      loadHistory();
    } catch {
      // handled
    }
  };

  const renderData = (val) => {
    if (val == null) return '-';
    if (typeof val === 'number') {
      return val % 1 === 0 ? val : formatCurrency(val);
    }
    if (typeof val === 'object') return JSON.stringify(val);
    return String(val);
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reports & Analytics</h1>
      </div>

      <div className="card">
        <h3 className="card-title">Generate Report</h3>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Report Type *</label>
            <select
              className="form-control"
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
            >
              {REPORT_TYPES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Scope *</label>
            <select
              className="form-control"
              value={scope}
              onChange={(e) => setScope(e.target.value)}
            >
              {SCOPES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">From Date</label>
            <input
              type="date"
              className="form-control"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">To Date</label>
            <input
              type="date"
              className="form-control"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
        </div>
        <button className="btn btn-primary" onClick={generate} disabled={loading}>
          {loading ? 'Generating...' : 'Generate Report'}
        </button>
      </div>

      {loading ? (
        <Loader />
      ) : data ? (
        <div className="card">
          <h3 className="card-title">{REPORT_TYPES.find((r) => r.value === reportType)?.label}</h3>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Metric</th>
                  <th>Value</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(data).map(([k, v]) => (
                  <tr key={k}>
                    <td><strong>{k}</strong></td>
                    <td>{renderData(v)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {savedReport?.reportId && (
            <p className="text-muted" style={{ marginTop: 12, fontSize: 12 }}>
              Saved as Report #{savedReport.reportId}
            </p>
          )}
        </div>
      ) : (
        <EmptyState icon="📊" title="No report yet" message="Pick a report type and click Generate." />
      )}

      <div className="card">
        <h3 className="card-title">Saved Reports</h3>
        {history.length === 0 ? (
          <p className="text-muted">No saved reports.</p>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Type</th>
                  <th>Scope</th>
                  <th>Generated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {history.map((r) => (
                  <tr key={r.reportId}>
                    <td>#{r.reportId}</td>
                    <td>{r.reportType}</td>
                    <td>{r.scope}</td>
                    <td>{formatDateTime(r.generatedDate)}</td>
                    <td>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(r.reportId)}
                      >
                        Delete
                      </button>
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

export default Reports;
