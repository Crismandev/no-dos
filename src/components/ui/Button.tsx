import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'danger' | 'ghost';
  icon?: ReactNode;
}

export const Button = ({ variant = 'ghost', icon, children, className = '', ...props }: ButtonProps) => (
  <button className={`icon-btn ${variant} ${className}`} {...props}>
    {icon && <span>{icon}</span>}
    {children}
  </button>
);