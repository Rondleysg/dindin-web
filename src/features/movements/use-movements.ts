import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { accountKeys } from '@features/accounts/use-accounts';
import { dashboardKeys } from '@features/dashboard/use-dashboard';
import {
  createManualMovement,
  deleteMovement,
  getMovementSummary,
  listMovements,
  type IMovementFilters,
} from './movements-api';

export const movementKeys = {
  all: ['movements'] as const,
  list: (filters: IMovementFilters) => ['movements', filters] as const,
  reviewCount: ['movements', 'review-count'] as const,
  summary: (filters: IMovementFilters) => ['movements', 'summary', filters] as const,
};

/** As somas do recorte, por dia. `enabled` deixa ligar só quando for preciso. */
export function useMovementSummary(filters: IMovementFilters, enabled = true) {
  return useQuery({
    queryKey: movementKeys.summary(filters),
    queryFn: () => getMovementSummary(filters),
    enabled,
    // Trocar de mês ou de dia mantém os números na tela até chegar o novo.
    placeholderData: keepPreviousData,
  });
}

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

/** Quantos lançamentos esperam revisão: uma página de um item basta para ler o total. */
export function useReviewCount() {
  return useQuery({
    queryKey: movementKeys.reviewCount,
    queryFn: async () => (await listMovements({ review: true }, 1, 1)).total,
  });
}

/** Lançamento manual muda o extrato e o saldo da conta. */
function useInvalidateAfterManual() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: movementKeys.all }),
      queryClient.invalidateQueries({ queryKey: accountKeys.all }),
      queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
    ]);
}

export function useCreateManualMovement() {
  const invalidate = useInvalidateAfterManual();
  return useMutation({ mutationFn: createManualMovement, onSuccess: invalidate });
}

export function useDeleteMovement() {
  const invalidate = useInvalidateAfterManual();
  return useMutation({ mutationFn: deleteMovement, onSuccess: invalidate });
}
