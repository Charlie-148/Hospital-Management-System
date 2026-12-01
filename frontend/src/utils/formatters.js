export const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return 'N/A';
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return 'N/A';
  }
};

export const formatDateTime = (dateString) => {
  if (!dateString) return 'N/A';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return 'N/A';
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'N/A';
  }
};

export const formatCurrency = (amount) => {
  if (amount === undefined || amount === null || isNaN(amount)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
};

export const formatRole = (role) => {
  if (!role) return '';
  return String(role)
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
};

export const getStatusBadgeVariant = (status) => {
  switch (String(status).toUpperCase()) {
    case 'ACTIVE':
    case 'COMPLETED':
    case 'PAID':
    case 'UP':
    case 'APPROVED':
    case 'HIRED':
      return 'success';
    case 'SCHEDULED':
    case 'PENDING':
    case 'PARTIAL':
    case 'SUBMITTED':
    case 'UNDER_REVIEW':
    case 'SHORTLISTED':
    case 'INTERVIEW':
      return 'warning';
    case 'CANCELLED':
    case 'REFUNDED':
    case 'DOWN':
    case 'EXPIRED':
    case 'NO_SHOW':
    case 'REJECTED':
      return 'danger';
    case 'INACTIVE':
    case 'ON_HOLD':
    case 'ARCHIVED':
      return 'secondary';
    default:
      return 'default';
  }
};
