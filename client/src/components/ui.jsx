import { Minus, Plus } from 'lucide-react';

export const field =
  'min-h-11 w-full rounded-lg border border-line-strong bg-white px-3.5 py-2.5 text-[14px] outline-none placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20';

export const primaryBtn =
  'inline-flex min-h-11 items-center justify-center rounded-full bg-brand px-6 py-2.5 text-[13px] font-semibold tracking-[0.01em] text-white transition-colors duration-150 hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40';

export const Page = ({ children }) => (
  <div className="mx-auto max-w-[1280px] px-4 py-8 md:px-8 md:py-12">{children}</div>
);

export const Notice = ({ children, tone }) => (
  <div className={`mt-5 rounded-xl border p-5 text-[14px] ${tone === 'error' ? 'border-red-300 bg-red-50 text-red-900' : 'border-line bg-white text-muted'}`} role={tone === 'error' ? 'alert' : undefined}>
    {children}
  </div>
);

export function Stepper({ value, max, onChange }) {
  const btn = 'grid h-11 w-11 place-items-center rounded-full text-ink hover:bg-sand disabled:opacity-40';
  return (
    <div className="inline-flex items-center rounded-full border border-line-strong bg-white">
      <button type="button" aria-label="Decrease quantity" disabled={value <= 1} onClick={() => onChange(value - 1)} className={btn}>
        <Minus size={16} strokeWidth={1.75} />
      </button>
      <span className="w-8 text-center text-[14px] font-semibold" aria-live="polite">{value}</span>
      <button type="button" aria-label="Increase quantity" disabled={value >= max} onClick={() => onChange(value + 1)} className={btn}>
        <Plus size={16} strokeWidth={1.75} />
      </button>
    </div>
  );
}

export const MapSkeleton = ({ className = 'h-72' }) => (
  <div className={`grid animate-pulse place-items-center rounded-xl border border-line bg-sand-deep text-[13px] text-muted ${className}`}>Loading map...</div>
);

export const Chip = ({ children, tone }) => (
  <span className={`rounded-full border px-3 py-1 text-[12px] font-semibold ${tone === 'warn' ? 'border-amber-400 bg-amber-50 text-amber-900' : tone === 'good' ? 'border-green-700/30 bg-green-50 text-green-900' : 'border-line-strong bg-white'}`}>{children}</span>
);
