import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { setSession } from '@features/auth/session-store';
import {
  createApiToken,
  deleteAccount,
  exportData,
  listApiTokens,
  listAuditEvents,
  revokeApiToken,
} from './settings-api';
import { downloadJson } from './download-json';

export const auditKeys = { all: ['audit'] as const };

export function useAuditEvents() {
  return useQuery({ queryKey: auditKeys.all, queryFn: listAuditEvents });
}

/** Baixa o JSON e relê a auditoria, que ganhou o registro da exportação. */
export function useExportData() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const data = await exportData();
      downloadJson(data, `dindin-${data.exportedAt.slice(0, 10)}.json`);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: auditKeys.all }),
  });
}

/**
 * Depois de apagar tudo, não sobra sessão nem dado: o cache inteiro vai
 * embora, e a rota protegida leva à tela de entrar, que diz o que houve.
 */
export function useDeleteAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => {
      queryClient.clear();
      setSession({ status: 'anonymous', reason: 'account-deleted' });
    },
    onError: () => queryClient.invalidateQueries({ queryKey: auditKeys.all }),
  });
}

export const apiTokenKeys = { all: ['api-tokens'] as const };

export function useApiTokens() {
  return useQuery({ queryKey: apiTokenKeys.all, queryFn: listApiTokens });
}

/** Criar e revogar mudam a lista e ganham registro nos acessos. */
function useTokenMutation<TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: apiTokenKeys.all }),
        queryClient.invalidateQueries({ queryKey: auditKeys.all }),
      ]),
  });
}

export function useCreateApiToken() {
  return useTokenMutation(createApiToken);
}

export function useRevokeApiToken() {
  return useTokenMutation(revokeApiToken);
}
