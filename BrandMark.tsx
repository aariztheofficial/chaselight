export default function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="14" fill="#13222B" />
        <circle cx="32" cy="32" r="12" fill="#F2A900" />
        <circle cx="32" cy="32" r="20" fill="none" stroke="#F2A900" strokeWidth="3" opacity="0.45" />
      </svg>
      <span className="text-lg font-semibold tracking-tight text-ink">ChaseLight</span>
    </span>
  );
}
