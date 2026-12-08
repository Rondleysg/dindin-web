import { useQuery } from '@tanstack/react-query';
import { getSetupStatus } from './auth-api';

/**
 * Se a tela de entrar deve ser a de criar conta. Sem cache entre visitas
 * (`gcTime: 0`): depois de excluir tudo, a resposta muda, e uma antiga
 * mostraria o formulário errado.
 */
export function useSetupStatus() {
  return useQuery({
    queryKey: ['auth', 'setup'],
    queryFn: getSetupStatus,
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
}
