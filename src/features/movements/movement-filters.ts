import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { type IClassification } from '@features/classification/classification-api';
import { CLASSIFICATION_LABEL } from '@features/classification/classification-labels';
import { type IMovementFilters } from './movements-api';

/** O nome de cada filtro na URL. */
const PARAM: Record<keyof IMovementFilters, string> = {
  accountId: 'conta',
  from: 'de',
  to: 'ate',
  status: 'status',
  review: 'revisar',
  classification: 'classificacao',
  categoryId: 'categoria',
};

function isClassification(value: string | null): value is IClassification {
  return value !== null && value in CLASSIFICATION_LABEL;
}

export type ISetFilter = (key: keyof IMovementFilters, value: string) => void;

/** Os filtros vivem na URL: dá para voltar, recarregar e compartilhar o recorte. */
export function useMovementFilters(): [IMovementFilters, ISetFilter] {
  const [params, setParams] = useSearchParams();
  const filters = useMemo<IMovementFilters>(() => {
    const read = (key: keyof IMovementFilters) => params.get(PARAM[key]) || undefined;
    const status = read('status');
    const classification = params.get(PARAM.classification);
    return {
      ...(read('accountId') ? { accountId: read('accountId') } : {}),
      ...(read('from') ? { from: read('from') } : {}),
      ...(read('to') ? { to: read('to') } : {}),
      ...(status === 'PENDING' || status === 'POSTED' ? { status } : {}),
      ...(read('review') === '1' ? { review: true } : {}),
      ...(isClassification(classification) ? { classification } : {}),
      ...(read('categoryId') ? { categoryId: read('categoryId') } : {}),
    };
  }, [params]);

  const setFilter: ISetFilter = (key, value) => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(PARAM[key], value);
        else next.delete(PARAM[key]);
        return next;
      },
      { replace: true },
    );
  };
  return [filters, setFilter];
}
