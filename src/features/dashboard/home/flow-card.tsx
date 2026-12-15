import { useId, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { FlowBars } from '@shared/ui/charts';
import { ChevronDownIcon } from '@shared/ui/icons';
import { DURATION, EASE_OUT } from '@shared/ui/motion/presets';
import { Panel } from '@shared/ui/panel';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { type IDashboard } from '../dashboard-api';
import { flowConclusion } from './conclusions';
import { flowOf } from './flow';
import { MonthDetails } from './month-details';

/**
 * Para onde vai a receita do mês, com os valores projetados, e embaixo os
 * detalhes do mês recolhidos: abrem ao clicar e começam sempre fechados.
 */
export function FlowCard({ summary }: { readonly summary: IDashboard }) {
  const { formatCents } = useMoneyFormat();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const flow = flowOf(summary);

  return (
    <div className="space-y-4">
      {flow.sources.length > 0 && flow.targets.length > 0 && (
        <Panel
          title="para onde vai a receita"
          conclusion={flowConclusion(flow)}
          axis="o que entra e o que sai no mês, contando o que ainda está previsto"
        >
          <FlowBars
            sources={flow.sources}
            targets={flow.targets}
            format={formatCents}
            label="o que entra no mês e para onde vai"
          />
        </Panel>
      )}
      <div className="flex justify-center">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={detailsId}
          onClick={() => setOpen((now) => !now)}
          className="flex items-center gap-2 rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-semibold transition-transform hover:bg-raised active:scale-97"
        >
          {open ? 'esconder detalhes do mês' : 'ver detalhes do mês'}
          <motion.span
            aria-hidden
            animate={{ rotate: open ? 180 : 0 }}
            transition={{ duration: DURATION.slide, ease: EASE_OUT }}
            className="inline-flex"
          >
            <ChevronDownIcon className="size-4" />
          </motion.span>
        </button>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={detailsId}
            key="details"
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: DURATION.slide, ease: EASE_OUT }}
            className="overflow-hidden"
          >
            <MonthDetails summary={summary} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
