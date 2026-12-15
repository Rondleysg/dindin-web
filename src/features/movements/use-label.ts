import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cardKeys } from '@features/cards/use-cards';
import { dashboardKeys } from '@features/dashboard/use-dashboard';
import { peopleKeys } from '@features/people/people-keys';
import { setLabel } from './movements-api';
import { movementKeys } from './use-movements';

/** Grava o apelido: o nome muda no extrato, na fatura e na cobrança das pessoas. */
export function useSetLabel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ movementId, label }: { movementId: string; label: string | null }) =>
      setLabel(movementId, label),
    onSuccess: () =>
      Promise.all(
        [movementKeys.all, cardKeys.all, peopleKeys.all, dashboardKeys.all].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
}
