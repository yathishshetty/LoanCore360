import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { applicationApi, documentApi } from '../../api/applicationApi';
import { appraisalApi, approvalApi } from '../../api/appraisalApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import { formatCurrency, formatDate, formatStatusLabel, todayIso } from '../../utils/helpers';
import { APPLICATION_STATUS } from '../../utils/constants';
import { toast } from 'react-toastify';

const CreditAppraisal = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const appId = params.get('id');
  const { user } = useAuth();

  const [application, setApplication] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [existingAppraisal, setExistingAppraisal] = useState(null);
  const [approvalStages, setApprovalStages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [appraisal, setAppraisal] = useState({
    score: '',
    remarks: '',
    appraisedDate: todayIso(),
  });
  const [decision, setDecision] = useState({
    stageName: 'Final',
    decision: 'APPROVE',
    notes: '',
  });

  useEffect(() => {
    if (!appId) return;
    const fetch = async () => {
      setLoading(true);
      try {
        const app = await applicationApi.getById(appId);
        setApplication(app);
        try {
          const docs = await documentApi.listForApplication(appId);
          setDocuments(docs || []);
        } catch {
          setDocuments([]);
        }
        try {
          const ap = await appraisalApi.getByApplication(appId);
          setExistingAppraisal(ap);
        } catch {
          setExistingAppraisal(null);
        }
        try {
          const stages = await approvalApi.getByApplication(appId);
          setApprovalStages(Array.isArray(stages) ? stages : []);
        } catch {
          setApprovalStages([]);
        }
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [appId]);

  const submitAppraisal = async (e) => {
    e?.preventDefault();
    if (!appraisal.score) {
      toast.error('Enter score (0-100)');
      return;
    }
    if (!user?.userId) {
      toast.error('Cannot identify analyst — please login again');
      return;
    }
    setSubmitting(true);
    try {
      // Backend expects CreditAppraisal entity directly
      await appraisalApi.submit({
        applicationId: parseInt(appId, 10),
        analystId: user.userId,
        score: parseInt(appraisal.score, 10),
        remarks: appraisal.remarks,
        appraisedDate: appraisal.appraisedDate,
      });
      toast.success('Appraisal saved');
      try {
        const ap = await appraisalApi.getByApplication(appId);
        setExistingAppraisal(ap);
      } catch {
        // ignore
      }
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecision = async (e) => {
    e?.preventDefault();
    if (!user?.userId) {
      toast.error('Cannot identify approver — please login again');
      return;
    }
    setSubmitting(true);
    try {
      // Backend expects ApprovalStage entity directly
      await approvalApi.decide({
        applicationId: parseInt(appId, 10),
        approverId: user.userId,
        stageName: decision.stageName || 'Final',
        decision: decision.decision,
        notes: decision.notes,
      });
      // Mirror status on application (backend may already do this; ignore failure)
      const newStatus =
        decision.decision === 'APPROVE'
          ? APPLICATION_STATUS.APPROVED
          : decision.decision === 'REJECT'
          ? APPLICATION_STATUS.REJECTED
          : APPLICATION_STATUS.UNDER_REVIEW;
      try {
        await applicationApi.updateStatus(appId, {
          status: newStatus,
          remarks: decision.notes,
        });
      } catch {
        // ignore — backend may already update status
      }
      toast.success(`Application ${decision.decision.toLowerCase()}d`);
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
          <h1 className="page-title">Credit Appraisal — App #{application.applicationId}</h1>
          <p className="page-subtitle">Review and decide on this application</p>
        </div>
        <Badge status={application.status} label={formatStatusLabel(application.status)} />
      </div>

      <div className="card">
        <h3 className="card-title">Application Details</h3>
        <div className="form-row">
          <div>
            <p className="text-muted" style={{ fontSize: 12 }}>Customer</p>
            <p><strong>{application.customerName || `#${application.customerId}`}</strong></p>
          </div>
          <div>
            <p className="text-muted" style={{ fontSize: 12 }}>Product</p>
            <p><strong>{application.productName || `#${application.productId}`}</strong></p>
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
                    <td>{formatDate(d.uploadDate || d.uploadedDate)}</td>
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
        {existingAppraisal && (
          <div style={{ background: '#eff6ff', padding: 12, borderRadius: 8, marginBottom: 16 }}>
            <strong>Existing Appraisal:</strong> Score {existingAppraisal.score} | Risk{' '}
            {existingAppraisal.riskLevel || '—'} | {existingAppraisal.remarks || ''}
          </div>
        )}
        <form onSubmit={submitAppraisal}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Score (0-100) *</label>
              <input
                type="number"
                className="form-control"
                value={appraisal.score}
                onChange={(e) => setAppraisal({ ...appraisal, score: e.target.value })}
                min="0"
                max="100"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Appraised Date</label>
              <input
                type="date"
                className="form-control"
                value={appraisal.appraisedDate}
                onChange={(e) => setAppraisal({ ...appraisal, appraisedDate: e.target.value })}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Remarks (max 500 chars)</label>
            <textarea
              className="form-control"
              rows="2"
              maxLength={500}
              value={appraisal.remarks}
              onChange={(e) => setAppraisal({ ...appraisal, remarks: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-outline" disabled={submitting}>
            Save Appraisal
          </button>
        </form>
      </div>

      <div className="card">
        <h3 className="card-title">Decision</h3>
        {approvalStages.length > 0 && (
          <div className="table-container" style={{ marginBottom: 16 }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Stage</th>
                  <th>Decision</th>
                  <th>Approver</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {approvalStages.map((s) => (
                  <tr key={s.stageId}>
                    <td>{s.stageName}</td>
                    <td><Badge status={s.decision} /></td>
                    <td>#{s.approverId}</td>
                    <td>{formatDate(s.decisionDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <form onSubmit={handleDecision}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Stage Name *</label>
              <input
                type="text"
                className="form-control"
                value={decision.stageName}
                onChange={(e) => setDecision({ ...decision, stageName: e.target.value })}
                maxLength={50}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Decision *</label>
              <select
                className="form-control"
                value={decision.decision}
                onChange={(e) => setDecision({ ...decision, decision: e.target.value })}
              >
                <option value="APPROVE">Approve</option>
                <option value="REJECT">Reject</option>
                <option value="PENDING">Pending</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Notes (max 500 chars)</label>
            <textarea
              className="form-control"
              rows="3"
              maxLength={500}
              value={decision.notes}
              onChange={(e) => setDecision({ ...decision, notes: e.target.value })}
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Submit Decision'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => navigate('/approver/pending')}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreditAppraisal;
