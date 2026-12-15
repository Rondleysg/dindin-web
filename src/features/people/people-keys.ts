/** As chaves de cache das pessoas, num arquivo só delas: o extrato e a fatura também as invalidam. */
export const peopleKeys = {
  all: ['people'] as const,
  list: ['people', 'list'] as const,
  month: (month: string) => ['people', 'list', month] as const,
  detail: (id: string, month?: string) => ['people', 'detail', id, month ?? null] as const,
  settings: ['people', 'settings'] as const,
};
