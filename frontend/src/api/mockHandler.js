import db from './mockDB';
import { calculateEMI, generateSchedule } from '../utils/helpers';

// Simulate network delay
const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));

// Generate a fake JWT token (just base64-encoded payload, NOT real auth)
const fakeToken = (user) =>
  'mock.' +
  btoa(JSON.stringify({ id: user.userId, role: user.role })) +
  '.token';

// Helper to make a successful axios-like response
const ok = (data) => ({ data, status: 200, statusText: 'OK' });

// Helper for error response
const err = (status, message) => {
  const error = new Error(message);
  error.response = { status, data: { message } };
  return Promise.reject(error);
};

// Parse query params from URL
const parseParams = (config) => config.params || {};

// Match URL pattern: /resource/:id/sub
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

// Strip base URL
const cleanUrl = (url) => {
  return url.replace(/^https?:\/\/[^/]+\/api\/v1/, '').replace(/\/$/, '');
};

export const mockHandler = async (config) => {
  await delay(200);
  const url = cleanUrl(config.url || '');
  const method = (config.method || 'get').toLowerCase();
  const data = config.data ? JSON.parse(config.data) : {};
  const params = parseParams(config);

  // ==================== AUTH ====================
  if (url === '/auth/login' && method === 'post') {
    const user = db
      .getAll('users')
      .find((u) => u.email === data.email && u.password === data.password);
    if (!user) return err(401, 'Invalid email or password');
    const { password, ...userSafe } = user;
    return ok({
      token: fakeToken(user),
      user: { ...userSafe, id: user.userId },
    });
  }

  if (url === '/auth/register' && method === 'post') {
    const exists = db.getAll('users').find((u) => u.email === data.email);
    if (exists) return err(409, 'Email already registered');
    const userId = db.nextId('users');
    const user = {
      userId,
      name: data.name,
      email: data.email,
      phone: data.phone,
      role: data.role || 'CUSTOMER',
      password: data.password,
    };
    db.insert('users', user);
    // Auto-create customer record if role is CUSTOMER
    if (user.role === 'CUSTOMER') {
      db.insert('customers', {
        customerId: db.nextId('customers'),
        userId: user.userId,
        name: user.name,
        email: user.email,
        phone: user.phone,
        dob: data.dob || '',
        address: data.address || '',
        kycStatus: 'Pending',
        segment: 'Retail',
        status: 'Active',
      });
    }
    return ok({ message: 'Registered successfully', userId });
  }

  if (url === '/auth/me' && method === 'get') {
    return ok({ message: 'OK' });
  }

  if (url === '/auth/logout' && method === 'post') {
    return ok({ message: 'Logged out' });
  }

  if (url === '/auth/change-password' && method === 'post') {
    return ok({ message: 'Password changed' });
  }

  // ==================== CUSTOMERS ====================
  if (url === '/customers' && method === 'get') {
    return ok(db.getAll('customers'));
  }
  if (url === '/customers' && method === 'post') {
    const customer = { customerId: db.nextId('customers'), kycStatus: 'Pending', status: 'Active', ...data };
    db.insert('customers', customer);
    return ok(customer);
  }
  let m = matchPath(url, '/customers/:id');
  if (m && method === 'get') {
    const c = db.findById('customers', 'customerId', m.id);
    return c ? ok(c) : err(404, 'Customer not found');
  }
  if (m && method === 'put') {
    const updated = db.update('customers', 'customerId', m.id, data);
    return updated ? ok(updated) : err(404, 'Not found');
  }
  if (m && method === 'delete') {
    db.delete('customers', 'customerId', m.id);
    return ok({ message: 'Deleted' });
  }
  m = matchPath(url, '/customers/:id/kyc');
  if (m && method === 'patch') {
    const updated = db.update('customers', 'customerId', m.id, { kycStatus: data.status });
    return ok(updated);
  }

  // ==================== APPLICATIONS ====================
  if (url === '/applications' && method === 'get') {
    let apps = db.getAll('applications');
    if (params.status) {
      const statuses = params.status.split(',');
      apps = apps.filter((a) => statuses.includes(a.status));
    }
    return ok(apps);
  }
  if (url === '/applications' && method === 'post') {
    const customer = db.findById('customers', 'customerId', data.customerId);
    const product = db.findById('products', 'productId', data.productId);
    const app = {
      applicationId: db.nextId('applications'),
      ...data,
      customerName: customer?.name || '',
      productName: product?.name || '',
      status: 'Draft',
      applicationDate: new Date().toISOString(),
    };
    db.insert('applications', app);
    return ok(app);
  }
  m = matchPath(url, '/applications/:id');
  if (m && method === 'get') {
    const a = db.findById('applications', 'applicationId', m.id);
    return a ? ok(a) : err(404, 'Not found');
  }
  if (m && method === 'put') {
    const updated = db.update('applications', 'applicationId', m.id, data);
    return updated ? ok(updated) : err(404, 'Not found');
  }
  m = matchPath(url, '/applications/customer/:customerId');
  if (m && method === 'get') {
    const apps = db.filter(
      'applications',
      (a) => a.customerId === parseInt(m.customerId)
    );
    return ok(apps);
  }
  m = matchPath(url, '/applications/:id/submit');
  if (m && method === 'post') {
    const updated = db.update('applications', 'applicationId', m.id, {
      status: 'Submitted',
    });
    return ok(updated);
  }
  m = matchPath(url, '/applications/:id/approve');
  if (m && method === 'post') {
    const updated = db.update('applications', 'applicationId', m.id, {
      status: 'Approved',
      decisionDate: new Date().toISOString(),
      ...data,
    });
    return ok(updated);
  }
  m = matchPath(url, '/applications/:id/reject');
  if (m && method === 'post') {
    const updated = db.update('applications', 'applicationId', m.id, {
      status: 'Rejected',
      decisionDate: new Date().toISOString(),
      ...data,
    });
    return ok(updated);
  }
  m = matchPath(url, '/applications/:id/return');
  if (m && method === 'post') {
    const updated = db.update('applications', 'applicationId', m.id, {
      status: 'Draft',
      ...data,
    });
    return ok(updated);
  }
  m = matchPath(url, '/applications/:id/documents');
  if (m && method === 'get') {
    const docs = db.filter(
      'documents',
      (d) => d.applicationId === parseInt(m.id)
    );
    return ok(docs);
  }
  if (m && method === 'post') {
    const doc = {
      documentId: db.nextId('documents'),
      applicationId: parseInt(m.id),
      documentType: data.documentType || 'Other',
      fileURI: 'mock://uploaded.pdf',
      uploadedDate: new Date().toISOString(),
      verificationStatus: 'Pending',
    };
    db.insert('documents', doc);
    return ok(doc);
  }
  m = matchPath(url, '/applications/:id/appraisal');
  if (m && method === 'post') {
    const appraisal = {
      appraisalId: db.nextId('appraisals'),
      applicationId: parseInt(m.id),
      appraisedDate: new Date().toISOString(),
      ...data,
    };
    db.insert('appraisals', appraisal);
    db.update('applications', 'applicationId', m.id, { status: 'UnderReview' });
    return ok(appraisal);
  }
  if (m && method === 'get') {
    const a = db.filter('appraisals', (x) => x.applicationId === parseInt(m.id));
    return ok(a[0] || null);
  }

  // Documents verify
  m = matchPath(url, '/documents/:id/verify');
  if (m && method === 'patch') {
    const updated = db.update('documents', 'documentId', m.id, {
      verificationStatus: data.status,
    });
    return ok(updated);
  }

  // ==================== APPROVALS ====================
  if (url === '/approvals/pending' && method === 'get') {
    const pending = db.filter('applications', (a) =>
      ['Submitted', 'UnderReview'].includes(a.status)
    );
    return ok(pending);
  }

  // ==================== PRODUCTS ====================
  if (url === '/products' && method === 'get') {
    let products = db.getAll('products');
    if (params.status) products = products.filter((p) => p.status === params.status);
    return ok(products);
  }
  if (url === '/products' && method === 'post') {
    const product = { productId: db.nextId('products'), ...data };
    db.insert('products', product);
    return ok(product);
  }
  m = matchPath(url, '/products/:id');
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
  m = matchPath(url, '/products/:id/interest-rules');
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
    };
    db.insert('interestRules', rule);
    return ok(rule);
  }
  m = matchPath(url, '/products/:id/charge-rules');
  if (m && method === 'get') {
    return ok(db.filter('chargeRules', (r) => r.productId === parseInt(m.id)));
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

  // ==================== LOAN ACCOUNTS ====================
  if (url === '/loan-accounts' && method === 'get') {
    let accounts = db.getAll('loanAccounts');
    if (params.status) accounts = accounts.filter((a) => a.status === params.status);
    return ok(accounts);
  }
  if (url === '/loan-accounts' && method === 'post') {
    const app = db.findById('applications', 'applicationId', data.applicationId);
    const customer = app ? db.findById('customers', 'customerId', app.customerId) : null;
    const loanId = db.nextId('loanAccounts');
    const account = {
      loanAccountId: loanId,
      loanNumber: `LN${new Date().getFullYear()}${String(loanId).padStart(4, '0')}`,
      customerId: app?.customerId,
      customerName: customer?.name || '',
      disbursedAmount: 0,
      outstandingAmount: data.sanctionedAmount,
      status: 'Active',
      ...data,
    };
    db.insert('loanAccounts', account);
    return ok(account);
  }
  m = matchPath(url, '/loan-accounts/:id');
  if (m && method === 'get') {
    return ok(db.findById('loanAccounts', 'loanAccountId', m.id));
  }
  m = matchPath(url, '/loan-accounts/customer/:customerId');
  if (m && method === 'get') {
    return ok(
      db.filter('loanAccounts', (a) => a.customerId === parseInt(m.customerId))
    );
  }
  m = matchPath(url, '/loan-accounts/:id/close');
  if (m && method === 'post') {
    const updated = db.update('loanAccounts', 'loanAccountId', m.id, {
      status: 'Closed',
    });
    return ok(updated);
  }
  m = matchPath(url, '/loan-accounts/:id/disburse');
  if (m && method === 'post') {
    const account = db.findById('loanAccounts', 'loanAccountId', m.id);
    const disb = {
      disbursementId: db.nextId('disbursements'),
      loanAccountId: parseInt(m.id),
      ...data,
      status: 'Posted',
    };
    db.insert('disbursements', disb);
    if (account) {
      db.update('loanAccounts', 'loanAccountId', m.id, {
        disbursedAmount: (account.disbursedAmount || 0) + parseFloat(data.amount),
      });
    }
    return ok(disb);
  }
  m = matchPath(url, '/loan-accounts/:id/disbursements');
  if (m && method === 'get') {
    return ok(
      db.filter('disbursements', (d) => d.loanAccountId === parseInt(m.id))
    );
  }
  m = matchPath(url, '/loan-accounts/:id/schedule');
  if (m && method === 'get') {
    return ok(db.filter('schedules', (s) => s.loanAccountId === parseInt(m.id)));
  }
  m = matchPath(url, '/loan-accounts/:id/schedule/generate');
  if (m && method === 'post') {
    const account = db.findById('loanAccounts', 'loanAccountId', m.id);
    if (!account) return err(404, 'Loan account not found');
    // Clear existing
    db.data.schedules = db.data.schedules.filter(
      (s) => s.loanAccountId !== parseInt(m.id)
    );
    const schedule = generateSchedule(
      account.sanctionedAmount,
      account.interestRate,
      account.tenureMonths,
      account.startDate
    );
    schedule.forEach((item) => {
      db.insert('schedules', {
        scheduleId: db.nextId('schedules'),
        loanAccountId: parseInt(m.id),
        ...item,
      });
    });
    return ok({ message: 'Schedule generated', count: schedule.length });
  }
  m = matchPath(url, '/loan-accounts/:id/repayments');
  if (m && method === 'get') {
    return ok(
      db.filter('repayments', (r) => r.loanAccountId === parseInt(m.id))
    );
  }
  if (m && method === 'post') {
    const repayment = {
      repaymentId: db.nextId('repayments'),
      loanAccountId: parseInt(m.id),
      component: 'Principal',
      status: 'Posted',
      ...data,
    };
    db.insert('repayments', repayment);
    // Reduce outstanding
    const account = db.findById('loanAccounts', 'loanAccountId', m.id);
    if (account) {
      db.update('loanAccounts', 'loanAccountId', m.id, {
        outstandingAmount: Math.max(
          0,
          (account.outstandingAmount || 0) - parseFloat(data.amount)
        ),
      });
    }
    return ok(repayment);
  }
  m = matchPath(url, '/loan-accounts/:id/accruals');
  if (m && method === 'get') {
    return ok(db.filter('accruals', (a) => a.loanAccountId === parseInt(m.id)));
  }
  if (m && method === 'post') {
    const account = db.findById('loanAccounts', 'loanAccountId', m.id);
    const days =
      (new Date(data.periodEnd) - new Date(data.periodStart)) /
      (1000 * 60 * 60 * 24);
    const interest = account
      ? ((account.outstandingAmount || 0) * (account.interestRate / 100) * days) / 365
      : 0;
    const accrual = {
      accrualId: db.nextId('accruals'),
      loanAccountId: parseInt(m.id),
      ...data,
      interestAmount: Math.round(interest * 100) / 100,
      postedDate: new Date().toISOString(),
    };
    db.insert('accruals', accrual);
    return ok(accrual);
  }

  // ==================== COLLECTIONS ====================

  // ── Backend-aligned endpoints (delinquency-collection-npa-service) ──────────

  // POST /collections/sync-status/:loanId?dpd=
  m = matchPath(url, '/collections/sync-status/:loanId');
  if (m && method === 'post') {
    const dpd = parseInt(params.dpd || 0);
    const loanId = parseInt(m.loanId);
    let bucket, status;
    if (dpd <= 30) { bucket = '0-30'; status = 'ACTIVE'; }
    else if (dpd <= 60) { bucket = '31-60'; status = 'ACTIVE'; }
    else if (dpd <= 90) { bucket = '61-90'; status = 'ACTIVE'; }
    else { bucket = '90+'; status = 'NPA'; }

    const existing = db.filter('delinquency', (d) => d.loanAccountId === loanId)[0];
    if (existing) {
      db.update('delinquency', 'delinquencyId', existing.delinquencyId, {
        daysPastDue: dpd,
        bucket,
        status,
      });
    } else {
      const account = db.findById('loanAccounts', 'loanAccountId', loanId);
      db.insert('delinquency', {
        delinquencyId: db.nextId('delinquency'),
        loanAccountId: loanId,
        loanNumber: account?.loanNumber || `LN${String(loanId).padStart(8, '0')}`,
        customerName: account?.customerName || 'Unknown',
        phone: '',
        daysPastDue: dpd,
        bucket,
        overdueAmount: account?.emiAmount || 0,
        status,
        lastActionDate: null,
      });
    }
    return ok({
      loanId,
      dpd,
      currentBucket: bucket,
      accountStatus: status,
      message: `Delinquency status updated. Bucket assigned: ${bucket}`,
    });
  }

  // POST /collections/actions  (flat body: { loanAccountId, actionType, notes })
  if (url === '/collections/actions' && method === 'post') {
    const action = {
      actionId: db.nextId('collectionActions'),
      loanAccountId: parseInt(data.loanAccountId),
      actionType: data.actionType,
      notes: data.notes,
      actionDate: new Date().toISOString(),
    };
    db.insert('collectionActions', action);
    // Reflect last action date on the delinquency record
    const rec = db.filter('delinquency', (d) => d.loanAccountId === parseInt(data.loanAccountId))[0];
    if (rec) {
      db.update('delinquency', 'delinquencyId', rec.delinquencyId, {
        lastActionDate: action.actionDate,
      });
    }
    return ok('Collection action recorded successfully');
  }

  // GET /collections/history/:loanId
  m = matchPath(url, '/collections/history/:loanId');
  if (m && method === 'get') {
    const history = db.filter(
      'collectionActions',
      (a) => a.loanAccountId === parseInt(m.loanId)
    );
    if (history.length === 0)
      return err(404, `No collection history found for Loan ID: ${m.loanId}`);
    return ok(history);
  }

  // ── Legacy / display endpoints (no direct backend counterpart) ────────────────

  if (url === '/collections/delinquency' && method === 'get') {
    return ok(db.getAll('delinquency'));
  }
  if (url === '/collections/overdue' && method === 'get') {
    return ok(db.getAll('delinquency'));
  }
  m = matchPath(url, '/collections/delinquency/:id');
  if (m && method === 'get') {
    return ok(
      db.filter('delinquency', (d) => d.loanAccountId === parseInt(m.id))
    );
  }
  m = matchPath(url, '/collections/:id/actions');
  if (m && method === 'get') {
    return ok(
      db.filter('collectionActions', (a) => a.loanAccountId === parseInt(m.id))
    );
  }
  if (m && method === 'post') {
    const action = {
      actionId: db.nextId('collectionActions'),
      loanAccountId: parseInt(m.id),
      ...data,
    };
    db.insert('collectionActions', action);
    return ok(action);
  }
  m = matchPath(url, '/collections/:id/bucket');
  if (m && method === 'patch') {
    return ok({ message: 'Bucket updated' });
  }

  // ==================== REPORTS ====================
  if (url === '/reports/dashboard' && method === 'get') {
    const customers = db.getAll('customers');
    const loans = db.getAll('loanAccounts');
    const apps = db.getAll('applications');
    const users = db.getAll('users');
    const products = db.getAll('products');
    const npa = loans.filter((l) => l.status === 'NPA').length;
    return ok({
      totalCustomers: customers.length,
      activeLoans: loans.filter((l) => l.status === 'Active').length,
      totalDisbursed: loans.reduce((s, l) => s + (l.disbursedAmount || 0), 0),
      npaPercentage: loans.length ? ((npa / loans.length) * 100).toFixed(2) : 0,
      totalProducts: products.length,
      pendingApprovals: apps.filter((a) =>
        ['Submitted', 'UnderReview'].includes(a.status)
      ).length,
      totalUsers: users.length,
      todaysCollections: db
        .getAll('repayments')
        .filter((r) => {
          const today = new Date().toDateString();
          return new Date(r.paidDate).toDateString() === today;
        })
        .reduce((s, r) => s + r.amount, 0),
    });
  }
  if (url === '/reports/disbursements' && method === 'get') {
    const disbs = db.getAll('disbursements').map((d) => {
      const acc = db.findById('loanAccounts', 'loanAccountId', d.loanAccountId);
      return {
        ...d,
        loanNumber: acc?.loanNumber,
        customerName: acc?.customerName,
      };
    });
    return ok(disbs);
  }
  if (url === '/reports/delinquency' && method === 'get') {
    return ok(db.getAll('delinquency'));
  }
  if (url === '/reports/npa' && method === 'get') {
    return ok(db.filter('delinquency', (d) => d.bucket === '90+'));
  }
  if (url === '/reports/portfolio' && method === 'get') {
    const loans = db.getAll('loanAccounts');
    return ok({
      totalLoans: loans.length,
      activeLoans: loans.filter((l) => l.status === 'Active').length,
      totalSanctioned: loans.reduce((s, l) => s + (l.sanctionedAmount || 0), 0),
      totalOutstanding: loans.reduce((s, l) => s + (l.outstandingAmount || 0), 0),
      totalDisbursed: loans.reduce((s, l) => s + (l.disbursedAmount || 0), 0),
    });
  }
  if (url === '/ledger/entries' && method === 'get') {
    return ok(db.getAll('ledgerEntries'));
  }

  // ==================== NOTIFICATIONS ====================
  if (url === '/notifications' && method === 'get') {
    return ok(db.getAll('notifications'));
  }
  if (url === '/notifications/unread-count' && method === 'get') {
    const count = db.filter('notifications', (n) => n.status !== 'Read').length;
    return ok({ count });
  }
  if (url === '/notifications/read-all' && method === 'patch') {
    db.data.notifications.forEach((n) => (n.status = 'Read'));
    db.save();
    return ok({ message: 'All marked as read' });
  }
  m = matchPath(url, '/notifications/:id/read');
  if (m && method === 'patch') {
    db.update('notifications', 'notificationId', m.id, { status: 'Read' });
    return ok({ message: 'Marked as read' });
  }

  // ==================== USERS ====================
  if (url === '/users' && method === 'get') {
    return ok(
      db.getAll('users').map((u) => {
        const { password, ...rest } = u;
        return rest;
      })
    );
  }
  if (url === '/users' && method === 'post') {
    const exists = db.getAll('users').find((u) => u.email === data.email);
    if (exists) return err(409, 'Email already exists');
    const user = { userId: db.nextId('users'), ...data };
    db.insert('users', user);
    const { password, ...rest } = user;
    return ok(rest);
  }
  m = matchPath(url, '/users/:id');
  if (m && method === 'get') {
    const u = db.findById('users', 'userId', m.id);
    if (!u) return err(404, 'Not found');
    const { password, ...rest } = u;
    return ok(rest);
  }
  if (m && method === 'put') {
    const updated = db.update('users', 'userId', m.id, data);
    if (!updated) return err(404, 'Not found');
    const { password, ...rest } = updated;
    return ok(rest);
  }
  if (m && method === 'delete') {
    db.delete('users', 'userId', m.id);
    return ok({ message: 'Deleted' });
  }

  // ==================== AUDIT LOGS ====================
  if (url === '/audit-logs' && method === 'get') {
    return ok(db.getAll('auditLogs'));
  }

  // ==================== FALLBACK ====================
  console.warn(`[Mock API] No handler for ${method.toUpperCase()} ${url}`);
  return err(404, `Mock endpoint not implemented: ${method.toUpperCase()} ${url}`);
};
