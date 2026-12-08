import { cardKeys } from '@features/cards/use-cards';
import { dashboardKeys } from '@features/dashboard/use-dashboard';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { movementKeys } from '@features/movements/use-movements';
import { peopleKeys } from '@features/people/people-keys';
import {
  annotateMovement,
  annotateMovements,
  createCategory,
  deleteRule,
  type IAnnotateInput,
  type IAnnotationInput,
  listCategories,
  listRules,
  updateCategory,
} from './classification-api';

export const categoryKeys = { all: ['categories'] as const };
export const ruleKeys = { all: ['rules'] as const };

export function useCategories() {
  return useQuery({ queryKey: categoryKeys.all, queryFn: listCategories, staleTime: 60_000 });
}

export function useRules() {
  return useQuery({ queryKey: ruleKeys.all, queryFn: listRules });
}

/** Uma correção pode mudar outros lançamentos (pares, regra nova): o extrato é relido. */
function useInvalidateMovements() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: movementKeys.all }),
      queryClient.invalidateQueries({ queryKey: cardKeys.all }),
      queryClient.invalidateQueries({ queryKey: ruleKeys.all }),
      queryClient.invalidateQueries({ queryKey: peopleKeys.all }),
      queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
    ]);
}

export function useAnnotateMovement() {
  const invalidate = useInvalidateMovements();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: IAnnotateInput }) =>
      annotateMovement(id, input),
    onSuccess: invalidate,
  });
}

export function useAnnotateMovements() {
  const invalidate = useInvalidateMovements();
  return useMutation({
    mutationFn: ({ ids, input }: { ids: readonly string[]; input: IAnnotationInput }) =>
      annotateMovements(ids, input),
    onSuccess: invalidate,
  });
}

export function useDeleteRule() {
  const invalidate = useInvalidateMovements();
  return useMutation({ mutationFn: deleteRule, onSuccess: invalidate });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCategory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: { name?: string; archived?: boolean } }) =>
      updateCategory(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
  });
}
