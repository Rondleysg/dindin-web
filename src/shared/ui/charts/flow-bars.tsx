import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { clsx } from 'clsx';
import { DURATION, EASE_OUT, STAGGER } from '@shared/ui/motion/presets';
import { ChartTooltip, TooltipRow } from './chart-tooltip';

export type IFlowTone = 'series-1' | 'series-3' | 'series-4' | 'good' | 'bad' | 'muted';

export interface IFlowNode {
  readonly key: string;
  readonly label: string;
  readonly cents: number;
  readonly tone: IFlowTone;
}

const TONES: Record<IFlowTone, { fill: string; bg: string }> = {
  'series-1': { fill: 'fill-series-1', bg: 'bg-series-1' },
  'series-3': { fill: 'fill-series-3', bg: 'bg-series-3' },
  'series-4': { fill: 'fill-series-4', bg: 'bg-series-4' },
  good: { fill: 'fill-good', bg: 'bg-good' },
  bad: { fill: 'fill-bad', bg: 'bg-bad' },
  muted: { fill: 'fill-ink-muted', bg: 'bg-ink-muted' },
};

/** Espaço entre os blocos de uma coluna, em % da altura. */
const GAP = 3;
/** Distância mínima entre os rótulos de uma coluna, em % da altura. */
const LABEL_GAP = 16;

interface IPlaced {
  readonly node: IFlowNode;
  readonly top: number;
  readonly height: number;
}

/** Empilha os blocos de uma coluna, centralizados, na escala comum às duas. */
function place(nodes: readonly IFlowNode[], scale: number): IPlaced[] {
  const used = nodes.reduce((sum, node) => sum + node.cents * scale, 0) + GAP * (nodes.length - 1);
  let top = (100 - used) / 2;
  return nodes.map((node) => {
    const placed = { node, top, height: node.cents * scale };
    top += placed.height + GAP;
    return placed;
  });
}

/** O centro de cada rótulo, afastando os que ficariam um em cima do outro. */
function labelCenters(placed: readonly IPlaced[]): number[] {
  const centers = placed.map((p) => p.top + p.height / 2);
  for (let i = 1; i < centers.length; i += 1) {
    centers[i] = Math.max(centers[i]!, centers[i - 1]! + LABEL_GAP);
  }
  // Passou do fim: sobe tudo, sem passar do começo.
  const overflow = (centers.at(-1) ?? 0) - (100 - LABEL_GAP / 2);
  return overflow > 0 ? centers.map((c) => Math.max(LABEL_GAP / 2, c - overflow)) : centers;
}

interface ILink {
  readonly key: string;
  readonly from: IFlowNode;
  readonly to: IFlowNode;
  readonly cents: number;
  readonly path: string;
  /** O meio da faixa, em % da altura, para o detalhe. */
  readonly middle: number;
}

/**
 * Cada fonte se divide entre os destinos na proporção de cada um: um Sankey
 * simples, sem biblioteca. A faixa tem, nas duas pontas, a altura do valor.
 */
function linksOf(
  left: readonly IPlaced[],
  right: readonly IPlaced[],
  total: number,
  scale: number,
): ILink[] {
  const leftUsed = new Map(left.map((p) => [p.node.key, 0]));
  const rightUsed = new Map(right.map((p) => [p.node.key, 0]));
  return left.flatMap((source) =>
    right.map((target) => {
      const cents = (source.node.cents * target.node.cents) / total;
      const height = cents * scale;
      const y0 = source.top + leftUsed.get(source.node.key)!;
      const y1 = target.top + rightUsed.get(target.node.key)!;
      leftUsed.set(source.node.key, leftUsed.get(source.node.key)! + height);
      rightUsed.set(target.node.key, rightUsed.get(target.node.key)! + height);
      const path = [
        `M0,${y0}`,
        `C50,${y0} 50,${y1} 100,${y1}`,
        `L100,${y1 + height}`,
        `C50,${y1 + height} 50,${y0 + height} 0,${y0 + height}`,
        'Z',
      ].join(' ');
      return {
        key: `${source.node.key}>${target.node.key}`,
        from: source.node,
        to: target.node,
        cents,
        path,
        middle: (y0 + y1 + height) / 2,
      };
    }),
  );
}

function SideLabels({
  placed,
  format,
  align,
}: {
  readonly placed: readonly IPlaced[];
  readonly format: (cents: number) => string;
  readonly align: 'left' | 'right';
}) {
  const centers = labelCenters(placed);
  return (
    <div aria-hidden className="relative hidden sm:block">
      {placed.map((p, index) => (
        <p
          key={p.node.key}
          className={clsx(
            'absolute inset-x-0 -translate-y-1/2 leading-tight',
            align === 'right' && 'text-right',
          )}
          style={{ top: `${centers[index]}%` }}
        >
          <span className="block truncate text-xs text-ink-muted">{p.node.label}</span>
          <span className="block text-sm font-bold whitespace-nowrap tabular-nums">
            {format(p.node.cents)}
          </span>
        </p>
      ))}
    </div>
  );
}

function ListLabels({
  title,
  nodes,
  format,
}: {
  readonly title: string;
  readonly nodes: readonly IFlowNode[];
  readonly format: (cents: number) => string;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-semibold text-ink-muted">{title}</p>
      <ul className="space-y-1">
        {nodes.map((node) => (
          <li key={node.key} className="flex items-center justify-between gap-2 text-sm">
            <span className="flex min-w-0 items-center gap-1.5">
              <span
                aria-hidden
                className={clsx('size-2.5 shrink-0 rounded-sm', TONES[node.tone].bg)}
              />
              <span className="truncate">{node.label}</span>
            </span>
            <span className="font-semibold whitespace-nowrap tabular-nums">
              {format(node.cents)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * O que entra no mês, à esquerda, e para onde vai, à direita, ligados por
 * faixas. Os blocos crescem da base e depois as faixas se desenham da
 * esquerda para a direita, uma vez só, ao aparecer na tela. No celular, os
 * rótulos vão para uma lista embaixo.
 */
export function FlowBars({
  sources,
  targets,
  format,
  label,
}: {
  readonly sources: readonly IFlowNode[];
  readonly targets: readonly IFlowNode[];
  readonly format: (cents: number) => string;
  readonly label: string;
}) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState<string | null>(null);
  const total = Math.max(
    sources.reduce((sum, n) => sum + n.cents, 0),
    targets.reduce((sum, n) => sum + n.cents, 0),
  );
  if (total <= 0 || sources.length === 0 || targets.length === 0) return null;

  const scale = (100 - GAP * (Math.max(sources.length, targets.length) - 1)) / total;
  const left = place(sources, scale);
  const right = place(targets, scale);
  const links = linksOf(left, right, total, scale);
  const shown = links.find((link) => link.key === active);
  const inView = reduce
    ? { initial: false as const }
    : { initial: 'hidden', whileInView: 'shown', viewport: { once: true, margin: '-10%' } };

  const block = (p: IPlaced, index: number) => (
    <motion.span
      key={p.node.key}
      aria-hidden
      className={clsx('absolute inset-x-0 origin-bottom rounded-[3px]', TONES[p.node.tone].bg)}
      style={{ top: `${p.top}%`, height: `${p.height}%` }}
      variants={{
        hidden: { scaleY: 0 },
        shown: {
          scaleY: 1,
          transition: { duration: DURATION.bars, delay: index * STAGGER.bars, ease: EASE_OUT },
        },
      }}
    />
  );

  return (
    <div className="space-y-4">
      <motion.div
        {...inView}
        className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-[7.5rem_minmax(0,1fr)_7.5rem]"
      >
        <SideLabels placed={left} format={format} align="right" />
        <div
          role="img"
          aria-label={label}
          className="relative h-[180px] sm:h-72"
          onPointerLeave={() => setActive(null)}
        >
          <div className="absolute inset-y-0 left-0 w-2.5">{left.map(block)}</div>
          <div className="absolute inset-y-0 right-0 w-2.5">{right.map(block)}</div>
          <motion.svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-y-0 left-2.5 right-2.5 h-full w-[calc(100%-1.25rem)] overflow-visible"
            variants={{
              hidden: { clipPath: 'inset(0 100% 0 0)' },
              shown: {
                clipPath: 'inset(0 0% 0 0)',
                transition: { duration: DURATION.draw, delay: DURATION.bars * 0.6, ease: EASE_OUT },
              },
            }}
          >
            {links.map((link) => {
              const tone = link.to.tone === 'good' ? 'good' : link.from.tone;
              const opacity = active === null ? 0.28 : active === link.key ? 0.65 : 0.08;
              return (
                <path
                  key={link.key}
                  d={link.path}
                  data-link={link.key}
                  className={clsx(TONES[tone].fill, 'cursor-pointer transition-opacity')}
                  style={{ opacity, transitionDuration: `${DURATION.hover}s` }}
                  onPointerEnter={() => setActive(link.key)}
                  onClick={() => setActive((now) => (now === link.key ? null : link.key))}
                />
              );
            })}
          </motion.svg>
          {shown && (
            <ChartTooltip
              left={50}
              top={shown.middle}
              title={`${shown.from.label} → ${shown.to.label}`}
            >
              <TooltipRow value={format(shown.cents)} label="" />
            </ChartTooltip>
          )}
        </div>
        <SideLabels placed={right} format={format} align="left" />
      </motion.div>
      <div className="grid gap-4 min-[420px]:grid-cols-2 sm:hidden">
        <ListLabels title="entra" nodes={sources} format={format} />
        <ListLabels title="sai" nodes={targets} format={format} />
      </div>
    </div>
  );
}
