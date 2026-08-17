import type { InputHTMLAttributes } from 'react';

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  onChange: (value: string) => void;
}

export const Input = ({ value, onChange, placeholder, ...props }: InputProps) => (
  <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} {...props} />
);
