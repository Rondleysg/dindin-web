import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createManualAccount, listAccounts } from './accounts-api';

export const accountKeys = { all: ['accounts'] as const };

export function useAccounts() {
  return useQuery({ queryKey: accountKeys.all, queryFn: listAccounts });
}

export function useCreateManualAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createManualAccount,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: accountKeys.all }),
  });
}
