import React, { useState } from 'react';
import { loanAccountApi } from '../../api/loanAccountApi';
import { repaymentApi, scheduleApi } from '../../api/repaymentApi';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatCurrency, formatDate, todayIso } from '../../utils/helpers';
import { REPAYMENT_MODES, REPAYMENT_COMPONENTS } from '../../utils/constants';
import { toast } from 'react-toastify';

const OpsRepayments = () => {
  const [loanAccountId, setLoanAccountId] = useState('');
  const [account, setAccount] = useState(null);
  const [schedule, setSchedule] = useState([]);
  const [repayments, setRepayments] = useState([]);
  const [showRepay, setShowRepay] = useState(false);
  const [showGenerate, setShowGenerate] = useState(false);
  const [formData, setFormData] = useState({
    amount: '',
    mode: 'CASH',
    component: 'PRINCIPAL',
    paidDate: todayIso(),
    referenceNo: '',
    remarks: '',
  });
  const [genData, setGenData] = useState({
    sanctionedAmount: '',
    annualInterestRate: '',
    tenureMonths: '',
    startDate: todayIso(),
  });

  const loadDetails = async (id) => {
    try {
      const acc = await loanAccountApi.getById(id);
      setAccount(acc);
      setGenData({
        sanctionedAmount: String(acc?.sanctionedAmount || ''),
        annualInterestRate: String(acc?.interestRate || ''),
        tenureMonths: String(acc?.tenureMonths || ''),
        startDate: acc?.startDate || todayIso(),
      });
    } catch {
      setAccount(null);
      toast.error('Loan account not found');
      return;
    }
    try {
      const s = await scheduleApi.getByLoan(id);
      setSchedule(s || []);
    } catch {
      setSchedule([]);
    }
    try {
      const r = await repaymentApi.getByLoan(id);
      setRepayments(r || []);
    } catch {
      setRepayments([]);
    }
  };

  const lookup = () => {
    if (loanAccountId) loadDetails(loanAccountId);
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    try {
      // EmiGenerationRequest fields
      await scheduleApi.generate({
        loanAccountId: parseInt(loanAccountId, 10),
        sanctionedAmount: parseFloat(genData.sanctionedAmount),
        annualInterestRate: parseFloat(genData.annualInterestRate),
        tenureMonths: parseInt(genData.tenureMonths, 10),
        startDate: genData.startDate,
      });
      toast.success('Schedule generated');
      setShowGenerate(false);
      loadDetails(loanAccountId);
    } catch {
      // handled
    }
  };

  const handleRepay = async (e) => {
    e.preventDefault();
    try {
      // RepaymentRequest fields
      await repaymentApi.create({
        loanAccountId: parseInt(loanAccountId, 10),
        amount: parseFloat(formData.amount),
        paidDate: formData.paidDate,
        mode: formData.mode,
        component: formData.component,
        referenceNo: formData.referenceNo,
        remarks: formData.remarks,
      });
      toast.success('Repayment recorded');
      setShowRepay(false);
      setFormData({
        amount: '',
        mode: 'CASH',
        component: 'PRINCIPAL',
        paidDate: todayIso(),
        referenceNo: '',
        remarks: '',
      });
      loadDetails(loanAccountId);
    } catch {
      // handled
    }
  };

  const markScheduleStatus = async (sid, status) => {
    try {
      await scheduleApi.updateStatus(sid, status);
      toast.success(`Marked ${status}`);
      loadDetails(loanAccountId);
    } catch {
      // handled
    }
  };

  const markOverdueAll = async () => {
    try {
      await scheduleApi.markOverdue();
      toast.success('Marked overdue installments across all loans');
      loadDetails(loanAccountId);
    } catch {
      // handled
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Repayments & Schedule</h1>
      </div>

      <div className="card">
        <h3 className="card-title">Loan Lookup</h3>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Loan Account ID</label>
            <input
              type="number"
              className="form-control"
              value={loanAccountId}
              onChange={(e) => setLoanAccountId(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button className="btn btn-primary" onClick={lookup}>Lookup</button>{' '}
            <button className="btn btn-outline" style={{ marginLeft: 8 }} onClick={markOverdueAll}>
              Run Overdue Marker
            </button>
          </div>
        </div>
      </div>

      {account && (
        <>
          <div className="card">
            <div className="flex-between mb-4">
              <h3 className="card-title">EMI Schedule — Loan #{account.loanAccountId}</h3>
              <div className="flex gap-2">
                <button className="btn btn-outline btn-sm" onClick={() => setShowGenerate(true)}>
                  Generate Schedule
                </button>
                <button className="btn btn-primary btn-sm" onClick={() => setShowRepay(true)}>
                  Record Repayment
                </button>
              </div>
            </div>
            {schedule.length === 0 ? (
              <p className="text-muted">No schedule yet.</p>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Due Date</th>
                      <th>Principal</th>
                      <th>Interest</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schedule.map((s) => (
                      <tr key={s.scheduleId}>
                        <td>{s.installmentNo}</td>
                        <td>{formatDate(s.dueDate)}</td>
                        <td>{formatCurrency(s.principalDue)}</td>
                        <td>{formatCurrency(s.interestDue)}</td>
                        <td><strong>{formatCurrency(s.totalDue)}</strong></td>
                        <td><Badge status={s.status} /></td>
                        <td>
                          {s.status !== 'PAID' && (
                            <button
                              className="btn btn-success btn-sm"
                              onClick={() => markScheduleStatus(s.scheduleId, 'PAID')}
                            >
                              Mark Paid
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

          <div className="card">
            <h3 className="card-title">Repayment History</h3>
            {repayments.length === 0 ? (
              <EmptyState icon="💳" title="No repayments yet" />
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Paid Date</th>
                      <th>Amount</th>
                      <th>Component</th>
                      <th>Mode</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {repayments.map((r) => (
                      <tr key={r.repaymentId}>
                        <td>#{r.repaymentId}</td>
                        <td>{formatDate(r.paidDate)}</td>
                        <td>{formatCurrency(r.amount)}</td>
                        <td>{r.component}</td>
                        <td>{r.mode}</td>
                        <td><Badge status={r.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      <Modal
        isOpen={showRepay}
        onClose={() => setShowRepay(false)}
        title={`Record Repayment — Loan #${account?.loanAccountId}`}
      >
        <form onSubmit={handleRepay}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Amount *</label>
              <input
                type="number"
                step="0.01"
                className="form-control"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                required
                min="0.01"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Paid Date *</label>
              <input
                type="date"
                className="form-control"
                value={formData.paidDate}
                onChange={(e) => setFormData({ ...formData, paidDate: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Mode *</label>
              <select
                className="form-control"
                value={formData.mode}
                onChange={(e) => setFormData({ ...formData, mode: e.target.value })}
              >
                {REPAYMENT_MODES.map((m) => (
                  <option key={m} value={m.toUpperCase()}>{m}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Component *</label>
              <select
                className="form-control"
                value={formData.component}
                onChange={(e) => setFormData({ ...formData, component: e.target.value })}
              >
                {REPAYMENT_COMPONENTS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Reference No.</label>
              <input
                type="text"
                className="form-control"
                value={formData.referenceNo}
                onChange={(e) => setFormData({ ...formData, referenceNo: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Remarks</label>
              <input
                type="text"
                className="form-control"
                value={formData.remarks}
                onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
              />
            </div>
          </div>
          <button type="submit" className="btn btn-success">Confirm Repayment</button>
        </form>
      </Modal>

      <Modal
        isOpen={showGenerate}
        onClose={() => setShowGenerate(false)}
        title={`Generate Schedule — Loan #${account?.loanAccountId}`}
      >
        <form onSubmit={handleGenerate}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Sanctioned Amount *</label>
              <input
                type="number"
                step="0.01"
                className="form-control"
                value={genData.sanctionedAmount}
                onChange={(e) => setGenData({ ...genData, sanctionedAmount: e.target.value })}
                required
                min="1"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Annual Rate (%) *</label>
              <input
                type="number"
                step="0.01"
                className="form-control"
                value={genData.annualInterestRate}
                onChange={(e) => setGenData({ ...genData, annualInterestRate: e.target.value })}
                required
                min="0.01"
                max="100"
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Tenure (months) *</label>
              <input
                type="number"
                className="form-control"
                value={genData.tenureMonths}
                onChange={(e) => setGenData({ ...genData, tenureMonths: e.target.value })}
                required
                min="1"
                max="600"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Start Date *</label>
              <input
                type="date"
                className="form-control"
                value={genData.startDate}
                onChange={(e) => setGenData({ ...genData, startDate: e.target.value })}
                required
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary">Generate</button>
        </form>
      </Modal>
    </div>
  );
};

export default OpsRepayments;
