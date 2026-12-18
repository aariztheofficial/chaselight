import type { ReactNode } from 'react';

type Tone = 'error' | 'success' | 'info';

const styles: Record<Tone, string> = {
  error: 'border-overdue/30 bg-overdue-tint text-overdue',
  success: 'border-paid/30 bg-paid-tint text-paid',
  info: 'border-line bg-paper text-ink-soft',
};

export default function Alert({ tone = 'info', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-3 py-3 text-sm ${styles[tone]}`}>
      {children}
    </div>
  );
}
