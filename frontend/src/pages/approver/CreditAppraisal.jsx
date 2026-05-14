import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { applicationApi } from '../../api/applicationApi';
import { approvalApi } from '../../api/approvalApi';
import { productApi } from '../../api/productApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { PRODUCT_CATEGORY_LABEL } from '../../utils/constants';
import { toast } from 'react-toastify';

const CreditAppraisal = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const appId = params.get('id');
  const [application, setApplication] = useState(null);
  const [product, setProduct] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [appraisal, setAppraisal] = useState({
    score: '',
    remarks: '',
  });
  const [decision, setDecision] = useState({
    notes: '',
    sanctionedAmount: '',
    interestRate: '',
  });

  // True once the approver has saved their appraisal. We use it to lock the form
  // afterwards (no PUT endpoint on the backend, so editing post-save isn't supported).
  // Also true if a real appraisal already exists on page load (e.g. the approver
  // saved it earlier and came back).
  const [appraisalExists, setAppraisalExists] = useState(false);

  useEffect(() => {
    if (!appId) return;
    const fetch = async () => {
      try {
        // 1. Application + documents from loan-app-mngmt-service.
        const [app, docs] = await Promise.all([
          applicationApi.getById(appId),
          applicationApi.getDocuments(appId).catch(() => []),
        ]);
        setApplication(app);
        setDocuments(Array.isArray(docs) ? docs : (docs?.content || []));
        if (app) {
          setDecision({
            notes: '',
            sanctionedAmount: app.requestedAmount?.toString() || '',
            interestRate: '10',
          });
          // 2. Fetch product + the currently-active interest rule for that product.
          //    The rate is determined by product config, not by the approver — locking
          //    it here prevents anyone from typing an arbitrary number that downstream
          //    services would then trust.
          if (app.productId) {
            try {
              const p = await productApi.getById(app.productId);
              setProduct(p);
            } catch {
              // non-fatal — UI will fall back to showing the productId
            }
            try {
              const rules = await productApi.getInterestRules(app.productId);
              const list = Array.isArray(rules) ? rules : (rules?.content || []);
              const active = list.find((r) => !r.effectiveTo) || list[0];
              if (active?.rate != null) {
                setDecision((d) => ({ ...d, interestRate: String(active.rate) }));
              }
            } catch {
              // non-fatal — interest rate stays at the default
            }
          }
        }
        // 3. Check if a REAL appraisal already exists (i.e. approver has saved one).
        //    No more placeholder rows now that triggerAppraisal() only updates status.
        //    If found, pre-fill + lock the form so the approver doesn't try to re-save.
        try {
          const existing = await approvalApi.getAppraisal(appId);
          if (existing && existing.appraisalId) {
            setAppraisal({
              score: String(existing.score ?? ''),
              remarks: existing.remarks || '',
            });
            setAppraisalExists(true);
          }
        } catch {
          // 404 = no appraisal yet, which is the normal case for a fresh review
        }
      } catch {
        // handled by axios interceptor
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [appId]);

  const submitAppraisal = async () => {
    if (!appraisal.score) {
      toast.error('Enter credit score');
      return;
    }
    if (!user?.userId) {
      toast.error('Could not determine approver identity — please log out and log in again.');
      return;
    }
    setSubmitting(true);
    try {
      await approvalApi.createAppraisal(appId, user.userId, {
        score: parseInt(appraisal.score, 10),
        remarks: appraisal.remarks,
      });
      toast.success('Appraisal saved');
      setAppraisalExists(true);
    } catch {
      // handled by axios interceptor
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecision = async (action) => {
    if (!user?.userId) {
      toast.error('Could not determine approver identity — please log out and log in again.');
      return;
    }
    setSubmitting(true);
    try {
      // Backend ApprovalStage only consumes: applicationId, approverId, stageName,
      // decision, notes. sanctionedAmount and interestRate aren't stored at the
      // ApprovalStage level — they belong with the loan account when the operations
      // team disburses. We keep them visible here for the approver's reference only.
      const payload = { notes: decision.notes };
      if (action === 'approve') {
        await approvalApi.approve(appId, user.userId, payload);
      } else if (action === 'reject') {
        await approvalApi.reject(appId, user.userId, payload);
      } else {
        await approvalApi.return(appId, user.userId, payload);
      }
      toast.success(`Application ${action}d successfully`);
      navigate('/approver/pending');
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  if (!appId) {
    return (
      <div>
        <h1 className="page-title">Credit Appraisal</h1>
        <p className="text-muted mt-4">
          Select an application from the Pending Approvals list to review.
        </p>
      </div>
    );
  }

  if (loading) return <Loader />;
  if (!application) return <p>Application not found.</p>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Credit Appraisal - #{application.applicationId}</h1>
          <p className="page-subtitle">Review and decide on this application</p>
        </div>
        <Badge status={application.status} />
      </div>

      <div className="card">
        <h3 className="card-title">Application Details</h3>
        <div className="form-row">
          <div>
            <p className="text-muted" style={{ fontSize: 12 }}>Customer</p>
            <p><strong>{application.customerName || '-'}</strong></p>
          </div>
          <div>
            <p className="text-muted" style={{ fontSize: 12 }}>Product</p>
            <p>
              <strong>
                {product?.name || `Product #${application.productId}`}
              </strong>
              {product?.category && (
                <span className="text-muted" style={{ marginLeft: 6, fontSize: 13 }}>
                  ({PRODUCT_CATEGORY_LABEL[product.category] || product.category})
                </span>
              )}
            </p>
          </div>
          <div>
            <p className="text-muted" style={{ fontSize: 12 }}>Requested Amount</p>
            <p><strong>{formatCurrency(application.requestedAmount)}</strong></p>
          </div>
          <div>
            <p className="text-muted" style={{ fontSize: 12 }}>Tenure</p>
            <p><strong>{application.tenureMonths} months</strong></p>
          </div>
          <div>
            <p className="text-muted" style={{ fontSize: 12 }}>Applied On</p>
            <p><strong>{formatDate(application.applicationDate)}</strong></p>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">Documents ({documents.length})</h3>
        {documents.length === 0 ? (
          <p className="text-muted">No documents uploaded</p>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Uploaded</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((d) => (
                  <tr key={d.documentId}>
                    <td>{d.documentType}</td>
                    <td>{formatDate(d.uploadedDate)}</td>
                    <td><Badge status={d.verificationStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <h3 className="card-title">Credit Appraisal</h3>
        {appraisalExists && (
          <div
            style={{
              background: '#f0fdf4',
              border: '1px solid #86efac',
              padding: 12,
              borderRadius: 6,
              marginBottom: 12,
              fontSize: 13,
            }}
          >
            Appraisal saved. Proceed to the decision below.
          </div>
        )}
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Credit Score (0-1000)</label>
            <input
              type="number"
              className="form-control"
              value={appraisal.score}
              onChange={(e) => setAppraisal({ ...appraisal, score: e.target.value })}
              min="0"
              max="1000"
              disabled={appraisalExists}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Remarks</label>
            <input
              type="text"
              className="form-control"
              value={appraisal.remarks}
              onChange={(e) => setAppraisal({ ...appraisal, remarks: e.target.value })}
              disabled={appraisalExists}
            />
          </div>
        </div>
        <button
          className="btn btn-outline"
          onClick={submitAppraisal}
          disabled={submitting || appraisalExists}
          title={appraisalExists ? 'Appraisal already on file' : 'Save the appraisal'}
        >
          {appraisalExists ? 'Appraisal Saved' : 'Save Appraisal'}
        </button>
      </div>

      <div className="card">
        <h3 className="card-title">Decision</h3>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Sanctioned Amount</label>
            <input
              type="number"
              className="form-control"
              value={decision.sanctionedAmount}
              onChange={(e) =>
                setDecision({ ...decision, sanctionedAmount: e.target.value })
              }
            />
          </div>
          <div className="form-group">
            <label className="form-label">Interest Rate (%)</label>
            <input
              type="number"
              step="0.01"
              className="form-control"
              value={decision.interestRate}
              readOnly
              disabled
              title="Rate is set by the product configuration"
              style={{ background: '#f3f4f6', cursor: 'not-allowed' }}
            />
            <small className="text-muted" style={{ fontSize: 12 }}>
              From product configuration (not editable here)
            </small>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Decision Notes</label>
          <textarea
            className="form-control"
            rows="3"
            value={decision.notes}
            onChange={(e) => setDecision({ ...decision, notes: e.target.value })}
          />
        </div>
        <div className="flex gap-2">
          <button
            className="btn btn-success"
            onClick={() => handleDecision('approve')}
            disabled={submitting}
          >
            ✓ Approve
          </button>
          <button
            className="btn btn-danger"
            onClick={() => handleDecision('reject')}
            disabled={submitting}
          >
            ✗ Reject
          </button>
          <button
            className="btn btn-warning"
            onClick={() => handleDecision('return')}
            disabled={submitting}
          >
            ↩ Return for More Info
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreditAppraisal;
