import React, { useEffect, useState } from 'react';
import { applicationApi } from '../../api/applicationApi';
import Loader from '../../components/common/Loader';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { formatDate } from '../../utils/helpers';
import { toast } from 'react-toastify';

const Documents = () => {
  const [applicationId, setApplicationId] = useState('');
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [docType, setDocType] = useState('');
  const [file, setFile] = useState(null);

  const loadDocs = async () => {
    if (!applicationId) {
      toast.error('Enter an application ID');
      return;
    }
    setLoading(true);
    try {
      const data = await applicationApi.getDocuments(applicationId);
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
    const fd = new FormData();
    fd.append('file', file);
    fd.append('documentType', docType);
    try {
      await applicationApi.uploadDocument(applicationId, fd);
      toast.success('Document uploaded');
      setFile(null);
      setDocType('');
      loadDocs();
    } catch {
      // handled
    }
  };

  const handleVerify = async (docId, status) => {
    try {
      await applicationApi.verifyDocument(docId, status);
      toast.success(`Document ${status}`);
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
                <label className="form-label">Document Type</label>
                <select
                  className="form-control"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  required
                >
                  <option value="">Select type</option>
                  <option value="PAN">PAN Card</option>
                  <option value="Aadhaar">Aadhaar</option>
                  <option value="IncomeProof">Income Proof</option>
                  <option value="BankStatement">Bank Statement</option>
                  <option value="AddressProof">Address Proof</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">File</label>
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
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Doc ID</th>
                    <th>Type</th>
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
                      <td>{formatDate(d.uploadedDate)}</td>
                      <td><Badge status={d.verificationStatus} /></td>
                      <td>
                        {d.verificationStatus !== 'Verified' && (
                          <>
                            <button
                              className="btn btn-success btn-sm"
                              onClick={() => handleVerify(d.documentId, 'Verified')}
                            >
                              Verify
                            </button>{' '}
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleVerify(d.documentId, 'Rejected')}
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
        <EmptyState icon="📄" title="No documents found" />
      )}
    </div>
  );
};

export default Documents;
