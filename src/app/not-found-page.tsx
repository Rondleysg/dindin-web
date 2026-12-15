import { motion, useReducedMotion } from 'motion/react';
import { useNavigate } from 'react-router';
import { Button } from '@shared/ui/button';
import { ENTER, FIRST_LOAD } from '@shared/ui/motion/presets';

/** Endereço que não existe: o título no tamanho das outras telas e o caminho de volta. */
export function NotFoundPage() {
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  return (
    <motion.section
      variants={FIRST_LOAD}
      initial={reduce ? false : 'hidden'}
      animate="shown"
      className="flex min-h-[60dvh] flex-col items-start justify-center gap-4"
    >
      <motion.span
        variants={ENTER}
        aria-hidden
        className="text-7xl font-extrabold tracking-tight text-brand tabular-nums lg:text-8xl"
      >
        404
      </motion.span>
      <motion.div variants={ENTER} className="space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight">essa página não existe</h1>
        <p className="max-w-md text-ink-muted">
          o endereço pode ter mudado ou ter sido digitado com um errinho.
        </p>
      </motion.div>
      <motion.div variants={ENTER}>
        <Button variant="dark" onClick={() => void navigate('/')}>
          voltar ao início
        </Button>
      </motion.div>
    </motion.section>
  );
}
