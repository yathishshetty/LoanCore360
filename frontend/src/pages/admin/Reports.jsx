import React, { useState } from 'react';
import { reportsApi } from '../../api/reportsApi';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { toast } from 'react-toastify';

const Reports = () => {
  const [reportType, setReportType] = useState('disbursements');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    fromDate: '',
    toDate: '',
  });

  const generate = async () => {
    setLoading(true);
    try {
      let result;
      if (reportType === 'disbursements') {
        result = await reportsApi.getDisbursementReport(filters);
      } else if (reportType === 'delinquency') {
        result = await reportsApi.getDelinquencyReport(filters);
      } else if (reportType === 'npa') {
        result = await reportsApi.getNpaReport(filters);
      } else {
        result = await reportsApi.getPortfolioReport(filters);
      }
      setData(result || []);
      toast.success('Report generated');
    } catch {
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  const renderTable = () => {
    if (data.length === 0)
      return <EmptyState icon="📊" title="No data" message="Generate a report" />;

    if (reportType === 'disbursements') {
      return (
        <table className="table">
          <thead>
            <tr>
              <th>Loan No.</th>
              <th>Customer</th>
              <th>Amount</th>
              <th>Date</th>
              <th>Mode</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={i}>
                <td>{d.loanNumber}</td>
                <td>{d.customerName}</td>
                <td>{formatCurrency(d.amount)}</td>
                <td>{formatDate(d.disbursementDate)}</td>
                <td>{d.mode}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    if (reportType === 'delinquency' || reportType === 'npa') {
      return (
        <table className="table">
          <thead>
            <tr>
              <th>Loan No.</th>
              <th>Customer</th>
              <th>DPD</th>
              <th>Bucket</th>
              <th>Overdue Amount</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={i}>
                <td>{d.loanNumber}</td>
                <td>{d.customerName}</td>
                <td>{d.daysPastDue}</td>
                <td>{d.bucket}</td>
                <td>{formatCurrency(d.overdueAmount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    return (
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
              <td>{typeof v === 'number' ? formatCurrency(v) : v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reports</h1>
      </div>

      <div className="card">
        <h3 className="card-title">Generate Report</h3>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Report Type</label>
            <select
              className="form-control"
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
            >
              <option value="disbursements">Disbursement Report</option>
              <option value="delinquency">Delinquency Report</option>
              <option value="npa">NPA Report</option>
              <option value="portfolio">Portfolio Summary</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">From Date</label>
            <input
              type="date"
              className="form-control"
              value={filters.fromDate}
              onChange={(e) => setFilters({ ...filters, fromDate: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">To Date</label>
            <input
              type="date"
              className="form-control"
              value={filters.toDate}
              onChange={(e) => setFilters({ ...filters, toDate: e.target.value })}
            />
          </div>
        </div>
        <button className="btn btn-primary" onClick={generate} disabled={loading}>
          {loading ? 'Generating...' : 'Generate Report'}
        </button>
      </div>

      <div className="card">
        <h3 className="card-title">Report Results</h3>
        {loading ? <Loader /> : <div className="table-container">{renderTable()}</div>}
      </div>
    </div>
  );
};

export default Reports;
