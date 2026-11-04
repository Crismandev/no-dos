import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'danger' | 'ghost' | 'subtle';
  size?: 'sm' | 'md';
  icon?: ReactNode;
  /** Etiqueta accesible obligatoria para botones de solo icono. */
  label?: string;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'ghost', size = 'md', icon, label, children, className = '', type = 'button', title, ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={`btn btn-${variant} btn-${size} ${!children ? 'btn-icon' : ''} ${className}`}
      aria-label={!children ? label ?? title : undefined}
      title={title ?? label}
      {...props}
    >
      {icon && <span className="btn-glyph" aria-hidden="true">{icon}</span>}
      {children}
    </button>
  )
);
Button.displayName = 'Button';