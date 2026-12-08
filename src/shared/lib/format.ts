/**
 * Formatação para a tela. Nada aqui calcula dinheiro: só apresenta os centavos
 * que a API devolveu.
 */

const currencyFormatters = new Map<string, Intl.NumberFormat>();

function currencyFormatter(currency: string): Intl.NumberFormat {
  let formatter = currencyFormatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency });
    currencyFormatters.set(currency, formatter);
  }
  return formatter;
}

/** `123456` → `R$ 1.234,56`. Negativo sai com o sinal: `-R$ 1.234,56`. */
export function formatCents(cents: number, currency = 'BRL'): string {
  // Intl usa espaço não separável depois do símbolo; o normal quebra menos teste e cópia.
  return currencyFormatter(currency)
    .format(cents / 100)
    .replace(/\u00a0/g, ' ');
}

/** Valor de um lançamento: `+ R$ 10,00` entra, `− R$ 10,00` sai. */
export function formatSignedCents(cents: number, currency = 'BRL'): string {
  const absolute = formatCents(Math.abs(cents), currency);
  if (cents > 0) return `+ ${absolute}`;
  if (cents < 0) return `− ${absolute}`;
  return absolute;
}

/** Data civil (`YYYY-MM-DD`) lida como meio-dia UTC: o fuso de quem abre a tela não muda o dia. */
function civilToDate(civil: string): Date {
  return new Date(`${civil}T12:00:00Z`);
}

const dayHeading = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const shortDate = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'UTC',
});

const fullDate = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});

const dateTime = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

/** `2026-12-07` → `seg., 7 de dez. de 2026`. */
export function formatDayHeading(civil: string): string {
  return dayHeading.format(civilToDate(civil));
}

/** `2026-12-12` → `12/12`. */
export function formatShortDate(civil: string): string {
  return shortDate.format(civilToDate(civil));
}

/** Instante ISO → `01/12/2027`, no calendário de São Paulo. */
export function formatFullDate(iso: string): string {
  return fullDate.format(civilToDate(toCivilDate(new Date(iso))));
}

/** Instante ISO → `07/12, 14:30`, no fuso de quem abre a tela. */
export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso));
}

const civilFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** O dia de hoje (ou de `instant`) em São Paulo, como `YYYY-MM-DD`. */
export function toCivilDate(instant: Date = new Date()): string {
  return civilFormatter.format(instant);
}

/** Dias inteiros de hoje até `iso` (negativo se já passou). */
export function daysUntil(iso: string, now: Date = new Date()): number {
  return Math.floor((new Date(iso).getTime() - now.getTime()) / 86_400_000);
}
