import React, { useState } from 'react';
import { documentApi } from '../../api/applicationApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { formatDateTime } from '../../utils/helpers';
import { DOCUMENT_TYPES } from '../../utils/constants';
import { toast } from 'react-toastify';

const Documents = () => {
  const [applicationId, setApplicationId] = useState('');
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [docType, setDocType] = useState('');
  const [file, setFile] = useState(null);
  const [verifyRemarks, setVerifyRemarks] = useState('');

  const loadDocs = async () => {
    if (!applicationId) {
      toast.error('Enter an application ID');
      return;
    }
    setLoading(true);
    try {
      const data = await documentApi.listForApplication(applicationId);
      setDocuments(data || []);
    } catch {
      setDocuments([]);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file || !docType) {
      toast.error('Select document type and file');
      return;
    }
    try {
      await documentApi.upload(applicationId, file, docType);
      toast.success('Document uploaded');
      setFile(null);
      setDocType('');
      loadDocs();
    } catch {
      // handled
    }
  };

  const handleVerify = async (docId, verificationStatus) => {
    try {
      // DocumentVerificationRequest fields
      await documentApi.verify(applicationId, docId, {
        verificationStatus,
        verificationRemarks: verifyRemarks || `${verificationStatus} by branch officer`,
      });
      toast.success(`Document ${verificationStatus}`);
      setVerifyRemarks('');
      loadDocs();
    } catch {
      // handled
    }
  };

  const handleDelete = async (docId) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await documentApi.delete(applicationId, docId);
      toast.success('Document deleted');
      loadDocs();
    } catch {
      // handled
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Document Management</h1>
      </div>

      <div className="card">
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Application ID</label>
            <input
              type="number"
              className="form-control"
              value={applicationId}
              onChange={(e) => setApplicationId(e.target.value)}
              placeholder="Enter application ID"
            />
          </div>
          <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button className="btn btn-primary" onClick={loadDocs}>
              Load Documents
            </button>
          </div>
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
            <button type="submit" className="btn btn-success">Upload</button>
          </form>
        </div>
      )}

      {loading ? (
        <Loader />
      ) : (
        documents.length > 0 && (
          <div className="card">
            <h3 className="card-title">Uploaded Documents</h3>
            <div className="form-group">
              <label className="form-label">Verify/Reject Remarks (optional)</label>
              <input
                type="text"
                className="form-control"
                value={verifyRemarks}
                onChange={(e) => setVerifyRemarks(e.target.value)}
              />
            </div>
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
                        {d.verificationStatus !== 'VERIFIED' && (
                          <>
                            <button
                              className="btn btn-success btn-sm"
                              onClick={() => handleVerify(d.documentId, 'VERIFIED')}
                            >
                              Verify
                            </button>{' '}
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleVerify(d.documentId, 'REJECTED')}
                            >
                              Reject
                            </button>{' '}
                          </>
                        )}
                        <a
                          className="btn btn-outline btn-sm"
                          href={documentApi.downloadUrl(applicationId, d.documentId)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Download
                        </a>{' '}
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(d.documentId)}
                        >
                          Delete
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

      {!loading && applicationId && documents.length === 0 && (
        <EmptyState icon="📄" title="No documents found" />
      )}
    </div>
  );
};

export default Documents;
