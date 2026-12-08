/** As chaves de cache das pessoas, num arquivo só delas: o extrato e a fatura também as invalidam. */
export const peopleKeys = {
  all: ['people'] as const,
  list: ['people', 'list'] as const,
  detail: (id: string) => ['people', 'detail', id] as const,
  settings: ['people', 'settings'] as const,
};
