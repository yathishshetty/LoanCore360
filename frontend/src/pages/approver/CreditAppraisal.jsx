import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { applicationApi } from '../../api/applicationApi';
import { approvalApi } from '../../api/approvalApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { toast } from 'react-toastify';

const CreditAppraisal = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const appId = params.get('id');
  const [application, setApplication] = useState(null);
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

  useEffect(() => {
    if (!appId) return;
    const fetch = async () => {
      try {
        const [app, docs] = await Promise.all([
          applicationApi.getById(appId),
          applicationApi.getDocuments(appId),
        ]);
        setApplication(app);
        setDocuments(docs || []);
        if (app) {
          setDecision({
            notes: '',
            sanctionedAmount: app.requestedAmount?.toString() || '',
            interestRate: '10',
          });
        }
      } catch {
        // handled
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
    setSubmitting(true);
    try {
      await approvalApi.createAppraisal(appId, {
        score: parseFloat(appraisal.score),
        remarks: appraisal.remarks,
      });
      toast.success('Appraisal saved');
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecision = async (action) => {
    setSubmitting(true);
    try {
      const payload = {
        notes: decision.notes,
        sanctionedAmount: parseFloat(decision.sanctionedAmount),
        interestRate: parseFloat(decision.interestRate),
      };
      if (action === 'approve') await approvalApi.approve(appId, payload);
      else if (action === 'reject') await approvalApi.reject(appId, payload);
      else await approvalApi.return(appId, payload);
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
            <p><strong>{application.productName || '-'}</strong></p>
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
            />
          </div>
          <div className="form-group">
            <label className="form-label">Remarks</label>
            <input
              type="text"
              className="form-control"
              value={appraisal.remarks}
              onChange={(e) => setAppraisal({ ...appraisal, remarks: e.target.value })}
            />
          </div>
        </div>
        <button className="btn btn-outline" onClick={submitAppraisal} disabled={submitting}>
          Save Appraisal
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
              onChange={(e) =>
                setDecision({ ...decision, interestRate: e.target.value })
              }
            />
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
