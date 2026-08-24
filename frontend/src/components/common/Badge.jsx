import React from 'react';
import { getStatusBadgeVariant } from '../../utils/formatters';

const variantStyles = {
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
  secondary: 'bg-slate-100 text-slate-700 border-slate-200',
  primary: 'bg-sky-50 text-sky-700 border-sky-200',
  default: 'bg-gray-100 text-gray-700 border-gray-200',
};

export const Badge = ({ children, variant, status, className = '' }) => {
  const chosenVariant = variant || (status ? getStatusBadgeVariant(status) : 'default');
  const style = variantStyles[chosenVariant] || variantStyles.default;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style} ${className}`}
    >
      {children || status}
    </span>
  );
};

export default Badge;
