import { clsx } from 'clsx';

/** A marca do Dindin: o nome em minúsculas, pesado, com a moeda amarela no lugar do pingo. */
export function Wordmark({ className }: { readonly className?: string }) {
  return (
    <span
      className={clsx('inline-flex items-baseline font-extrabold tracking-tight', className)}
      aria-label="dindin"
    >
      <span aria-hidden>d</span>
      <span aria-hidden className="relative">
        ı
        <span className="absolute -top-[0.18em] left-1/2 size-[0.32em] -translate-x-1/2 rounded-full bg-brand ring-2 ring-current" />
      </span>
      <span aria-hidden>ndin</span>
    </span>
  );
}
