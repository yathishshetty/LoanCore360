import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { applicationApi, documentApi } from '../../api/applicationApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { formatDateTime } from '../../utils/helpers';
import { DOCUMENT_TYPES } from '../../utils/constants';
import { toast } from 'react-toastify';

// Customer-facing document upload page. The customer picks one of their own
// applications, then uploads supporting documents (KYC, income proof, etc.).
// Verification is still done by the branch officer.
const MyDocuments = () => {
  const { customerId } = useAuth();
  const [applications, setApplications] = useState([]);
  const [applicationId, setApplicationId] = useState('');
  const [documents, setDocuments] = useState([]);
  const [loadingApps, setLoadingApps] = useState(true);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [docType, setDocType] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!customerId) {
        setLoadingApps(false);
        return;
      }
      try {
        const apps = await applicationApi.getByCustomer(customerId);
        setApplications(apps || []);
      } catch {
        setApplications([]);
      } finally {
        setLoadingApps(false);
      }
    };
    load();
  }, [customerId]);

  const loadDocs = async (appId) => {
    if (!appId) return;
    setLoadingDocs(true);
    try {
      const data = await documentApi.listForApplication(appId);
      setDocuments(data || []);
    } catch {
      setDocuments([]);
    } finally {
      setLoadingDocs(false);
    }
  };

  const handleSelectApplication = (e) => {
    const id = e.target.value;
    setApplicationId(id);
    setDocuments([]);
    if (id) loadDocs(id);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!applicationId) {
      toast.error('Please select an application first');
      return;
    }
    if (!file || !docType) {
      toast.error('Select a document type and a file');
      return;
    }
    setUploading(true);
    try {
      await documentApi.upload(applicationId, file, docType);
      toast.success('Document uploaded — branch officer will verify it shortly');
      setFile(null);
      setDocType('');
      // Reset the file input element so the user can pick another file
      const fileInput = e.target.querySelector('input[type="file"]');
      if (fileInput) fileInput.value = '';
      loadDocs(applicationId);
    } catch {
      // toast handled by axios interceptor
    } finally {
      setUploading(false);
    }
  };

  if (loadingApps) return <Loader />;

  if (!customerId) {
    return (
      <EmptyState
        icon="📄"
        title="No customer profile"
        message="Please complete your profile from the dashboard before uploading documents."
      />
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Documents</h1>
          <p className="page-subtitle">
            Upload supporting documents for your loan application. Your branch
            officer will verify them.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="form-group">
          <label className="form-label">Select Application</label>
          <select
            className="form-control"
            value={applicationId}
            onChange={handleSelectApplication}
          >
            <option value="">-- choose an application --</option>
            {applications.map((a) => (
              <option key={a.applicationId} value={a.applicationId}>
                #{a.applicationId} — ₹{a.requestedAmount} — {a.status}
              </option>
            ))}
          </select>
          {applications.length === 0 && (
            <p className="text-muted mt-2">
              You don't have any applications yet. Apply for a loan first.
            </p>
          )}
        </div>
      </div>

      {applicationId && (
        <div className="card">
          <h3 className="card-title">Upload New Document</h3>
          <form onSubmit={handleUpload}>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Document Type *</label>
                <select
                  className="form-control"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  required
                >
                  <option value="">Select type</option>
                  {DOCUMENT_TYPES.map((t) => (
                    <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">File *</label>
                <input
                  type="file"
                  className="form-control"
                  onChange={(e) => setFile(e.target.files[0])}
                  required
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={uploading}>
              {uploading ? 'Uploading...' : 'Upload'}
            </button>
          </form>
        </div>
      )}

      {applicationId && (
        loadingDocs ? (
          <Loader />
        ) : documents.length === 0 ? (
          <EmptyState icon="📄" title="No documents uploaded yet" />
        ) : (
          <div className="card">
            <h3 className="card-title">My Uploaded Documents</h3>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Doc ID</th>
                    <th>Type</th>
                    <th>File</th>
                    <th>Uploaded</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.map((d) => (
                    <tr key={d.documentId}>
                      <td>#{d.documentId}</td>
                      <td>{d.documentType}</td>
                      <td>{d.fileName || '-'}</td>
                      <td>{formatDateTime(d.uploadDate || d.uploadedDate)}</td>
                      <td><Badge status={d.verificationStatus} /></td>
                      <td>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() =>
                            documentApi.download(applicationId, d.documentId, d.fileName)
                          }
                        >
                          Download
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}
    </div>
  );
};

export default MyDocuments;
