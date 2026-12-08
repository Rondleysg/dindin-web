import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cardKeys } from '@features/cards/use-cards';
import { dashboardKeys } from '@features/dashboard/use-dashboard';
import { movementKeys } from '@features/movements/use-movements';
import { peopleKeys } from '@features/people/people-keys';
import {
  createRecurrence,
  deleteRecurrence,
  type IRecurrenceInput,
  listRecurrences,
  updateRecurrence,
} from './recurrences-api';

export const recurrenceKeys = { all: ['recurrences'] as const };

export function useRecurrences() {
  return useQuery({ queryKey: recurrenceKeys.all, queryFn: listRecurrences });
}

/**
 * Mudar uma recorrência reclassifica o extrato: o que ela reconhece, o rateio
 * padrão, a fatura prevista, o saldo das pessoas e o resumo do mês.
 */
function useInvalidateRecurrences() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [recurrenceKeys.all, movementKeys.all, cardKeys.all, peopleKeys.all, dashboardKeys.all].map(
        (queryKey) => queryClient.invalidateQueries({ queryKey }),
      ),
    );
}

export function useCreateRecurrence() {
  const invalidate = useInvalidateRecurrences();
  return useMutation({ mutationFn: createRecurrence, onSuccess: invalidate });
}

export function useUpdateRecurrence() {
  const invalidate = useInvalidateRecurrences();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<IRecurrenceInput> }) =>
      updateRecurrence(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteRecurrence() {
  const invalidate = useInvalidateRecurrences();
  return useMutation({ mutationFn: deleteRecurrence, onSuccess: invalidate });
}
