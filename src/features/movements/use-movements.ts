import { useInfiniteQuery } from '@tanstack/react-query';
import { listMovements, type IMovementFilters } from './movements-api';

export const movementKeys = {
  all: ['movements'] as const,
  list: (filters: IMovementFilters) => ['movements', filters] as const,
};

/** O extrato em páginas: "carregar mais" busca a próxima até acabar. */
export function useMovements(filters: IMovementFilters) {
  return useInfiniteQuery({
    queryKey: movementKeys.list(filters),
    queryFn: ({ pageParam }) => listMovements(filters, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.page * last.pageSize < last.total ? last.page + 1 : undefined,
  });
}
