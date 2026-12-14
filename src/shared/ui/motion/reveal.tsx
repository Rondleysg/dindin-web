import { type ReactNode } from 'react';
import { motion } from 'motion/react';
import { DURATION, EASE_OUT } from './presets';

/** Abaixo da dobra: aparece subindo quando chega perto da tela, uma vez só. */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  readonly children: ReactNode;
  readonly delay?: number;
  readonly className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-10%' }}
      transition={{ duration: DURATION.enter, delay, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
