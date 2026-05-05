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
  return new Date(dateString).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
};

export const formatDateTime = (dateString) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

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

// Generate amortization schedule
export const generateSchedule = (principal, annualRate, tenureMonths, startDate) => {
  const emi = calculateEMI(principal, annualRate, tenureMonths);
  const monthlyRate = annualRate / 12 / 100;
  const schedule = [];
  let balance = principal;
  const start = new Date(startDate || Date.now());

  for (let i = 1; i <= tenureMonths; i++) {
    const interest = balance * monthlyRate;
    const principalPaid = emi - interest;
    balance = Math.max(0, balance - principalPaid);
    const dueDate = new Date(start);
    dueDate.setMonth(dueDate.getMonth() + i);

    schedule.push({
      installmentNo: i,
      dueDate: dueDate.toISOString().split('T')[0],
      principalDue: Math.round(principalPaid * 100) / 100,
      interestDue: Math.round(interest * 100) / 100,
      totalDue: Math.round(emi * 100) / 100,
      balance: Math.round(balance * 100) / 100,
      status: 'Due',
    });
  }
  return schedule;
};

export const getStatusBadgeClass = (status) => {
  const map = {
    Active: 'badge-success',
    Approved: 'badge-success',
    Verified: 'badge-success',
    Paid: 'badge-success',
    Posted: 'badge-success',
    Submitted: 'badge-info',
    UnderReview: 'badge-info',
    Initiated: 'badge-info',
    Pending: 'badge-warning',
    Draft: 'badge-secondary',
    Due: 'badge-warning',
    Overdue: 'badge-danger',
    Rejected: 'badge-danger',
    NPA: 'badge-danger',
    Closed: 'badge-secondary',
    Failed: 'badge-danger',
  };
  return map[status] || 'badge-secondary';
};
