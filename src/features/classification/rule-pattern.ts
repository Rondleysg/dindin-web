/** Sem acento, maiúsculo, espaços colapsados: como a API compara regras. */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * O trecho sugerido para a regra: as palavras da descrição, sem números de
 * pedido, datas e códigos. "UBER *TRIP 8F3K2 12/11" → "UBER TRIP".
 */
export function suggestRulePattern(description: string): string {
  return normalizeText(description)
    .replace(/[^A-Z0-9 ]/g, ' ')
    .split(' ')
    .filter((word) => word.length > 1 && /^[A-Z]+$/.test(word))
    .slice(0, 3)
    .join(' ');
}
