export const ROLES = {
  CUSTOMER: 'CUSTOMER',
  BRANCH_OFFICER: 'BRANCH_OFFICER',
  APPROVER: 'APPROVER',
  OPERATIONS: 'OPERATIONS',
  COLLECTIONS: 'COLLECTIONS',
  ADMIN: 'ADMIN',
};

export const ROLE_LABELS = {
  CUSTOMER: 'Customer',
  BRANCH_OFFICER: 'Branch Officer',
  APPROVER: 'Credit Approver',
  OPERATIONS: 'Operations Officer',
  COLLECTIONS: 'Collections Officer',
  ADMIN: 'Bank Admin',
};

export const APPLICATION_STATUS = {
  DRAFT: 'DRAFT',
  SUBMITTED: 'SUBMITTED',
  UNDER_REVIEW: 'UNDER_REVIEW',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
};

export const APPLICATION_STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'UNDER_REVIEW', label: 'Under Review' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
];

export const LOAN_STATUS = {
  ACTIVE: 'Active',
  CLOSED: 'Closed',
  NPA: 'NPA',
};

export const KYC_STATUS = {
  PENDING: 'PENDING',
  VERIFIED: 'VERIFIED',
  REJECTED: 'REJECTED',
};

export const CUSTOMER_STATUS = {
  ACTIVE: 'ACTIVE',
  BLACKLISTED: 'BLACKLISTED',
  CLOSED: 'CLOSED',
};

export const CUSTOMER_SEGMENT = {
  RETAIL: 'RETAIL',
  CORPORATE: 'CORPORATE',
};

export const SCHEDULE_STATUS = {
  DUE: 'DUE',
  PAID: 'PAID',
  OVERDUE: 'OVERDUE',
  WAIVED: 'WAIVED',
};

export const REPAYMENT_STATUS = {
  PENDING: 'PENDING',
  SUCCESS: 'SUCCESS',
  FAILED: 'FAILED',
};

export const PRODUCT_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  RETIRED: 'RETIRED',
};

// Wire values must match product-service Category enum @JsonProperty.
// label = what we render in dropdowns and tables.
export const PRODUCT_CATEGORIES = [
  { value: 'TERM_LOAN',   label: 'TermLoan' },
  { value: 'OVERDRAFT',   label: 'OverdraftLoan' },
  { value: 'CASH_CREDIT', label: 'CashCredit' },
  { value: 'MORTGAGE',    label: 'Mortgage' },
];
export const PRODUCT_CATEGORY_LABEL = Object.fromEntries(
  PRODUCT_CATEGORIES.map((c) => [c.value, c.label])
);

// Wire values must match product-service InterestMethod enum @JsonProperty.
export const INTEREST_METHODS = [
  { value: 'FLAT_RATE',     label: 'Flat' },
  { value: 'REDUCING_RATE', label: 'Reducing' },
];
export const INTEREST_METHOD_LABEL = Object.fromEntries(
  INTEREST_METHODS.map((m) => [m.value, m.label])
);

// ChargeType — no @JsonProperty → use exact Java enum names
export const CHARGE_TYPES = ['Processing', 'Prepayment', 'Penal'];

// ChargeMode — has @JsonProperty("FLAT") / @JsonProperty("PERCENT") → use uppercase
export const CHARGE_MODES = ['FLAT', 'PERCENT'];

export const APPROVAL_DECISIONS = ['APPROVE', 'REJECT', 'PENDING'];

export const VERIFICATION_STATUS = ['PENDING', 'VERIFIED', 'REJECTED'];

export const REPAYMENT_COMPONENTS = ['PRINCIPAL', 'INTEREST', 'PENALTY', 'CHARGES'];

export const ENTRY_TYPES = ['DEBIT', 'CREDIT'];

export const ACTION_TYPES = ['Call', 'Visit', 'Email', 'Notice'];

export const DOCUMENT_TYPES = [
  'ID_PROOF',
  'ADDRESS_PROOF',
  'INCOME_PROOF',
  'BANK_STATEMENT',
  'PROPERTY_DEED',
  'PHOTO',
  'OTHER',
];

export const DELINQUENCY_BUCKETS = ['0-30', '31-60', '61-90', '90+'];

export const DISBURSEMENT_MODES = ['NEFT', 'RTGS', 'Transfer'];

export const REPAYMENT_MODES = ['Cash', 'NEFT', 'UPI', 'Cheque', 'NetBanking', 'RTGS'];

export const ROLE_HOMEPAGE = {
  CUSTOMER: '/customer/dashboard',
  BRANCH_OFFICER: '/branch/dashboard',
  APPROVER: '/approver/dashboard',
  OPERATIONS: '/operations/dashboard',
  COLLECTIONS: '/collections/dashboard',
  ADMIN: '/admin/dashboard',
};

// Service prefixes via API gateway (Spring Cloud Gateway, lower-case-service-id)
export const SERVICE = {
  IDENTITY: '/identity-service',
  LOAN_APP: '/loancore360-m22',
  PRODUCT: '/product-service',
  APPRAISAL: '/appraisal-service',
  LOAN_ACCOUNT: '/loanaccountanddisbursement',
  LOAN_SERVICING: '/loan-servicing-service',
  COLLECTIONS: '/delinquency-collections-npamodule',
  GL_LEDGER: '/gl-ledger-service',
  ANALYTICS: '/loancore360-analytics',
  NOTIFICATION: '/notification-service',
};