import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { loanAccountApi } from '../../api/loanAccountApi';
import { repaymentApi } from '../../api/repaymentApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatCurrency, formatDate } from '../../utils/helpers';

const MyLoans = () => {
  const { user } = useAuth();
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [schedule, setSchedule] = useState([]);

  useEffect(() => {
    const fetch = async () => {
      try {
        const data = await loanAccountApi.getByCustomer(user.id);
        setLoans(data || []);
      } catch {
        // handled
      } finally {
        setLoading(false);
      }
    };
    if (user?.id) fetch();
  }, [user]);

  const viewSchedule = async (loan) => {
    setSelectedLoan(loan);
    try {
      const data = await repaymentApi.getSchedule(loan.loanAccountId);
      setSchedule(data || []);
    } catch {
      setSchedule([]);
    }
  };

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
        <EmptyState icon="💰" title="No loans found" />
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Loan Number</th>
                <th>Sanctioned</th>
                <th>Interest Rate</th>
                <th>EMI</th>
                <th>Tenure</th>
                <th>Outstanding</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loans.map((loan) => (
                <tr key={loan.loanAccountId}>
                  <td><strong>{loan.loanNumber}</strong></td>
                  <td>{formatCurrency(loan.sanctionedAmount)}</td>
                  <td>{loan.interestRate}%</td>
                  <td>{formatCurrency(loan.emiAmount)}</td>
                  <td>{loan.tenureMonths} mo</td>
                  <td>{formatCurrency(loan.outstandingAmount)}</td>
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
        title={`EMI Schedule - ${selectedLoan?.loanNumber}`}
        size="lg"
      >
        {schedule.length === 0 ? (
          <p className="text-muted">No schedule generated yet</p>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Due Date</th>
                  <th>Principal</th>
                  <th>Interest</th>
                  <th>Total EMI</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {schedule.map((s) => (
                  <tr key={s.scheduleId || s.installmentNo}>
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
