import { cardKeys } from '@features/cards/use-cards';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { movementKeys } from '@features/movements/use-movements';
import { accountKeys } from '@features/accounts/use-accounts';
import { createConnection, listConnections, syncConnection } from './connections-api';

export const connectionKeys = { all: ['connections'] as const };

export function useConnections() {
  return useQuery({ queryKey: connectionKeys.all, queryFn: listConnections });
}

/** Conectar ou sincronizar muda as contas e o extrato: tudo é relido. */
function useInvalidateAfterSync() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: connectionKeys.all }),
      queryClient.invalidateQueries({ queryKey: movementKeys.all }),
      queryClient.invalidateQueries({ queryKey: cardKeys.all }),
      queryClient.invalidateQueries({ queryKey: accountKeys.all }),
    ]);
}

export function useCreateConnection() {
  const invalidate = useInvalidateAfterSync();
  return useMutation({ mutationFn: createConnection, onSuccess: invalidate });
}

export function useSyncConnection() {
  const invalidate = useInvalidateAfterSync();
  return useMutation({ mutationFn: syncConnection, onSettled: invalidate });
}
