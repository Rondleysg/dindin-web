import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { setSession } from '@features/auth/session-store';
import { deleteAccount, exportData, listAuditEvents } from './settings-api';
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
