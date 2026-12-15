import { formatMonth } from '@shared/lib/format';

const ARROW =
  'size-10 rounded-full border border-line font-bold transition-transform hover:bg-raised active:scale-95';

/** O mês por extenso e as setas para o anterior e o próximo. */
export function MonthSwitcher({
  month,
  onShift,
  as: Heading = 'h2',
}: {
  readonly month: string;
  readonly onShift: (delta: number) => void;
  readonly as?: 'h2' | 'h3';
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Heading className="text-2xl font-extrabold tracking-tight">{formatMonth(month)}</Heading>
      <div className="flex gap-2">
        <button
          type="button"
          aria-label="mês anterior"
          onClick={() => onShift(-1)}
          className={ARROW}
        >
          ‹
        </button>
        <button type="button" aria-label="próximo mês" onClick={() => onShift(1)} className={ARROW}>
          ›
        </button>
      </div>
    </div>
  );
}
