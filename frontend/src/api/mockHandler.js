import db from './mockDB';
import { calculateEMI, generateSchedule } from '../utils/helpers';

// Mock layer used when REACT_APP_USE_MOCK=true. It mirrors the real backend
// route shape (gateway service prefix + original controller path) so that
// toggling MOCK on/off does not require any changes to the API clients.

const SERVICE_PREFIXES = [
  '/identity-service',
  '/loancore360-m22',
  '/product-service',
  '/appraisal-service',
  '/loanaccountanddisbursement',
  '/loan-servicing-service',
  '/gl-ledger-service',
  '/delinquency-collections-npamodule',
  '/notification',
  '/loancore360-analytics',
];

const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));

const fakeToken = (user) =>
  // header.payload.signature — payload mirrors backend JwtService claims so
  // userFromToken() in utils/jwt.js can read userId/sub/role from the mock.
  'mock.' +
  btoa(
    JSON.stringify({
      sub: user.username,
      userId: user.userId,
      role: user.role,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
  ) +
  '.token';

// Wrap into the loan-app-mngmt ApiResponse<T> envelope — the axios response
// interceptor unwraps it back to T at the call site.
const wrapped = (data, message = 'Success') => ({
  status: 200,
  statusText: 'OK',
  data: { success: true, message, data, timestamp: new Date().toISOString() },
});

const ok = (data) => ({ status: 200, statusText: 'OK', data });

const err = (status, message) => {
  const error = new Error(message);
  error.response = { status, data: { message } };
  return Promise.reject(error);
};

const parseParams = (config) => config.params || {};

const matchPath = (url, pattern) => {
  const urlParts = url.split('?')[0].split('/').filter(Boolean);
  const patternParts = pattern.split('/').filter(Boolean);
  if (urlParts.length !== patternParts.length) return null;
  const params = {};
  for (let i = 0; i < patternParts.length; i++) {
    if (patternParts[i].startsWith(':')) {
      params[patternParts[i].slice(1)] = urlParts[i];
    } else if (patternParts[i] !== urlParts[i]) {
      return null;
    }
  }
  return params;
};

const stripPrefix = (url) => {
  let path = url.replace(/^https?:\/\/[^/]+/, '');
  // Strip optional /api/v1 alias used by the legacy convenience routes.
  for (const sp of SERVICE_PREFIXES) {
    if (path === sp || path.startsWith(sp + '/')) {
      path = path.slice(sp.length);
      break;
    }
  }
  return path.replace(/\/$/, '') || '/';
};

const sumOutstanding = (loanAccountId) => {
  const account = db.findById('loanAccounts', 'loanAccountId', loanAccountId);
  return account?.outstandingAmount || 0;
};

export const mockHandler = async (config) => {
  await delay(150);
  const url = stripPrefix(config.url || '');
  const method = (config.method || 'get').toLowerCase();
  const data = config.data
    ? typeof config.data === 'string'
      ? JSON.parse(config.data)
      : config.data
    : {};
  const params = parseParams(config);

  // ==================== IDENTITY: AUTH ====================
  if (url === '/auth/login' && method === 'post') {
    const identifier = data.username || data.email;
    const user = db
      .getAll('users')
      .find(
        (u) =>
          (u.username === identifier || u.email === identifier) &&
          u.password === data.password
      );
    if (!user) return err(401, 'Invalid username or password');
    return ok({
      token: fakeToken(user),
      username: user.username,
      role: user.role,
    });
  }

  if (url === '/auth/register' && method === 'post') {
    const exists = db
      .getAll('users')
      .find((u) => u.email === data.email || u.username === data.username);
    if (exists) return err(409, 'Username or email already registered');
    const userId = db.nextId('users');
    const user = {
      userId,
      username: data.username,
      name: data.name || data.username,
      email: data.email,
      phone: data.phone,
      role: data.role || 'CUSTOMER',
      password: data.password,
    };
    db.insert('users', user);
    if (user.role === 'CUSTOMER') {
      db.insert('customers', {
        customerId: db.nextId('customers'),
        userId: user.userId,
        name: user.name,
        contactInfo: user.email,
        email: user.email,
        phone: user.phone,
        dob: data.dob || '',
        address: data.address || '',
        kycStatus: 'PENDING',
        segment: 'RETAIL',
        customerStatus: 'ACTIVE',
      });
    }
    const { password, ...rest } = user;
    return ok(rest);
  }

  // ==================== IDENTITY: AUDIT ====================
  let m;
  m = matchPath(url, '/audit/user/:userId');
  if (m && method === 'get') {
    return ok(
      db.filter('auditLogs', (l) => String(l.userId) === String(m.userId))
    );
  }
  m = matchPath(url, '/audit/action/:action');
  if (m && method === 'get') {
    return ok(db.filter('auditLogs', (l) => l.action === m.action));
  }
  if (url === '/audit/log' && method === 'post') {
    const log = {
      auditId: db.nextId('auditLogs'),
      timestamp: new Date().toISOString(),
      ...data,
    };
    db.insert('auditLogs', log);
    return ok(log);
  }

  // ==================== LOAN APP MGMT: CUSTOMERS ====================
  if (url === '/api/v1/customers' && method === 'get') {
    return wrapped(db.getAll('customers'));
  }
  if (url === '/api/v1/customers' && method === 'post') {
    const customer = {
      customerId: db.nextId('customers'),
      kycStatus: data.kycStatus || 'PENDING',
      customerStatus: 'ACTIVE',
      ...data,
      email: data.email || data.contactInfo,
    };
    db.insert('customers', customer);
    return wrapped(customer, 'Customer created');
  }
  if (url === '/api/v1/customers/count' && method === 'get') {
    return wrapped(db.getAll('customers').length);
  }
  if (url === '/api/v1/customers/statistics' && method === 'get') {
    const customers = db.getAll('customers');
    return wrapped({
      total: customers.length,
      bySegment: customers.reduce((acc, c) => {
        acc[c.segment] = (acc[c.segment] || 0) + 1;
        return acc;
      }, {}),
      byKycStatus: customers.reduce((acc, c) => {
        acc[c.kycStatus] = (acc[c.kycStatus] || 0) + 1;
        return acc;
      }, {}),
    });
  }
  m = matchPath(url, '/api/v1/customers/segment/:segment');
  if (m && method === 'get') {
    return wrapped(db.filter('customers', (c) => c.segment === m.segment));
  }
  m = matchPath(url, '/api/v1/customers/kyc-status/:kycStatus');
  if (m && method === 'get') {
    return wrapped(db.filter('customers', (c) => c.kycStatus === m.kycStatus));
  }
  m = matchPath(url, '/api/v1/customers/status/:status');
  if (m && method === 'get') {
    return wrapped(
      db.filter('customers', (c) => c.customerStatus === m.status)
    );
  }
  if (url === '/api/v1/customers/search' && method === 'get') {
    const q = (params.name || '').toLowerCase();
    return wrapped(
      db.filter('customers', (c) => c.name?.toLowerCase().includes(q))
    );
  }
  m = matchPath(url, '/api/v1/customers/contact/:contactInfo');
  if (m && method === 'get') {
    const c = db
      .getAll('customers')
      .find((x) => x.contactInfo === decodeURIComponent(m.contactInfo));
    return c ? wrapped(c) : err(404, 'Customer not found');
  }
  m = matchPath(url, '/api/v1/customers/:id');
  if (m && method === 'get') {
    const c = db.findById('customers', 'customerId', m.id);
    return c ? wrapped(c) : err(404, 'Customer not found');
  }
  if (m && method === 'put') {
    const updated = db.update('customers', 'customerId', m.id, data);
    return updated ? wrapped(updated, 'Updated') : err(404, 'Not found');
  }
  if (m && method === 'delete') {
    db.delete('customers', 'customerId', m.id);
    return wrapped(null, 'Deleted');
  }
  m = matchPath(url, '/api/v1/customers/:id/kyc');
  if (m && method === 'patch') {
    const updated = db.update('customers', 'customerId', m.id, {
      kycStatus: data.kycStatus,
    });
    return wrapped(updated, 'KYC updated');
  }
  m = matchPath(url, '/api/v1/customers/:id/status');
  if (m && method === 'patch') {
    const updated = db.update('customers', 'customerId', m.id, {
      customerStatus: params.status,
    });
    return wrapped(updated, 'Status updated');
  }
  m = matchPath(url, '/api/v1/customers/:id/applications');
  if (m && method === 'get') {
    return wrapped(
      db.filter('applications', (a) => a.customerId === parseInt(m.id))
    );
  }
  m = matchPath(url, '/api/v1/customers/:id/eligibility');
  if (m && method === 'get') {
    return wrapped({ customerId: parseInt(m.id), eligible: true });
  }

  // ==================== LOAN APP MGMT: APPLICATIONS ====================
  if (url === '/api/v1/applications' && method === 'get') {
    return wrapped(db.getAll('applications'));
  }
  if (url === '/api/v1/applications' && method === 'post') {
    const customer = db.findById('customers', 'customerId', data.customerId);
    const product = db.findById('products', 'productId', data.productId);
    const app = {
      applicationId: db.nextId('applications'),
      ...data,
      customerName: customer?.name || '',
      productName: product?.name || '',
      status: 'DRAFT',
      applicationDate: new Date().toISOString(),
    };
    db.insert('applications', app);
    return wrapped(app, 'Application created');
  }
  if (url === '/api/v1/applications/statistics' && method === 'get') {
    const apps = db.getAll('applications');
    return wrapped(
      apps.reduce((acc, a) => {
        acc[a.status] = (acc[a.status] || 0) + 1;
        return acc;
      }, {})
    );
  }
  m = matchPath(url, '/api/v1/applications/customer/:customerId');
  if (m && method === 'get') {
    return wrapped(
      db.filter(
        'applications',
        (a) => a.customerId === parseInt(m.customerId)
      )
    );
  }
  m = matchPath(url, '/api/v1/applications/status/:status');
  if (m && method === 'get') {
    return wrapped(db.filter('applications', (a) => a.status === m.status));
  }
  m = matchPath(url, '/api/v1/applications/product/:productId');
  if (m && method === 'get') {
    return wrapped(
      db.filter(
        'applications',
        (a) => a.productId === parseInt(m.productId)
      )
    );
  }
  m = matchPath(url, '/api/v1/applications/:id/eligibility');
  if (m && method === 'get') {
    return wrapped({ applicationId: parseInt(m.id), eligible: true });
  }
  m = matchPath(url, '/api/v1/applications/:id/submit');
  if (m && method === 'patch') {
    const updated = db.update('applications', 'applicationId', m.id, {
      status: 'SUBMITTED',
    });
    return wrapped(updated, 'Submitted');
  }
  m = matchPath(url, '/api/v1/applications/:id/status');
  if (m && method === 'patch') {
    const updated = db.update('applications', 'applicationId', m.id, {
      status: data.status,
      remarks: data.remarks,
    });
    return wrapped(updated, 'Status updated');
  }
  m = matchPath(url, '/api/v1/applications/:id/remarks');
  if (m && method === 'patch') {
    const updated = db.update('applications', 'applicationId', m.id, {
      remarks: params.remarks,
    });
    return wrapped(updated, 'Remarks updated');
  }
  // Document routes (must match before the generic /:id)
  m = matchPath(url, '/api/v1/applications/:id/documents');
  if (m && method === 'get') {
    return wrapped(
      db.filter('documents', (d) => d.applicationId === parseInt(m.id))
    );
  }
  if (m && method === 'post') {
    const doc = {
      documentId: db.nextId('documents'),
      applicationId: parseInt(m.id),
      documentType: params.documentType || data.documentType || 'OTHER',
      fileUri: 'mock://uploaded.pdf',
      uploadedDate: new Date().toISOString(),
      verificationStatus: 'PENDING',
    };
    db.insert('documents', doc);
    return wrapped(doc, 'Uploaded');
  }
  m = matchPath(url, '/api/v1/applications/:id/documents/pending-verification');
  if (m && method === 'get') {
    return wrapped(
      db.filter(
        'documents',
        (d) =>
          d.applicationId === parseInt(m.id) &&
          d.verificationStatus !== 'VERIFIED'
      )
    );
  }
  m = matchPath(url, '/api/v1/applications/:id/documents/type/:documentType');
  if (m && method === 'get') {
    return wrapped(
      db.filter(
        'documents',
        (d) =>
          d.applicationId === parseInt(m.id) &&
          d.documentType === m.documentType
      )
    );
  }
  m = matchPath(url, '/api/v1/applications/:appId/documents/:docId');
  if (m && method === 'get') {
    const doc = db.findById('documents', 'documentId', m.docId);
    return doc ? wrapped(doc) : err(404, 'Document not found');
  }
  if (m && method === 'delete') {
    db.delete('documents', 'documentId', m.docId);
    return wrapped(null, 'Deleted');
  }
  m = matchPath(url, '/api/v1/applications/:appId/documents/:docId/verify');
  if (m && method === 'patch') {
    const updated = db.update('documents', 'documentId', m.docId, {
      verificationStatus: data.verificationStatus,
      verificationRemarks: data.verificationRemarks,
    });
    return wrapped(updated, 'Verification updated');
  }
  m = matchPath(url, '/api/v1/applications/:appId/documents/:docId/download');
  if (m && method === 'get') {
    return ok(new Blob(['mock document content'], { type: 'application/pdf' }));
  }
  m = matchPath(url, '/api/v1/applications/:id');
  if (m && method === 'get') {
    const a = db.findById('applications', 'applicationId', m.id);
    return a ? wrapped(a) : err(404, 'Not found');
  }
  if (m && method === 'put') {
    const updated = db.update('applications', 'applicationId', m.id, data);
    return updated ? wrapped(updated, 'Updated') : err(404, 'Not found');
  }
  if (m && method === 'delete') {
    db.delete('applications', 'applicationId', m.id);
    return wrapped(null, 'Deleted');
  }
  if (url === '/api/v1/documents' && method === 'get') {
    return wrapped(db.getAll('documents'));
  }
  if (url === '/api/v1/documents/pending' && method === 'get') {
    return wrapped(
      db.filter('documents', (d) => d.verificationStatus !== 'VERIFIED')
    );
  }

  // ==================== PRODUCT SERVICE ====================
  if (url === '/api/v1/loan-products' && method === 'get') {
    const products = db.getAll('products');
    // Backend returns Page<>; for now hand back the bare list.
    return ok(products);
  }
  if (url === '/api/v1/loan-products' && method === 'post') {
    const product = { productId: db.nextId('products'), ...data };
    db.insert('products', product);
    return ok(product);
  }
  if (url === '/api/v1/loan-products/by-category' && method === 'get') {
    return ok(
      db.filter('products', (p) => p.productCategory === params.category)
    );
  }
  if (url === '/api/v1/loan-products/by-status' && method === 'get') {
    return ok(db.filter('products', (p) => p.status === params.status));
  }
  if (url === '/api/v1/loan-products/eligible' && method === 'get') {
    const amount = parseFloat(params.amount);
    const months = parseInt(params.tenureMonths);
    return ok(
      db.filter(
        'products',
        (p) =>
          (!isFinite(amount) ||
            (p.minAmount <= amount && amount <= p.maxAmount)) &&
          (!isFinite(months) ||
            (p.minTenure <= months && months <= p.maxTenure))
      )
    );
  }
  m = matchPath(url, '/api/v1/loan-products/:id');
  if (m && method === 'get') {
    return ok(db.findById('products', 'productId', m.id));
  }
  if (m && method === 'put') {
    return ok(db.update('products', 'productId', m.id, data));
  }
  if (m && method === 'delete') {
    db.delete('products', 'productId', m.id);
    return ok({ message: 'Deleted' });
  }
  m = matchPath(url, '/api/v1/loan-products/:id/full');
  if (m && method === 'get') {
    const p = db.findById('products', 'productId', m.id);
    if (!p) return err(404, 'Not found');
    return ok({
      ...p,
      interestRules: db.filter(
        'interestRules',
        (r) => r.productId === parseInt(m.id)
      ),
      chargeRules: db.filter(
        'chargeRules',
        (r) => r.productId === parseInt(m.id)
      ),
    });
  }
  m = matchPath(url, '/api/v1/loan-products/:id/status');
  if (m && method === 'patch') {
    return ok(
      db.update('products', 'productId', m.id, { status: params.status })
    );
  }
  m = matchPath(url, '/api/v1/loan-products/:id/interest-rules');
  if (m && method === 'get') {
    return ok(
      db.filter('interestRules', (r) => r.productId === parseInt(m.id))
    );
  }
  if (m && method === 'post') {
    const rule = {
      ruleId: db.nextId('interestRules'),
      productId: parseInt(m.id),
      ...data,
      rate: data.Rate ?? data.rate,
    };
    db.insert('interestRules', rule);
    return ok(rule);
  }
  m = matchPath(url, '/api/v1/loan-products/:id/interest-rules/current');
  if (m && method === 'get') {
    const today = new Date().toISOString().split('T')[0];
    const current = db
      .filter('interestRules', (r) => r.productId === parseInt(m.id))
      .find((r) => r.effectiveFrom <= today && (!r.effectiveTo || r.effectiveTo >= today));
    return ok(current || null);
  }
  m = matchPath(url, '/api/v1/loan-products/:productId/interest-rules/:ruleId');
  if (m && method === 'put') {
    return ok(db.update('interestRules', 'ruleId', m.ruleId, data));
  }
  if (m && method === 'delete') {
    db.delete('interestRules', 'ruleId', m.ruleId);
    return ok({ message: 'Deleted' });
  }
  m = matchPath(url, '/api/v1/loan-products/:productId/interest-rules/:ruleId/close');
  if (m && method === 'patch') {
    return ok(
      db.update('interestRules', 'ruleId', m.ruleId, {
        effectiveTo: data.effectiveTo,
      })
    );
  }
  m = matchPath(url, '/api/v1/loan-products/:id/charge-rules');
  if (m && method === 'get') {
    return ok(
      db.filter('chargeRules', (r) => r.productId === parseInt(m.id))
    );
  }
  if (m && method === 'post') {
    const charge = {
      chargeId: db.nextId('chargeRules'),
      productId: parseInt(m.id),
      ...data,
    };
    db.insert('chargeRules', charge);
    return ok(charge);
  }
  m = matchPath(url, '/api/v1/loan-products/:id/charge-rules/by-type');
  if (m && method === 'get') {
    const c = db
      .filter('chargeRules', (r) => r.productId === parseInt(m.id))
      .find((r) => r.chargeType === params.chargeType);
    return ok(c || null);
  }
  m = matchPath(url, '/api/v1/loan-products/:productId/charge-rules/:chargeId');
  if (m && method === 'put') {
    return ok(db.update('chargeRules', 'chargeId', m.chargeId, data));
  }
  if (m && method === 'delete') {
    db.delete('chargeRules', 'chargeId', m.chargeId);
    return ok({ message: 'Deleted' });
  }

  // ==================== APPRAISAL SERVICE ====================
  if (url === '/appraisal/submit' && method === 'post') {
    const appraisal = {
      appraisalId: db.nextId('appraisals'),
      ...data,
      appraisedDate: data.appraisedDate || new Date().toISOString().split('T')[0],
    };
    db.insert('appraisals', appraisal);
    if (appraisal.applicationId) {
      db.update('applications', 'applicationId', appraisal.applicationId, {
        status: 'UNDER_REVIEW',
      });
    }
    return ok({
      ...appraisal,
      riskLevel:
        appraisal.score >= 70 ? 'LOW' : appraisal.score >= 40 ? 'MEDIUM' : 'HIGH',
    });
  }
  m = matchPath(url, '/appraisal/:applicationId');
  if (m && method === 'get') {
    const a = db
      .filter('appraisals', (x) => x.applicationId === parseInt(m.applicationId))
      .pop();
    return a ? ok(a) : err(404, 'Appraisal not found');
  }
  if (url === '/approval/decide' && method === 'post') {
    const stage = {
      stageId: db.nextId('approvalStages'),
      decisionDate: new Date().toISOString(),
      ...data,
    };
    db.insert('approvalStages', stage);
    if (stage.applicationId && stage.decision) {
      const next =
        stage.decision === 'Approved'
          ? 'APPROVED'
          : stage.decision === 'Rejected'
          ? 'REJECTED'
          : stage.decision === 'SentBack'
          ? 'DRAFT'
          : null;
      if (next) {
        db.update('applications', 'applicationId', stage.applicationId, {
          status: next,
          decisionDate: new Date().toISOString(),
        });
      }
    }
    return ok(stage);
  }
  m = matchPath(url, '/approval/:applicationId');
  if (m && method === 'get') {
    return ok(
      db.filter(
        'approvalStages',
        (s) => s.applicationId === parseInt(m.applicationId)
      )
    );
  }

  // ============== LOAN ACCOUNT & DISBURSEMENT SERVICE ==============
  if (url === '/loanaccount/create' && method === 'post') {
    const app = db.findById('applications', 'applicationId', data.applicationId);
    const customer = app
      ? db.findById('customers', 'customerId', app.customerId)
      : null;
    const id = db.nextId('loanAccounts');
    const account = {
      loanAccountId: id,
      loanNumber: `LN${new Date().getFullYear()}${String(id).padStart(4, '0')}`,
      customerId: app?.customerId,
      customerName: customer?.name || '',
      disbursedAmount: 0,
      outstandingAmount: data.sanctionedAmount,
      status: 'ACTIVE',
      ...data,
    };
    db.insert('loanAccounts', account);
    return ok(account);
  }
  m = matchPath(url, '/loanaccount/:id');
  if (m && method === 'get') {
    const a = db.findById('loanAccounts', 'loanAccountId', m.id);
    return a ? ok(a) : err(404, 'Loan account not found');
  }
  m = matchPath(url, '/loanaccount/:id/status');
  if (m && method === 'post') {
    const updated = db.update('loanAccounts', 'loanAccountId', m.id, {
      status: data.status,
    });
    return ok(updated);
  }
  if (url === '/disbursement/disburse' && method === 'post') {
    const account = db.findById(
      'loanAccounts',
      'loanAccountId',
      data.loanAccountId
    );
    const disb = {
      disbursementId: db.nextId('disbursements'),
      ...data,
      status: 'POSTED',
      disbursementDate:
        data.disbursementDate || new Date().toISOString().split('T')[0],
    };
    db.insert('disbursements', disb);
    if (account) {
      db.update('loanAccounts', 'loanAccountId', data.loanAccountId, {
        disbursedAmount:
          (account.disbursedAmount || 0) + parseFloat(data.amount || 0),
      });
    }
    return ok(disb);
  }

  // ==================== LOAN SERVICING ====================
  if (url === '/api/v1/repayments' && method === 'post') {
    const repayment = {
      repaymentId: db.nextId('repayments'),
      component: 'PRINCIPAL',
      status: 'SUCCESS',
      ...data,
    };
    db.insert('repayments', repayment);
    const account = db.findById(
      'loanAccounts',
      'loanAccountId',
      data.loanAccountId
    );
    if (account) {
      db.update('loanAccounts', 'loanAccountId', data.loanAccountId, {
        outstandingAmount: Math.max(
          0,
          (account.outstandingAmount || 0) - parseFloat(data.amount || 0)
        ),
      });
    }
    return wrapped(repayment, 'Repayment recorded');
  }
  m = matchPath(url, '/api/v1/repayments/loan/:loanAccountId');
  if (m && method === 'get') {
    return wrapped(
      db.filter(
        'repayments',
        (r) => r.loanAccountId === parseInt(m.loanAccountId)
      )
    );
  }
  m = matchPath(url, '/api/v1/repayments/loan/:loanAccountId/total');
  if (m && method === 'get') {
    const total = db
      .filter('repayments', (r) => r.loanAccountId === parseInt(m.loanAccountId))
      .reduce((s, r) => s + (r.amount || 0), 0);
    return wrapped(total);
  }
  m = matchPath(url, '/api/v1/repayments/:id/status');
  if (m && method === 'patch') {
    return wrapped(
      db.update('repayments', 'repaymentId', m.id, { status: data.status })
    );
  }
  m = matchPath(url, '/api/v1/repayments/:id');
  if (m && method === 'get') {
    const r = db.findById('repayments', 'repaymentId', m.id);
    return r ? wrapped(r) : err(404, 'Not found');
  }

  if (url === '/api/v1/schedules/generate' && method === 'post') {
    const sched = generateSchedule(
      parseFloat(data.sanctionedAmount),
      parseFloat(data.annualInterestRate),
      parseInt(data.tenureMonths),
      data.startDate
    );
    db.data.schedules = db.data.schedules.filter(
      (s) => s.loanAccountId !== parseInt(data.loanAccountId)
    );
    const inserted = sched.map((item) => {
      const row = {
        scheduleId: db.nextId('schedules'),
        loanAccountId: parseInt(data.loanAccountId),
        ...item,
      };
      db.insert('schedules', row);
      return row;
    });
    return wrapped(inserted, 'Schedule generated');
  }
  m = matchPath(url, '/api/v1/schedules/loan/:loanAccountId');
  if (m && method === 'get') {
    return wrapped(
      db.filter(
        'schedules',
        (s) => s.loanAccountId === parseInt(m.loanAccountId)
      )
    );
  }
  m = matchPath(url, '/api/v1/schedules/loan/:loanAccountId/status/:status');
  if (m && method === 'get') {
    return wrapped(
      db.filter(
        'schedules',
        (s) =>
          s.loanAccountId === parseInt(m.loanAccountId) && s.status === m.status
      )
    );
  }
  m = matchPath(url, '/api/v1/schedules/:id/status');
  if (m && method === 'patch') {
    return wrapped(
      db.update('schedules', 'scheduleId', m.id, { status: data.status })
    );
  }
  m = matchPath(url, '/api/v1/schedules/:id');
  if (m && method === 'get') {
    const s = db.findById('schedules', 'scheduleId', m.id);
    return s ? wrapped(s) : err(404, 'Not found');
  }
  if (url === '/api/v1/schedules/mark-overdue' && method === 'post') {
    const today = new Date().toISOString().split('T')[0];
    db.data.schedules.forEach((s) => {
      if (s.status === 'DUE' && s.dueDate < today) s.status = 'OVERDUE';
    });
    db.save();
    return wrapped(null, 'Marked overdue');
  }

  if (url === '/api/v1/accruals' && method === 'post') {
    let interestAmount = parseFloat(data.interestAmount);
    if (!interestAmount || isNaN(interestAmount)) {
      const days =
        (new Date(data.periodEnd) - new Date(data.periodStart)) /
        (1000 * 60 * 60 * 24);
      const account = db.findById(
        'loanAccounts',
        'loanAccountId',
        data.loanAccountId
      );
      interestAmount = account
        ? ((account.outstandingAmount || 0) * (account.interestRate / 100) * days) /
          365
        : 0;
    }
    const accrual = {
      accrualId: db.nextId('accruals'),
      ...data,
      interestAmount: Math.round(interestAmount * 100) / 100,
      postedDate: data.postedDate || new Date().toISOString().split('T')[0],
    };
    db.insert('accruals', accrual);
    return wrapped(accrual, 'Accrual posted');
  }
  m = matchPath(url, '/api/v1/accruals/loan/:loanAccountId');
  if (m && method === 'get') {
    return wrapped(
      db.filter(
        'accruals',
        (a) => a.loanAccountId === parseInt(m.loanAccountId)
      )
    );
  }
  m = matchPath(url, '/api/v1/accruals/loan/:loanAccountId/total');
  if (m && method === 'get') {
    return wrapped(
      db
        .filter(
          'accruals',
          (a) => a.loanAccountId === parseInt(m.loanAccountId)
        )
        .reduce((s, a) => s + (a.interestAmount || 0), 0)
    );
  }
  m = matchPath(url, '/api/v1/accruals/:id');
  if (m && method === 'get') {
    const a = db.findById('accruals', 'accrualId', m.id);
    return a ? wrapped(a) : err(404, 'Not found');
  }
  if (m && method === 'delete') {
    db.delete('accruals', 'accrualId', m.id);
    return wrapped(null, 'Deleted');
  }

  // ==================== GL LEDGER ====================
  if (url === '/api/v1/ledger/entries' && method === 'post') {
    const entry = {
      entryId: db.nextId('ledgerEntries'),
      entryDate: new Date().toISOString(),
      ...data,
    };
    db.insert('ledgerEntries', entry);
    return wrapped(entry, 'Posted');
  }
  m = matchPath(url, '/api/v1/ledger/account/:loanAccountId');
  if (m && method === 'get') {
    return wrapped(
      db.filter(
        'ledgerEntries',
        (e) => e.loanAccountId === parseInt(m.loanAccountId)
      )
    );
  }
  m = matchPath(url, '/api/v1/ledger/account/:loanAccountId/type');
  if (m && method === 'get') {
    return wrapped(
      db.filter(
        'ledgerEntries',
        (e) =>
          e.loanAccountId === parseInt(m.loanAccountId) &&
          e.entryType === params.entryType
      )
    );
  }
  m = matchPath(url, '/api/v1/ledger/account/:loanAccountId/balance');
  if (m && method === 'get') {
    return wrapped(sumOutstanding(parseInt(m.loanAccountId)));
  }
  if (url === '/api/v1/ledger/source' && method === 'get') {
    return wrapped(
      db.filter('ledgerEntries', (e) => e.source === params.source)
    );
  }

  // ==================== COLLECTIONS ====================
  m = matchPath(url, '/api/collections/sync-status/:loanId');
  if (m && method === 'post') {
    const existing = db
      .getAll('delinquency')
      .find((d) => d.loanAccountId === parseInt(m.loanId));
    return ok(existing || { loanAccountId: parseInt(m.loanId), bucket: '0-30', daysPastDue: 0, status: 'ACTIVE' });
  }
  if (url === '/api/collections/actions' && method === 'post') {
    const action = {
      actionId: db.nextId('collectionActions'),
      actionDate: new Date().toISOString(),
      ...data,
    };
    db.insert('collectionActions', action);
    return ok('Action recorded');
  }
  m = matchPath(url, '/api/collections/history/:loanId');
  if (m && method === 'get') {
    return ok(
      db.filter(
        'collectionActions',
        (a) => a.loanAccountId === parseInt(m.loanId)
      )
    );
  }

  // ==================== NOTIFICATIONS ====================
  if (url === '/api/notifications' && method === 'post') {
    const notif = {
      notificationId: db.nextId('notifications'),
      readStatus: false,
      createdAt: new Date().toISOString(),
      userId: params.userId ? parseInt(params.userId) : data.userId,
      message: params.message || data.message,
      category: params.category || data.category,
      status: params.status || data.status,
    };
    db.insert('notifications', notif);
    return ok(notif);
  }
  m = matchPath(url, '/api/notifications/:userId');
  if (m && method === 'get') {
    return ok(
      db.filter(
        'notifications',
        (n) => String(n.userId) === String(m.userId)
      )
    );
  }
  m = matchPath(url, '/api/notifications/:id/read');
  if (m && method === 'put') {
    db.update('notifications', 'notificationId', m.id, { readStatus: true });
    return ok({ message: 'Marked as read' });
  }

  // ==================== ANALYTICS / REPORTS ====================
  if (url === '/api/v1/analytics/portfolio' && method === 'get') {
    const loans = db.getAll('loanAccounts');
    return ok({
      totalLoans: loans.length,
      activeLoans: loans.filter((l) => l.status === 'ACTIVE').length,
      totalSanctioned: loans.reduce((s, l) => s + (l.sanctionedAmount || 0), 0),
      totalOutstanding: loans.reduce((s, l) => s + (l.outstandingAmount || 0), 0),
      totalDisbursed: loans.reduce((s, l) => s + (l.disbursedAmount || 0), 0),
    });
  }
  if (url === '/api/v1/analytics/par' && method === 'get') {
    return ok({ par30: 0, par60: 0, par90: 0 });
  }
  if (url === '/api/v1/analytics/npa' && method === 'get') {
    const loans = db.getAll('loanAccounts');
    const npa = loans.filter((l) => l.status === 'NPA').length;
    return ok({
      totalLoans: loans.length,
      npaCount: npa,
      npaPercentage: loans.length ? (npa / loans.length) * 100 : 0,
    });
  }
  if (url === '/api/v1/analytics/disbursement' && method === 'get') {
    const disbs = db.getAll('disbursements').map((d) => {
      const acc = db.findById('loanAccounts', 'loanAccountId', d.loanAccountId);
      return { ...d, loanNumber: acc?.loanNumber, customerName: acc?.customerName };
    });
    return ok(disbs);
  }
  if (url === '/api/v1/analytics/overdue' && method === 'get') {
    return ok(db.getAll('delinquency'));
  }
  if (url === '/api/v1/analytics/collection-efficiency' && method === 'get') {
    return ok({ collectedAmount: 0, expectedAmount: 0, efficiencyPct: 0 });
  }
  if (url === '/api/v1/reports/generate' && method === 'post') {
    const report = {
      reportId: db.nextId('ledgerEntries'),
      generatedAt: new Date().toISOString(),
      ...data,
    };
    return wrapped(report, 'Report generated');
  }

  // ==================== FALLBACK ====================
  // eslint-disable-next-line no-console
  console.warn(`[Mock API] No handler for ${method.toUpperCase()} ${url}`);
  return err(404, `Mock endpoint not implemented: ${method.toUpperCase()} ${url}`);
};
