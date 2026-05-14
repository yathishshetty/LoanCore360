import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { applicationApi } from '../../api/applicationApi';
import { approvalApi } from '../../api/approvalApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { toast } from 'react-toastify';

// Backend LoanApplicationStatus enum is UPPERCASE / SCREAMING_SNAKE.
// Keep these exactly aligned with the Java enum.
const STATUSES = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'];

const STATUS_LABELS = {
  DRAFT: 'Draft (needs capture)',
  SUBMITTED: 'Submitted',
  UNDER_REVIEW: 'Under Review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};

const Applications = () => {
  const navigate = useNavigate();
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  // Default to DRAFT so the branch officer's worklist is front-and-center:
  // these are the applications customers have submitted intent for, and which
  // still need KYC + verification before they go to the approver.
  const [statusFilter, setStatusFilter] = useState('DRAFT');
  // Set of applicationIds the approver previously returned for more info.
  // The "Resubmit to Approver" button only shows on rows in this set so we
  // don't display it on fresh submissions that haven't been reviewed yet.
  const [returnedIds, setReturnedIds] = useState(new Set());

  const fetchApps = async () => {
    setLoading(true);
    try {
      // Backend returns List<LoanApplicationResponse> wrapped in ApiResponse,
      // and the axios interceptor already unwraps the envelope, so `data` is
      // a plain array. Handle the Page<> case too just in case.
      const data = await applicationApi.getAll();
      const list = Array.isArray(data) ? data : (data?.content || []);
      const filtered = statusFilter
        ? list.filter((a) => a.status === statusFilter)
        : list;
      setApps(filtered);

      // For every DRAFT row, check whether it has ever been returned by an
      // approver (decision = SentBack on an ApprovalStage). Those rows are
      // ones the customer is now revising after the approver asked for more
      // info — branch officer should treat them slightly differently from
      // brand-new drafts.
      const draftApps = filtered.filter((a) => a.status === 'DRAFT');
      if (draftApps.length > 0) {
        const results = await Promise.all(
          draftApps.map((a) =>
            approvalApi
              .getApprovalHistory(a.applicationId)
              .then((stages) => {
                const arr = Array.isArray(stages) ? stages : stages?.content || [];
                const wasReturned = arr.some((s) => s.decision === 'SentBack');
                return wasReturned ? a.applicationId : null;
              })
              .catch(() => null)
          )
        );
        setReturnedIds(new Set(results.filter(Boolean)));
      } else {
        setReturnedIds(new Set());
      }
    } catch {
      // handled by axios interceptor
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApps();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const handleSubmit = async (id) => {
    try {
      await applicationApi.submit(id);
      toast.success('Application submitted for credit approval.');
      fetchApps();
    } catch {
      // handled
    }
  };

  if (loading) return <Loader />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Loan Applications</h1>
          <p className="page-subtitle">
            <strong>Drafts</strong> are customer-initiated requests awaiting your
            review. Collect KYC documents, then click <em>Verify &amp; Submit</em>{' '}
            to send the application to a credit approver.
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => navigate('/branch/new-application')}
        >
          + New Application
        </button>
      </div>

      <div className="card">
        <div className="form-group" style={{ maxWidth: 280 }}>
          <label className="form-label">Filter by Status</label>
          <select
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>

        {apps.length === 0 ? (
          <EmptyState
            icon="📋"
            title={
              statusFilter === 'DRAFT'
                ? 'No drafts waiting'
                : 'No applications found'
            }
            message={
              statusFilter === 'DRAFT'
                ? 'New customer requests will appear here.'
                : undefined
            }
          />
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>App ID</th>
                  <th>Customer</th>
                  <th>Product</th>
                  <th>Amount</th>
                  <th>Tenure</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {apps.map((a) => (
                  <tr key={a.applicationId}>
                    <td>#{a.applicationId}</td>
                    <td><strong>{a.customerName || `Customer #${a.customerId}`}</strong></td>
                    <td>{a.productName || `Product #${a.productId}`}</td>
                    <td>{formatCurrency(a.requestedAmount)}</td>
                    <td>{a.tenureMonths} mo</td>
                    <td>{formatDate(a.applicationDate)}</td>
                    <td><Badge status={a.status} /></td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {a.status === 'DRAFT' && (
                        <>
                          {returnedIds.has(a.applicationId) && (
                            <span
                              style={{
                                background: '#fef3c7',
                                color: '#92400e',
                                border: '1px solid #fde68a',
                                padding: '2px 8px',
                                borderRadius: 4,
                                fontSize: 11,
                                fontWeight: 600,
                                marginRight: 6,
                              }}
                              title="Approver returned this for more info. Customer is revising it."
                            >
                              ↩ Returned
                            </span>
                          )}
                          <button
                            className="btn btn-success btn-sm"
                            onClick={() => handleSubmit(a.applicationId)}
                            title={
                              returnedIds.has(a.applicationId)
                                ? 'Customer addressed the gaps — resubmit to credit approver'
                                : 'Mark KYC verified and submit to credit approver'
                            }
                          >
                            Verify &amp; Submit
                          </button>
                        </>
                      )}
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

export default Applications;
