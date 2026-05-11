// Mock database backed by localStorage
// All data persists across page reloads
// Enum values mirror the backend Spring Boot DTOs/entities so that
// when the real backend is wired up, the frontend forms keep working.

// Bumped key so cached localStorage from the old (non-aligned) schema
// is not picked up — it would still contain pre-rename values like
// `category: 'TermLoan'` and break enum comparisons.
const DB_KEY = 'loancore360_db_v2';

// Seed data for first-time setup
const SEED_DATA = {
  users: [
    {
      userId: 1,
      name: 'System Admin',
      username: 'admin',
      email: 'admin@bank.com',
      phone: '9999999999',
      role: 'ADMIN',
      password: 'admin123',
    },
    {
      userId: 2,
      name: 'Branch Officer',
      username: 'branch',
      email: 'branch@bank.com',
      phone: '9999999998',
      role: 'BRANCH_OFFICER',
      password: 'branch123',
    },
    {
      userId: 3,
      name: 'Credit Approver',
      username: 'approver',
      email: 'approver@bank.com',
      phone: '9999999997',
      role: 'APPROVER',
      password: 'approver123',
    },
    {
      userId: 4,
      name: 'Operations Officer',
      username: 'ops',
      email: 'ops@bank.com',
      phone: '9999999996',
      role: 'OPERATIONS',
      password: 'ops123',
    },
    {
      userId: 5,
      name: 'Collections Officer',
      username: 'collections',
      email: 'collections@bank.com',
      phone: '9999999995',
      role: 'COLLECTIONS',
      password: 'collections123',
    },
    {
      userId: 6,
      name: 'Rajesh Kumar',
      username: 'customer',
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
      contactInfo: 'customer@bank.com',
      email: 'customer@bank.com',
      phone: '9876543210',
      address: '123 MG Road, Bangalore',
      kycStatus: 'VERIFIED',
      segment: 'RETAIL',
      customerStatus: 'ACTIVE',
    },
    {
      customerId: 2,
      name: 'Priya Sharma',
      dob: '1985-08-22',
      contactInfo: 'priya@example.com',
      email: 'priya@example.com',
      phone: '9876543211',
      address: '456 Main Street, Mumbai',
      kycStatus: 'VERIFIED',
      segment: 'RETAIL',
      customerStatus: 'ACTIVE',
    },
    {
      customerId: 3,
      name: 'Acme Corp Ltd',
      dob: '2010-01-01',
      contactInfo: 'finance@acme.com',
      email: 'finance@acme.com',
      phone: '9876543212',
      address: 'Tech Park, Hyderabad',
      kycStatus: 'PENDING',
      segment: 'CORPORATE',
      customerStatus: 'ACTIVE',
    },
  ],
  products: [
    {
      productId: 1,
      name: 'Personal Loan',
      productCategory: 'TERM_LOAN',
      minAmount: 50000,
      maxAmount: 2000000,
      minTenure: 12,
      maxTenure: 60,
      interestMethod: 'REDUCING_RATE',
      interestRate: 12.5,
      status: 'ACTIVE',
    },
    {
      productId: 2,
      name: 'Home Loan',
      productCategory: 'MORTGAGE',
      minAmount: 500000,
      maxAmount: 50000000,
      minTenure: 60,
      maxTenure: 360,
      interestMethod: 'REDUCING_RATE',
      interestRate: 8.5,
      status: 'ACTIVE',
    },
    {
      productId: 3,
      name: 'Business Overdraft',
      productCategory: 'OVERDRAFT',
      minAmount: 100000,
      maxAmount: 5000000,
      minTenure: 12,
      maxTenure: 36,
      interestMethod: 'REDUCING_RATE',
      interestRate: 14,
      status: 'ACTIVE',
    },
    {
      productId: 4,
      name: 'Cash Credit Loan',
      productCategory: 'CASH_CREDIT',
      minAmount: 25000,
      maxAmount: 500000,
      minTenure: 6,
      maxTenure: 24,
      interestMethod: 'FLAT_RATE',
      interestRate: 18,
      status: 'ACTIVE',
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
      status: 'APPROVED',
      remarks: 'Home renovation',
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
      status: 'SUBMITTED',
      remarks: 'Purchase apartment',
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
      status: 'UNDER_REVIEW',
      remarks: 'Working capital',
    },
  ],
  documents: [
    {
      documentId: 1,
      applicationId: 1,
      documentType: 'IDENTITY_PROOF',
      fileUri: 'mock://pan_001.pdf',
      uploadedDate: '2025-01-15T11:00:00Z',
      verificationStatus: 'VERIFIED',
    },
    {
      documentId: 2,
      applicationId: 1,
      documentType: 'ADDRESS_PROOF',
      fileUri: 'mock://aadhaar_001.pdf',
      uploadedDate: '2025-01-15T11:05:00Z',
      verificationStatus: 'VERIFIED',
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
      status: 'ACTIVE',
    },
  ],
  disbursements: [
    {
      disbursementId: 1,
      loanAccountId: 1,
      amount: 500000,
      disbursementDate: '2025-02-01T10:00:00Z',
      mode: 'NEFT',
      status: 'POSTED',
    },
  ],
  schedules: [],
  repayments: [
    {
      repaymentId: 1,
      loanAccountId: 1,
      paidDate: '2025-03-05T10:00:00Z',
      amount: 16728,
      mode: 'NEFT',
      component: 'PRINCIPAL',
      status: 'SUCCESS',
    },
    {
      repaymentId: 2,
      loanAccountId: 1,
      paidDate: '2025-04-05T10:00:00Z',
      amount: 16728,
      mode: 'UPI',
      component: 'PRINCIPAL',
      status: 'SUCCESS',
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
  ],
  collectionActions: [],
  ledgerEntries: [],
  notifications: [
    {
      notificationId: 1,
      userId: 6,
      message: 'Your loan application #1 has been approved',
      category: 'APPROVAL',
      readStatus: false,
      createdAt: '2025-01-20T10:00:00Z',
    },
    {
      notificationId: 2,
      userId: 6,
      message: 'EMI of ₹16,728 is due on 5th April',
      category: 'EMI',
      readStatus: false,
      createdAt: '2025-04-01T09:00:00Z',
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
    loanAccounts: 2,
    disbursements: 2,
    schedules: 1,
    repayments: 3,
    accruals: 1,
    appraisals: 1,
    approvalStages: 1,
    delinquency: 2,
    collectionActions: 1,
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
