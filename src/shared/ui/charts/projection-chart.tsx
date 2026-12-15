import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { formatShortDate } from '@shared/lib/format';
import { MinusIcon, PlusIcon } from '@shared/ui/icons';
import { DURATION, EASE_OUT } from '@shared/ui/motion/presets';
import { ChartTooltip, TooltipRow } from './chart-tooltip';

export interface IProjectionPoint {
  /** `2026-12-09`. */
  readonly date: string;
  readonly cents: number;
}

export interface IProjectionMark {
  readonly date: string;
  /** `in`: dinheiro que entrou (aplicação); `out`: que saiu (resgate). */
  readonly kind: 'in' | 'out';
  /** `aplicou em CDB X`. */
  readonly label: string;
  readonly cents: number;
}

const WIDTH = 100;
const HEIGHT = 100;
/** Folga no topo, para a linha não encostar na borda. */
const HEADROOM = 0.88;
const GRID = [0.25, 0.5, 0.75] as const;

const dayOf = (civil: string): number => Date.parse(`${civil}T12:00:00Z`) / 86_400_000;

/** Um ponto da régua do ponteiro: um dia com foto, com marca, ou os dois. */
interface IStop {
  readonly date: string;
  readonly point: IProjectionPoint | null;
  readonly marks: readonly IProjectionMark[];
}

/**
 * Uma linha no tempo: o realizado cheio, com uma área suave embaixo, e um
 * trecho previsto tracejado depois. As datas ficam na proporção do tempo
 * (fotos com dias de intervalo não viram vizinhas). Marcas são bolinhas
 * sobre a linha nos dias em que dinheiro entrou (+) ou saiu (−), para
 * explicar os saltos. O ponteiro, ou as setas com foco, anda pelos dias com
 * foto ou marca e mostra o saldo e o que aconteceu. `step` desenha em
 * degraus, para saldos que só mudam quando algo acontece.
 */
export function ProjectionChart({
  points,
  projected = [],
  marks = [],
  today,
  format,
  axisFormat,
  label,
  step = false,
}: {
  readonly points: readonly IProjectionPoint[];
  readonly projected?: readonly IProjectionPoint[];
  readonly marks?: readonly IProjectionMark[];
  readonly today: string;
  /** O valor inteiro, no detalhe. */
  readonly format: (cents: number) => string;
  /** O valor curto, no eixo (`R$ 1,2 mil`). */
  readonly axisFormat: (cents: number) => string;
  readonly label: string;
  readonly step?: boolean;
}) {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last || points.length < 2) return null;

  const end = projected.at(-1)?.date ?? last.date;
  const span = Math.max(1, dayOf(end) - dayOf(first.date));
  const inRange = marks.filter((mark) => mark.date >= first.date && mark.date <= last.date);
  const max = Math.max(1, ...points.map((p) => p.cents), ...projected.map((p) => p.cents));
  const x = (date: string): number => ((dayOf(date) - dayOf(first.date)) / span) * WIDTH;
  const y = (cents: number): number => HEIGHT - (Math.max(0, cents) / max) * HEIGHT * HEADROOM;
  const path = (list: readonly IProjectionPoint[]): string =>
    list
      .map((p, i) => {
        const px = x(p.date);
        const py = y(p.cents);
        if (i === 0) return `M${px},${py}`;
        return step ? `H${px} V${py}` : `L${px},${py}`;
      })
      .join(' ');

  /** Onde a marca encosta na linha: entre as duas fotos em volta dela. */
  const yAt = (date: string): number => {
    const after = points.findIndex((p) => p.date >= date);
    const right = points[after === -1 ? points.length - 1 : after]!;
    const left = points[Math.max(0, after - 1)]!;
    if (step || right.date === left.date) return y(right.date === date ? right.cents : left.cents);
    const t = (dayOf(date) - dayOf(left.date)) / (dayOf(right.date) - dayOf(left.date));
    return y(left.cents + (right.cents - left.cents) * t);
  };

  const line = path(points);
  const area = `${line} L${x(last.date)},${HEIGHT} L${x(first.date)},${HEIGHT} Z`;
  const ahead = projected.length > 0 ? path([last, ...projected]) : null;

  const stops: IStop[] = [...new Set([...points.map((p) => p.date), ...inRange.map((m) => m.date)])]
    .sort()
    .map((date) => ({
      date,
      point: points.find((p) => p.date === date) ?? null,
      marks: inRange.filter((m) => m.date === date),
    }));
  const pick = (event: PointerEvent<HTMLDivElement>): void => {
    const box = event.currentTarget.getBoundingClientRect();
    const at = ((event.clientX - box.left) / box.width) * WIDTH;
    let best = 0;
    stops.forEach((stop, index) => {
      if (Math.abs(x(stop.date) - at) < Math.abs(x(stops[best]!.date) - at)) best = index;
    });
    setHover(best);
  };
  const move = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const from = hover ?? stops.length - 1;
    const next = from + (event.key === 'ArrowRight' ? 1 : -1);
    setHover(Math.min(stops.length - 1, Math.max(0, next)));
  };
  const shown = hover === null ? null : stops[hover]!;
  const middle = new Date(((dayOf(first.date) + dayOf(end)) / 2) * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const todayX = today >= first.date && today <= end ? x(today) : null;

  return (
    // Altura fixa: o SVG estica na largura, e sem ela ficaria tão alto quanto largo.
    <div className="flex flex-col gap-2">
      <div
        role="img"
        aria-label={label}
        tabIndex={0}
        onPointerMove={pick}
        onPointerLeave={() => setHover(null)}
        onKeyDown={move}
        onBlur={() => setHover(null)}
        className="relative h-52 cursor-crosshair sm:h-64 rounded-field outline-none focus-visible:ring-2 focus-visible:ring-focus"
      >
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          className="size-full overflow-visible"
        >
          {GRID.map((f) => (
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
          <motion.path
            d={area}
            className="fill-series-1/10"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: DURATION.draw * 0.6 }}
          />
          <motion.path
            d={line}
            fill="none"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            className="stroke-series-1"
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: DURATION.draw, ease: EASE_OUT }}
          />
          {ahead && (
            <motion.path
              d={ahead}
              fill="none"
              strokeWidth={2}
              strokeDasharray="4 4"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className="stroke-series-1/60"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: DURATION.draw }}
            />
          )}
        </svg>
        {/* Os valores do eixo, em cima de cada linha da grade. */}
        {GRID.map((f) => (
          <span
            key={f}
            aria-hidden
            className="pointer-events-none absolute left-0 -translate-y-full pb-0.5 text-[10px] text-ink-muted tabular-nums"
            style={{ top: `${f * 100}%` }}
          >
            {axisFormat(((1 - f) / HEADROOM) * max)}
          </span>
        ))}
        {todayX !== null && (
          <span
            aria-hidden
            className="absolute inset-y-0 w-px bg-line"
            style={{ left: `${todayX}%` }}
          />
        )}
        {stops.flatMap((stop) =>
          stop.marks.length === 0
            ? []
            : [
                <motion.span
                  key={stop.date}
                  aria-hidden
                  data-mark={stop.marks.some((m) => m.kind === 'in') ? 'in' : 'out'}
                  className="absolute grid size-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-surface bg-ink text-canvas"
                  style={{ left: `${x(stop.date)}%`, top: `${yAt(stop.date)}%` }}
                  initial={reduce ? false : { scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{
                    delay: DURATION.draw * (x(stop.date) / WIDTH) + 0.2,
                    type: 'spring',
                    stiffness: 400,
                    damping: 20,
                  }}
                >
                  {stop.marks.some((m) => m.kind === 'in') ? (
                    <PlusIcon className="size-3" strokeWidth={3} />
                  ) : (
                    <MinusIcon className="size-3" strokeWidth={3} />
                  )}
                </motion.span>,
              ],
        )}
        <motion.span
          aria-hidden
          className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-series-1"
          style={{ left: `${x(last.date)}%`, top: `${y(last.cents)}%` }}
          initial={reduce ? false : { scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: DURATION.draw, type: 'spring', stiffness: 400, damping: 20 }}
        />
        {shown && (
          <>
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 w-px bg-ink/40"
              style={{ left: `${x(shown.date)}%` }}
            />
            <ChartTooltip
              left={x(shown.date)}
              top={shown.point ? y(shown.point.cents) : yAt(shown.date)}
              title={shown.date === today ? 'hoje' : formatShortDate(shown.date)}
            >
              {shown.point && (
                <TooltipRow swatch="bg-series-1" value={format(shown.point.cents)} label="saldo" />
              )}
              {shown.marks.map((mark) => (
                <TooltipRow
                  key={`${mark.kind}-${mark.label}-${mark.cents}`}
                  value={`${mark.kind === 'in' ? '+' : '−'} ${format(mark.cents)}`}
                  label={mark.label}
                />
              ))}
            </ChartTooltip>
          </>
        )}
      </div>
      <div className="flex justify-between text-[11px] text-ink-muted" aria-hidden>
        <span>{formatShortDate(first.date)}</span>
        <span>{formatShortDate(middle)}</span>
        <span>{end === today ? 'hoje' : formatShortDate(end)}</span>
      </div>
    </div>
  );
}
