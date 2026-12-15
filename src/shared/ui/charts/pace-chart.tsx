import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { DURATION, EASE_OUT } from '@shared/ui/motion/presets';
import { ChartTooltip, TooltipRow } from './chart-tooltip';
import { projectPace } from './pace-projection';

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
 * dia; o marcador de hoje fica no fim da área. Dali até o fim do mês, uma
 * reta tracejada mostra onde o gasto chega no ritmo de hoje.
 * Linhas e pontos não esticam.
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

  const projected = projectPace(days, today);
  const max = Math.max(
    1,
    projected ?? 0,
    ...days.map((d) => Math.max(d.cents ?? 0, d.averageCents)),
  );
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
    // Num card mais alto que o conteúdo, o gráfico cresce e ocupa o espaço.
    <div className="flex flex-1 flex-col gap-2">
      <div
        role="img"
        aria-label={label}
        tabIndex={0}
        onPointerMove={pick}
        onPointerLeave={() => setHover(null)}
        onKeyDown={step}
        onBlur={() => setHover(null)}
        className="relative min-h-36 flex-1 cursor-crosshair rounded-field outline-none focus-visible:ring-2 focus-visible:ring-focus"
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
          {projected !== null && lastSpent && (
            <motion.path
              d={`M${lastSpent[0]},${lastSpent[1]} L${WIDTH},${y(projected)}`}
              fill="none"
              strokeWidth={2}
              strokeDasharray="4 4"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className="stroke-series-2/60"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: DURATION.draw + 0.2 }}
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
            <ChartTooltip
              left={(x(hover) / WIDTH) * 100}
              top={
                (Math.min(y(shown.cents ?? shown.averageCents), y(shown.averageCents)) / HEIGHT) *
                100
              }
              title={`dia ${shown.day}`}
            >
              {shown.cents !== null && (
                <TooltipRow swatch="bg-series-2" value={format(shown.cents)} label="gasto" />
              )}
              <TooltipRow swatch="bg-canvas/60" value={format(shown.averageCents)} label="média" />
            </ChartTooltip>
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
