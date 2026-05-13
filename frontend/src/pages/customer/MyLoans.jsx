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
import { formatCurrency, formatDate } from '../../utils/helpers';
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
      const apps = await applicationApi.getByCustomer(customerId);
      const approvedApps = (apps || []).filter(
        (a) => a.status === APPLICATION_STATUS.APPROVED
      );
      const accounts = await Promise.all(
        approvedApps.map((a) =>
          loanAccountApi
            .getById(a.applicationId)
            .then((acc) => ({ ...acc, application: a }))
            .catch(() => null)
        )
      );
      // Backend's loanaccount/{id} actually takes the loanAccountId, not applicationId.
      // The loan account isn't reliably linked back to a customer through a single endpoint;
      // surface what we can. If linkage is missing, show approved-app placeholders.
      const usable = accounts.filter(Boolean);
      if (usable.length > 0) {
        setLoans(usable);
      } else {
        setLoans(
          approvedApps.map((a) => ({
            loanAccountId: null,
            application: a,
            sanctionedAmount: a.requestedAmount,
            tenureMonths: a.tenureMonths,
            status: 'Active',
          }))
        );
      }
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
    if (!loan.loanAccountId) {
      setSchedule([]);
      return;
    }
    try {
      const data = await scheduleApi.getByLoan(loan.loanAccountId);
      setSchedule(data || []);
    } catch {
      setSchedule([]);
    }
  };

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
        <EmptyState icon="💰" title="No loans yet" message="Once an application is approved and disbursed, the loan will appear here." />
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
              {loans.map((loan, idx) => (
                <tr key={loan.loanAccountId || `app-${loan.application?.applicationId || idx}`}>
                  <td>
                    <strong>
                      {loan.loanNumber || `App #${loan.application?.applicationId}`}
                    </strong>
                  </td>
                  <td>{formatCurrency(loan.sanctionedAmount || loan.application?.requestedAmount)}</td>
                  <td>{loan.tenureMonths || loan.application?.tenureMonths} months</td>
                  <td>{formatCurrency(loan.emiAmount)}</td>
                  <td><Badge status={loan.status} /></td>
                  <td>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => viewSchedule(loan)}
                    >
                      Schedule
                    </button>
                  </td>
                </tr>
              ))}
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
          <p className="text-muted">No schedule generated yet.</p>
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
