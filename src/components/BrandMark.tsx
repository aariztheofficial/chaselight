/** ChaseLight logo (the owner's artwork) on a dark tile so it reads in both themes. */
export function LogoIcon({ size = 36 }: { size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-[22%] bg-[#0B0B0D]"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <img src="/logo-mark.png" alt="" width={size * 0.8} height={size * 0.53} style={{ width: size * 0.8, height: 'auto' }} />
    </span>
  );
}

export default function BrandMark({ size = 36, light = false }: { size?: number; light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoIcon size={size} />
      <span className={`text-lg font-semibold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>ChaseLight</span>
    </span>
  );
}
