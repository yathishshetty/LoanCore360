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
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  UNDER_REVIEW: 'UnderReview',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};

export const LOAN_STATUS = {
  ACTIVE: 'Active',
  CLOSED: 'Closed',
  NPA: 'NPA',
};

export const KYC_STATUS = {
  PENDING: 'Pending',
  VERIFIED: 'Verified',
  REJECTED: 'Rejected',
};

export const PRODUCT_CATEGORIES = ['TermLoan', 'OD', 'CC', 'Mortgage'];

export const INTEREST_METHODS = ['Flat', 'Reducing'];

export const DELINQUENCY_BUCKETS = ['0-30', '31-60', '61-90', '90+'];

export const ROLE_HOMEPAGE = {
  CUSTOMER: '/customer/dashboard',
  BRANCH_OFFICER: '/branch/dashboard',
  APPROVER: '/approver/dashboard',
  OPERATIONS: '/operations/dashboard',
  COLLECTIONS: '/collections/dashboard',
  ADMIN: '/admin/dashboard',
};
