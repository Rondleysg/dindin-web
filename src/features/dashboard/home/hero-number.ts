import { clsx } from 'clsx';

/**
 * O tamanho do número principal de um card pelo comprimento do texto: um
 * valor de cinco dígitos não pode quebrar em duas linhas num card estreito.
 */
export function heroNumberClass(text: string): string {
  return clsx(
    'block font-extrabold tracking-tight whitespace-nowrap tabular-nums',
    text.length <= 13
      ? 'text-4xl 2xl:text-5xl'
      : text.length <= 15
        ? 'text-3xl 2xl:text-4xl'
        : 'text-2xl 2xl:text-3xl',
  );
}
