import { useId } from 'react';
import type { ComponentProps, ReactNode } from 'react';

export function Button({
  variant = 'secondary',
  type = 'button',
  className = '',
  ...props
}: ComponentProps<'button'> & { variant?: 'primary' | 'secondary' | 'ghost' }) {
  return (
    <button
      {...props}
      type={type}
      className={`sa-button ${className}`}
      data-variant={variant}
    />
  );
}

export function Card({
  tone = 'surface',
  className = '',
  ...props
}: ComponentProps<'div'> & { tone?: 'surface' | 'raised' | 'orbital' }) {
  return <div {...props} className={`sa-card ${className}`} data-tone={tone} />;
}

type BadgeTone =
  'available' | 'discovery' | 'success' | 'warning' | 'danger' | 'locked';

export function Badge({
  tone,
  children,
}: {
  tone: BadgeTone;
  children: ReactNode;
}) {
  return (
    <span className="sa-badge" data-tone={tone}>
      <span aria-hidden="true" />
      {children}
    </span>
  );
}

export function ProgressBar({
  label,
  value,
  max = 100,
  valueText,
}: {
  label: string;
  value: number;
  max?: number;
  valueText?: string;
}) {
  const id = useId();
  return (
    <div className="sa-progress">
      <label htmlFor={id}>{label}</label>
      <span aria-hidden="true">{valueText ?? `${value} / ${max}`}</span>
      <progress id={id} value={value} max={max} aria-valuetext={valueText} />
    </div>
  );
}
