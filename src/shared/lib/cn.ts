import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Junta classes e, quando duas disputam a mesma propriedade, fica a última.
 * Assim o `className` de quem usa um componente vence o padrão dele: sem
 * isso, `text-ink` e `text-canvas` juntos dependem da ordem do CSS gerado.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
