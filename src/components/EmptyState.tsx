import type { ReactNode } from 'react';

export default function EmptyState({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-signal-tint" aria-hidden="true">
        <span className="h-4 w-4 rounded-full bg-signal" />
      </span>
      <h2 className="mt-4 text-lg">{title}</h2>
      <p className="mt-1 max-w-sm text-ink-soft">{text}</p>
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}
