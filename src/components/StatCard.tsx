import type { ReactNode } from 'react';

export default function StatCard({
  label,
  value,
  sub,
  tone = 'default',
  icon,
}: {
  label: string;
  value: ReactNode;
  sub?: string;
  tone?: 'default' | 'danger' | 'good';
  icon?: ReactNode;
}) {
  const color = tone === 'danger' ? 'text-overdue' : tone === 'good' ? 'text-paid' : 'text-ink';
  const iconBg = tone === 'danger' ? 'bg-overdue-tint text-overdue' : tone === 'good' ? 'bg-paid-tint text-paid' : 'bg-signal-tint text-accent';
  return (
    <div className="card flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3">
      {icon && (
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full sm:h-10 sm:w-10 ${iconBg}`} aria-hidden="true">
          {icon}
        </span>
      )}
      <div className="min-w-0 max-w-full">
        <p className="text-sm text-ink-soft">{label}</p>
        <p className={`mt-0.5 break-words text-xl font-bold tracking-tight tabular-nums md:text-2xl ${color}`}>{value}</p>
        {sub && <p className="mt-0.5 text-xs text-ink-mute md:text-sm">{sub}</p>}
      </div>
    </div>
  );
}
