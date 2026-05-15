import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { applicationApi } from '../../api/applicationApi';
import { loanAccountApi } from '../../api/loanAccountApi';
import { scheduleApi } from '../../api/repaymentApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import CustomerSetup from '../../components/common/CustomerSetup';
import { formatCurrency, formatCurrencyCompact, formatDate } from '../../utils/helpers';
import { APPLICATION_STATUS } from '../../utils/constants';

const MyLoans = () => {
  const { customerId } = useAuth();
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [schedule, setSchedule] = useState([]);

  const fetchLoans = useCallback(async () => {
    if (!customerId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      // Two queries in parallel:
      //   1. Real loan accounts the bank has actually disbursed for me (have
      //      a loanAccountId, EMI, outstanding balance, etc).
      //   2. My approved applications - used to surface "Pending disbursement"
      //      rows for apps the approver has cleared but ops hasn't booked yet.
      // Anything covered by an existing loan-account row is dropped from the
      // pending list to avoid duplicates.
      const [accountsResp, appsResp] = await Promise.all([
        loanAccountApi.getByCustomer(customerId).catch(() => []),
        applicationApi.getByCustomer(customerId).catch(() => []),
      ]);
      const accounts = Array.isArray(accountsResp) ? accountsResp : (accountsResp?.content || []);
      const apps = Array.isArray(appsResp) ? appsResp : (appsResp?.content || []);

      const bookedAppIds = new Set(
        accounts.map((a) => a.applicationId).filter(Boolean)
      );

      const pending = apps
        .filter((a) => a.status === APPLICATION_STATUS.APPROVED)
        .filter((a) => !bookedAppIds.has(a.applicationId))
        .map((a) => ({
          loanAccountId: null,
          application: a,
          sanctionedAmount: a.requestedAmount,
          tenureMonths: a.tenureMonths,
          status: 'PENDING',
        }));

      setLoans([...accounts, ...pending]);
    } catch {
      setLoans([]);
    } finally {
      setLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    fetchLoans();
  }, [fetchLoans]);

  const viewSchedule = async (loan) => {
    setSelectedLoan(loan);
    setSchedule([]);
    // No loanAccountId means this row is just an approved application that
    // hasn't been disbursed yet - there's no schedule to fetch. The modal
    // will explain that to the customer instead of showing "empty".
    if (!loan.loanAccountId) return;
    try {
      const data = await scheduleApi.getByLoan(loan.loanAccountId);
      setSchedule(data || []);
    } catch {
      setSchedule([]);
    }
  };

  // A row is a "real" loan only if backend gave us a loanAccountId. Otherwise
  // it's a customer-friendly placeholder for an approved application that's
  // waiting on the operations team to disburse.
  const isPlaceholder = (loan) => !loan.loanAccountId;

  if (!customerId) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">My Loans</h1></div>
        <CustomerSetup onComplete={fetchLoans} />
      </div>
    );
  }

  if (loading) return <Loader />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Loans</h1>
          <p className="page-subtitle">All your loan accounts</p>
        </div>
      </div>

      {loans.length === 0 ? (
        <EmptyState title="No loans yet" message="Once an application is approved and disbursed, the loan will appear here." />
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Loan / App #</th>
                <th>Amount</th>
                <th>Tenure</th>
                <th>EMI</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loans.map((loan, idx) => {
                const pending = isPlaceholder(loan);
                return (
                  <tr key={loan.loanAccountId || `app-${loan.application?.applicationId || idx}`}>
                    <td>
                      <strong>
                        {loan.loanNumber || `App #${loan.application?.applicationId}`}
                      </strong>
                      {pending && (
                        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                          Pending disbursement
                        </div>
                      )}
                    </td>
                    <td>{formatCurrency(loan.sanctionedAmount || loan.application?.requestedAmount)}</td>
                    <td>{loan.tenureMonths || loan.application?.tenureMonths} months</td>
                    <td>{loan.emiAmount ? formatCurrency(loan.emiAmount) : '-'}</td>
                    <td><Badge status={pending ? 'PENDING' : loan.status} /></td>
                    <td>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => viewSchedule(loan)}
                        disabled={pending}
                        title={pending
                          ? 'Schedule appears once the operations team disburses the loan.'
                          : 'View EMI schedule'}
                      >
                        Schedule
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={!!selectedLoan}
        onClose={() => setSelectedLoan(null)}
        title={`EMI Schedule - ${selectedLoan?.loanNumber || 'Loan'}`}
        size="lg"
      >
        {schedule.length === 0 ? (
          <p className="text-muted">
            {selectedLoan && isPlaceholder(selectedLoan)
              ? 'This application has been approved but not yet disbursed by the operations team. The EMI schedule will appear here once the loan is booked.'
              : 'The schedule for this loan has not been generated yet. Please contact your branch officer.'}
          </p>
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default MyLoans;
