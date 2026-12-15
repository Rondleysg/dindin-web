import { useSearchParams } from 'react-router';
import { shiftMonth, toCivilDate } from './format';

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/** O mês da URL (`?mes=AAAA-MM`), ou o atual; e como andar para os lados sem empilhar histórico. */
export function useMonthParam(): { month: string; shift: (delta: number) => void } {
  const [params, setParams] = useSearchParams();
  const requested = params.get('mes');
  const month = requested && MONTH.test(requested) ? requested : toCivilDate().slice(0, 7);
  const shift = (delta: number): void => {
    setParams({ mes: shiftMonth(month, delta) }, { replace: true });
  };
  return { month, shift };
}
