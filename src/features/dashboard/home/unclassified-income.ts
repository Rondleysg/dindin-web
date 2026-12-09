/** O extrato do mês inteiro, com os filtros dados. */
export function monthStatementLink(month: string, filters: Record<string, string> = {}): string {
  const [year, monthNumber] = month.split('-').map(Number) as [number, number];
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const params = new URLSearchParams({
    ...filters,
    de: `${month}-01`,
    ate: `${month}-${String(lastDay).padStart(2, '0')}`,
  });
  return `/extrato?${params.toString()}`;
}

/** O extrato do mês, só com as entradas que ainda esperam classificação. */
export function unclassifiedIncomeLink(month: string): string {
  return monthStatementLink(month, { classificacao: 'UNCLASSIFIED' });
}

/** O extrato do mês, só com os gastos ainda sem categoria. */
export function uncategorizedLink(month: string): string {
  return monthStatementLink(month, { classificacao: 'EXPENSE', categoria: 'none' });
}
