import type { ReactNode } from 'react';

export default function StatCard({
  label,
  value,
  sub,
  tone = 'default',
  icon,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: 'default' | 'danger' | 'good';
  icon?: ReactNode;
}) {
  const color = tone === 'danger' ? 'text-overdue' : tone === 'good' ? 'text-paid' : 'text-ink';
  const iconBg = tone === 'danger' ? 'bg-overdue-tint text-overdue' : tone === 'good' ? 'bg-paid-tint text-paid' : 'bg-signal-tint text-accent';
  return (
    <div className="card flex items-start gap-3">
      {icon && (
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${iconBg}`} aria-hidden="true">
          {icon}
        </span>
      )}
      <div className="min-w-0">
        <p className="text-sm text-ink-soft">{label}</p>
        <p className={`mt-0.5 truncate text-xl font-semibold tracking-tight tabular-nums md:text-2xl ${color}`}>{value}</p>
        {sub && <p className="mt-0.5 text-xs text-ink-mute md:text-sm">{sub}</p>}
      </div>
    </div>
  );
}
