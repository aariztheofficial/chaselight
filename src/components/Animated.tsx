import { useCountUp } from '../lib/motion';
import { formatCents } from '../lib/format';

/** A money amount that counts up when it first appears. */
export function Money({ cents, currency }: { cents: number; currency: string }) {
  const shown = useCountUp(cents);
  return <span aria-label={formatCents(cents, currency)}>{formatCents(shown, currency)}</span>;
}

export function Count({ n }: { n: number }) {
  const shown = useCountUp(n, 700);
  return <span aria-label={String(n)}>{shown}</span>;
}
