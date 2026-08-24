import React from 'react';
import { Loader2 } from 'lucide-react';

const variants = {
  primary: 'bg-sky-600 hover:bg-sky-700 text-white border-transparent focus:ring-sky-500 shadow-sm',
  secondary: 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300 focus:ring-sky-500 shadow-sm',
  danger: 'bg-rose-600 hover:bg-rose-700 text-white border-transparent focus:ring-rose-500 shadow-sm',
  outline: 'bg-transparent hover:bg-slate-100 text-slate-700 border-slate-300 focus:ring-sky-500',
  ghost: 'bg-transparent hover:bg-slate-100 text-slate-700 border-transparent focus:ring-sky-500',
};

const sizes = {
  sm: 'px-2.5 py-1.5 text-xs rounded',
  md: 'px-3.5 py-2 text-sm rounded-md',
  lg: 'px-4 py-2.5 text-base rounded-md',
};

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  icon: Icon,
  className = '',
  onClick,
  ...props
}) => {
  const variantClass = variants[variant] || variants.primary;
  const sizeClass = sizes[size] || sizes.md;

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`inline-flex items-center justify-center font-medium border focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${variantClass} ${sizeClass} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
      ) : Icon ? (
        <Icon className="w-4 h-4 mr-2" />
      ) : null}
      {children}
    </button>
  );
};

export default Button;
