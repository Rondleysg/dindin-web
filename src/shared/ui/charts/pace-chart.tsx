import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { DURATION, EASE_OUT } from '@shared/ui/motion/presets';

export interface IPacePoint {
  readonly day: number;
  readonly cents: number | null;
  readonly averageCents: number;
}

const WIDTH = 100;
const HEIGHT = 100;
/** Folga no topo, para a linha não encostar na borda. */
const HEADROOM = 0.9;

/**
 * O ritmo de gasto: a área do meu gasto acumulado contra a linha da média.
 * Uma linha vertical acompanha o ponteiro (ou as setas, com foco) e mostra o
 * dia; o marcador de hoje fica no fim da área. Linhas e pontos não esticam.
 */
export function PaceChart({
  days,
  today,
  format,
  label,
}: {
  readonly days: readonly IPacePoint[];
  readonly today: number | null;
  readonly format: (cents: number) => string;
  readonly label: string;
}) {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);
  if (days.length < 2) return null;

  const max = Math.max(1, ...days.map((d) => Math.max(d.cents ?? 0, d.averageCents)));
  const x = (index: number): number => (index / (days.length - 1)) * WIDTH;
  const y = (cents: number): number => HEIGHT - (cents / max) * HEIGHT * HEADROOM;
  const line = (points: readonly [number, number][]): string =>
    points.map(([px, py], i) => `${i === 0 ? 'M' : 'L'}${px},${py}`).join(' ');

  const average = line(days.map((d, i) => [x(i), y(d.averageCents)]));
  const spent = days.flatMap((d, i) =>
    d.cents === null ? [] : [[x(i), y(d.cents)] as [number, number]],
  );
  const lastSpent = spent.at(-1);
  const area =
    spent.length > 1 ? `${line(spent)} L${lastSpent![0]},${HEIGHT} L0,${HEIGHT} Z` : null;
  const todayIndex = today === null ? null : today - 1;

  const pick = (event: PointerEvent<HTMLDivElement>): void => {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left) / box.width;
    setHover(Math.min(days.length - 1, Math.max(0, Math.round(ratio * (days.length - 1)))));
  };
  const step = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const from = hover ?? todayIndex ?? days.length - 1;
    const next = from + (event.key === 'ArrowRight' ? 1 : -1);
    setHover(Math.min(days.length - 1, Math.max(0, next)));
  };
  const shown = hover === null ? null : days[hover]!;

  return (
    <div className="space-y-2">
      <div
        role="img"
        aria-label={label}
        tabIndex={0}
        onPointerMove={pick}
        onPointerLeave={() => setHover(null)}
        onKeyDown={step}
        onBlur={() => setHover(null)}
        className="relative h-36 cursor-crosshair rounded-field outline-none focus-visible:ring-2 focus-visible:ring-focus"
      >
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          className="size-full overflow-visible"
        >
          {[0.25, 0.5, 0.75].map((f) => (
            <line
              key={f}
              x1={0}
              x2={WIDTH}
              y1={HEIGHT * f}
              y2={HEIGHT * f}
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
              className="stroke-line"
            />
          ))}
          {area && (
            <motion.path
              d={area}
              className="fill-series-2/10"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.5 }}
            />
          )}
          <motion.path
            d={average}
            fill="none"
            strokeWidth={2}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="stroke-ink-muted/60"
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: DURATION.draw, ease: EASE_OUT }}
          />
          {spent.length > 1 && (
            <motion.path
              d={line(spent)}
              fill="none"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              className="stroke-series-2"
              initial={reduce ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: DURATION.draw, delay: 0.2, ease: EASE_OUT }}
            />
          )}
        </svg>
        {todayIndex !== null && lastSpent && (
          <>
            <span
              aria-hidden
              className="absolute inset-y-0 w-px bg-line"
              style={{ left: `${(x(todayIndex) / WIDTH) * 100}%` }}
            />
            <motion.span
              aria-hidden
              className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-series-2"
              style={{
                left: `${(lastSpent[0] / WIDTH) * 100}%`,
                top: `${(lastSpent[1] / HEIGHT) * 100}%`,
              }}
              initial={reduce ? false : { scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 1.1, type: 'spring', stiffness: 400, damping: 20 }}
            />
          </>
        )}
        {shown && hover !== null && (
          <>
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 w-px bg-ink/40"
              style={{ left: `${(x(hover) / WIDTH) * 100}%` }}
            />
            <div
              role="status"
              className="pointer-events-none absolute top-0 z-10 min-w-36 -translate-x-1/2 rounded-field border border-line bg-surface px-3 py-2 text-xs shadow-lg"
              style={{ left: `${Math.min(85, Math.max(15, (x(hover) / WIDTH) * 100))}%` }}
            >
              <p className="font-semibold text-ink-muted">dia {shown.day}</p>
              {shown.cents !== null && (
                <p className="flex items-center gap-2">
                  <span className="h-0.5 w-3 rounded-full bg-series-2" />
                  <span className="font-bold tabular-nums">{format(shown.cents)}</span>
                  <span className="text-ink-muted">gasto</span>
                </p>
              )}
              <p className="flex items-center gap-2">
                <span className="h-0.5 w-3 rounded-full bg-ink-muted" />
                <span className="font-bold tabular-nums">{format(shown.averageCents)}</span>
                <span className="text-ink-muted">média</span>
              </p>
            </div>
          </>
        )}
      </div>
      <div className="flex justify-between text-[11px] text-ink-muted" aria-hidden>
        <span>dia 1</span>
        <span>dia {Math.ceil(days.length / 2)}</span>
        <span>dia {days.length}</span>
      </div>
    </div>
  );
}
