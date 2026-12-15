import { type IPacePoint } from './pace-chart';

/** Onde o gasto chega no último dia, no ritmo de até hoje. */
export function projectPace(days: readonly IPacePoint[], today: number | null): number | null {
  if (today === null || today >= days.length) return null;
  const spent = days[today - 1]?.cents;
  if (spent === null || spent === undefined || spent <= 0) return null;
  return Math.round((spent / today) * days.length);
}
