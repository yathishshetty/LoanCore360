export const formatCurrency = (amount, currency = 'INR') => {
  if (amount == null || isNaN(amount)) return '-';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
};

export const formatDate = (dateString) => {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
};

export const formatDateTime = (dateString) => {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const todayIso = () => new Date().toISOString().split('T')[0];

// EMI calculation - reducing balance
export const calculateEMI = (principal, annualRate, tenureMonths) => {
  if (!principal || !annualRate || !tenureMonths) return 0;
  const monthlyRate = annualRate / 12 / 100;
  if (monthlyRate === 0) return principal / tenureMonths;
  const emi =
    (principal * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) /
    (Math.pow(1 + monthlyRate, tenureMonths) - 1);
  return Math.round(emi * 100) / 100;
};

export const getStatusBadgeClass = (status) => {
  if (!status) return 'badge-secondary';
  const s = String(status).toUpperCase();
  const successKeys = ['ACTIVE', 'APPROVED', 'VERIFIED', 'PAID', 'POSTED', 'SUCCESS'];
  const dangerKeys = ['REJECTED', 'NPA', 'FAILED', 'OVERDUE', 'BLACKLISTED', '90+'];
  const warningKeys = ['PENDING', 'DUE', 'WAIVED', 'INITIATED', '61-90', '31-60'];
  const infoKeys = ['SUBMITTED', 'UNDER_REVIEW', 'UNDERREVIEW', '0-30'];
  const secondaryKeys = ['DRAFT', 'CLOSED', 'INACTIVE', 'RETIRED'];

  if (successKeys.includes(s)) return 'badge-success';
  if (dangerKeys.includes(s)) return 'badge-danger';
  if (warningKeys.includes(s)) return 'badge-warning';
  if (infoKeys.includes(s)) return 'badge-info';
  if (secondaryKeys.includes(s)) return 'badge-secondary';
  return 'badge-secondary';
};

export const formatStatusLabel = (status) => {
  if (!status) return '-';
  return String(status)
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (l) => l.toUpperCase());
};

// Unwrap a Spring backend ApiResponse {success,message,data} to its data, else passthrough
export const unwrap = (response) => {
  if (response && typeof response === 'object' && 'data' in response && 'success' in response) {
    return response.data;
  }
  return response;
};
