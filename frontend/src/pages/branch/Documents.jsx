import React, { useState } from 'react';
import { documentApi } from '../../api/applicationApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { formatDateTime } from '../../utils/helpers';
import { toast } from 'react-toastify';

// Branch officer review page. Customers upload their own documents from
// the customer-side "My Documents" page; the branch officer's job here is
// strictly to review and verify (or reject) what the customer submitted.
const Documents = () => {
  const [applicationId, setApplicationId] = useState('');
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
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

  const handleVerify = async (docId, verificationStatus) => {
    try {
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

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Document Review</h1>
          <p className="page-subtitle">
            Verify or reject documents that customers have uploaded for their loan applications.
          </p>
        </div>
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

      {loading ? (
        <Loader />
      ) : (
        documents.length > 0 && (
          <div className="card">
            <h3 className="card-title">Customer-Uploaded Documents</h3>
            <div className="form-group">
              <label className="form-label">Verify / Reject Remarks (optional)</label>
              <input
                type="text"
                className="form-control"
                value={verifyRemarks}
                onChange={(e) => setVerifyRemarks(e.target.value)}
                placeholder='e.g. "Photo blurred, please re-upload"'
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
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => documentApi.download(applicationId, d.documentId, d.fileName)}
                        >
                          Download
                        </button>{' '}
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
                            </button>
                          </>
                        )}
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
        <EmptyState
          icon="📄"
          title="No documents found"
          message="The customer hasn't uploaded any documents for this application yet."
        />
      )}
    </div>
  );
};

export default Documents;
