// Mock database backed by localStorage
// All data persists across page reloads

const DB_KEY = 'loancore360_db';

// Seed data for first-time setup
const SEED_DATA = {
  users: [
    {
      userId: 1,
      name: 'System Admin',
      email: 'admin@bank.com',
      phone: '9999999999',
      role: 'ADMIN',
      password: 'admin123',
    },
    {
      userId: 2,
      name: 'Branch Officer',
      email: 'branch@bank.com',
      phone: '9999999998',
      role: 'BRANCH_OFFICER',
      password: 'branch123',
    },
    {
      userId: 3,
      name: 'Credit Approver',
      email: 'approver@bank.com',
      phone: '9999999997',
      role: 'APPROVER',
      password: 'approver123',
    },
    {
      userId: 4,
      name: 'Operations Officer',
      email: 'ops@bank.com',
      phone: '9999999996',
      role: 'OPERATIONS',
      password: 'ops123',
    },
    {
      userId: 5,
      name: 'Collections Officer',
      email: 'collections@bank.com',
      phone: '9999999995',
      role: 'COLLECTIONS',
      password: 'collections123',
    },
    {
      userId: 6,
      name: 'Rajesh Kumar',
      email: 'customer@bank.com',
      phone: '9876543210',
      role: 'CUSTOMER',
      password: 'customer123',
    },
  ],
  customers: [
    {
      customerId: 1,
      userId: 6,
      name: 'Rajesh Kumar',
      dob: '1990-05-15',
      email: 'customer@bank.com',
      phone: '9876543210',
      address: '123 MG Road, Bangalore',
      kycStatus: 'Verified',
      segment: 'Retail',
      status: 'Active',
    },
    {
      customerId: 2,
      name: 'Priya Sharma',
      dob: '1985-08-22',
      email: 'priya@example.com',
      phone: '9876543211',
      address: '456 Main Street, Mumbai',
      kycStatus: 'Verified',
      segment: 'Retail',
      status: 'Active',
    },
    {
      customerId: 3,
      name: 'Acme Corp Ltd',
      dob: '2010-01-01',
      email: 'finance@acme.com',
      phone: '9876543212',
      address: 'Tech Park, Hyderabad',
      kycStatus: 'Pending',
      segment: 'Corporate',
      status: 'Active',
    },
  ],
  products: [
    {
      productId: 1,
      name: 'Personal Loan',
      category: 'TermLoan',
      minAmount: 50000,
      maxAmount: 2000000,
      minTenure: 12,
      maxTenure: 60,
      interestMethod: 'Reducing',
      interestRate: 12.5,
      status: 'Active',
    },
    {
      productId: 2,
      name: 'Home Loan',
      category: 'Mortgage',
      minAmount: 500000,
      maxAmount: 50000000,
      minTenure: 60,
      maxTenure: 360,
      interestMethod: 'Reducing',
      interestRate: 8.5,
      status: 'Active',
    },
    {
      productId: 3,
      name: 'Business Overdraft',
      category: 'OD',
      minAmount: 100000,
      maxAmount: 5000000,
      minTenure: 12,
      maxTenure: 36,
      interestMethod: 'Reducing',
      interestRate: 14,
      status: 'Active',
    },
    {
      productId: 4,
      name: 'Credit Card Loan',
      category: 'CC',
      minAmount: 25000,
      maxAmount: 500000,
      minTenure: 6,
      maxTenure: 24,
      interestMethod: 'Flat',
      interestRate: 18,
      status: 'Active',
    },
  ],
  applications: [
    {
      applicationId: 1,
      customerId: 1,
      customerName: 'Rajesh Kumar',
      productId: 1,
      productName: 'Personal Loan',
      requestedAmount: 500000,
      tenureMonths: 36,
      applicationDate: '2025-01-15T10:30:00Z',
      status: 'Approved',
      purpose: 'Home renovation',
    },
    {
      applicationId: 2,
      customerId: 2,
      customerName: 'Priya Sharma',
      productId: 2,
      productName: 'Home Loan',
      requestedAmount: 3500000,
      tenureMonths: 240,
      applicationDate: '2025-02-20T14:00:00Z',
      status: 'Submitted',
      purpose: 'Purchase apartment',
    },
    {
      applicationId: 3,
      customerId: 3,
      customerName: 'Acme Corp Ltd',
      productId: 3,
      productName: 'Business Overdraft',
      requestedAmount: 1500000,
      tenureMonths: 24,
      applicationDate: '2025-03-10T09:15:00Z',
      status: 'UnderReview',
      purpose: 'Working capital',
    },
  ],
  documents: [
    {
      documentId: 1,
      applicationId: 1,
      documentType: 'PAN',
      fileURI: 'mock://pan_001.pdf',
      uploadedDate: '2025-01-15T11:00:00Z',
      verificationStatus: 'Verified',
    },
    {
      documentId: 2,
      applicationId: 1,
      documentType: 'Aadhaar',
      fileURI: 'mock://aadhaar_001.pdf',
      uploadedDate: '2025-01-15T11:05:00Z',
      verificationStatus: 'Verified',
    },
  ],
  loanAccounts: [
    {
      loanAccountId: 1,
      applicationId: 1,
      customerId: 1,
      customerName: 'Rajesh Kumar',
      loanNumber: 'LN20250001',
      sanctionedAmount: 500000,
      disbursedAmount: 500000,
      outstandingAmount: 425000,
      interestRate: 12.5,
      tenureMonths: 36,
      emiAmount: 16728,
      startDate: '2025-02-01',
      status: 'Active',
    },
    {
      loanAccountId: 2,
      applicationId: 2,
      customerId: 2,
      customerName: 'Priya Sharma',
      loanNumber: 'LN20250002',
      sanctionedAmount: 3500000,
      disbursedAmount: 3500000,
      outstandingAmount: 3280000,
      interestRate: 8.5,
      tenureMonths: 240,
      emiAmount: 30524,
      startDate: '2025-01-01',
      status: 'Active',
    },
    {
      loanAccountId: 3,
      applicationId: 3,
      customerId: 3,
      customerName: 'Acme Corp Ltd',
      loanNumber: 'LN20250003',
      sanctionedAmount: 1500000,
      disbursedAmount: 1500000,
      outstandingAmount: 1200000,
      interestRate: 14,
      tenureMonths: 24,
      emiAmount: 72118,
      startDate: '2024-10-01',
      status: 'Active',
    },
    {
      loanAccountId: 4,
      customerId: 1,
      customerName: 'Rajesh Kumar',
      loanNumber: 'LN20240004',
      sanctionedAmount: 200000,
      disbursedAmount: 200000,
      outstandingAmount: 185000,
      interestRate: 18,
      tenureMonths: 24,
      emiAmount: 9984,
      startDate: '2024-07-01',
      status: 'NPA',
    },
  ],
  disbursements: [
    {
      disbursementId: 1,
      loanAccountId: 1,
      amount: 500000,
      disbursementDate: '2025-02-01T10:00:00Z',
      mode: 'NEFT',
      status: 'Posted',
    },
  ],
  schedules: [],
  repayments: [
    {
      repaymentId: 1,
      loanAccountId: 1,
      paidDate: '2025-03-05T10:00:00Z',
      amount: 16728,
      mode: 'NetBanking',
      component: 'Principal',
      status: 'Posted',
    },
    {
      repaymentId: 2,
      loanAccountId: 1,
      paidDate: '2025-04-05T10:00:00Z',
      amount: 16728,
      mode: 'NetBanking',
      component: 'Principal',
      status: 'Posted',
    },
  ],
  accruals: [],
  appraisals: [],
  approvalStages: [],
  delinquency: [
    {
      delinquencyId: 1,
      loanAccountId: 1,
      loanNumber: 'LN20250001',
      customerName: 'Rajesh Kumar',
      phone: '9876543210',
      daysPastDue: 15,
      bucket: '0-30',
      overdueAmount: 16728,
      status: 'ACTIVE',
      lastActionDate: null,
    },
    {
      delinquencyId: 2,
      loanAccountId: 2,
      loanNumber: 'LN20250002',
      customerName: 'Priya Sharma',
      phone: '9876543211',
      daysPastDue: 45,
      bucket: '31-60',
      overdueAmount: 30524,
      status: 'ACTIVE',
      lastActionDate: '2026-04-20T11:30:00Z',
    },
    {
      delinquencyId: 3,
      loanAccountId: 3,
      loanNumber: 'LN20250003',
      customerName: 'Acme Corp Ltd',
      phone: '9876543212',
      daysPastDue: 72,
      bucket: '61-90',
      overdueAmount: 144236,
      status: 'ACTIVE',
      lastActionDate: '2026-04-28T09:15:00Z',
    },
    {
      delinquencyId: 4,
      loanAccountId: 4,
      loanNumber: 'LN20240004',
      customerName: 'Rajesh Kumar',
      phone: '9876543210',
      daysPastDue: 120,
      bucket: '90+',
      overdueAmount: 185000,
      status: 'NPA',
      lastActionDate: '2026-05-01T14:00:00Z',
    },
  ],
  collectionActions: [
    {
      actionId: 1,
      loanAccountId: 2,
      actionType: 'CALL',
      notes: 'Spoke to borrower, promised payment by month end.',
      actionDate: '2026-04-20T11:30:00Z',
    },
    {
      actionId: 2,
      loanAccountId: 3,
      actionType: 'EMAIL',
      notes: 'Sent overdue reminder email to finance@acme.com.',
      actionDate: '2026-04-28T09:15:00Z',
    },
    {
      actionId: 3,
      loanAccountId: 4,
      actionType: 'NOTICE',
      notes: 'Legal notice dispatched via registered post.',
      actionDate: '2026-05-01T14:00:00Z',
    },
  ],
  ledgerEntries: [],
  notifications: [
    {
      notificationId: 1,
      userId: 6,
      message: 'Your loan application #1 has been approved',
      category: 'Approval',
      status: 'Unread',
      createdDate: '2025-01-20T10:00:00Z',
    },
    {
      notificationId: 2,
      userId: 6,
      message: 'EMI of ₹16,728 is due on 5th April',
      category: 'EMI',
      status: 'Unread',
      createdDate: '2025-04-01T09:00:00Z',
    },
  ],
  interestRules: [],
  chargeRules: [],
  auditLogs: [
    {
      auditId: 1,
      userId: 1,
      userName: 'System Admin',
      action: 'LOGIN',
      resource: 'auth',
      timestamp: '2025-04-29T10:00:00Z',
      metadata: { ip: '127.0.0.1' },
    },
  ],
  // Counters for auto-increment IDs
  _counters: {
    users: 7,
    customers: 4,
    products: 5,
    applications: 4,
    documents: 3,
    loanAccounts: 5,
    disbursements: 2,
    schedules: 1,
    repayments: 3,
    accruals: 1,
    appraisals: 1,
    approvalStages: 1,
    delinquency: 5,
    collectionActions: 4,
    ledgerEntries: 1,
    notifications: 3,
    interestRules: 1,
    chargeRules: 1,
    auditLogs: 2,
  },
};

class MockDB {
  constructor() {
    this.load();
  }

  load() {
    const stored = localStorage.getItem(DB_KEY);
    if (stored) {
      try {
        this.data = JSON.parse(stored);
      } catch {
        this.data = { ...SEED_DATA };
        this.save();
      }
    } else {
      this.data = JSON.parse(JSON.stringify(SEED_DATA));
      this.save();
    }
  }

  save() {
    localStorage.setItem(DB_KEY, JSON.stringify(this.data));
  }

  reset() {
    this.data = JSON.parse(JSON.stringify(SEED_DATA));
    this.save();
  }

  nextId(table) {
    if (!this.data._counters[table]) this.data._counters[table] = 1;
    const id = this.data._counters[table]++;
    this.save();
    return id;
  }

  getAll(table) {
    return this.data[table] || [];
  }

  findById(table, idField, id) {
    const items = this.data[table] || [];
    return items.find((i) => i[idField] === parseInt(id) || i[idField] === id);
  }

  filter(table, predicate) {
    return (this.data[table] || []).filter(predicate);
  }

  insert(table, record) {
    if (!this.data[table]) this.data[table] = [];
    this.data[table].push(record);
    this.save();
    return record;
  }

  update(table, idField, id, updates) {
    const items = this.data[table] || [];
    const idx = items.findIndex(
      (i) => i[idField] === parseInt(id) || i[idField] === id
    );
    if (idx === -1) return null;
    items[idx] = { ...items[idx], ...updates };
    this.save();
    return items[idx];
  }

  delete(table, idField, id) {
    const items = this.data[table] || [];
    const idx = items.findIndex(
      (i) => i[idField] === parseInt(id) || i[idField] === id
    );
    if (idx === -1) return false;
    items.splice(idx, 1);
    this.save();
    return true;
  }
}

const db = new MockDB();

// Expose to window for debugging / reset
if (typeof window !== 'undefined') {
  window.__mockDB = db;
  window.resetMockDB = () => {
    db.reset();
    console.log('Mock DB reset to seed data');
  };
}

export default db;
