/**
 * Só letras e números, sem acento, maiúsculo, separados por um espaço: é
 * assim que a API compara regra e lançamento.
 */
export function matchableText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
}

const MAX_SUGGESTED_WORDS = 3;

function isWord(token: string): boolean {
  return token.length > 1 && /^[A-Z]+$/.test(token);
}

/** As primeiras palavras seguidas do texto, até o primeiro número ou código. */
function leadingWords(text: string): string {
  const tokens = matchableText(text).split(' ');
  const start = tokens.findIndex(isWord);
  if (start < 0) return '';
  const words: string[] = [];
  for (const token of tokens.slice(start)) {
    if (!isWord(token) || words.length === MAX_SUGGESTED_WORDS) break;
    words.push(token);
  }
  return words.join(' ');
}

/**
 * O trecho sugerido para a regra: as primeiras palavras seguidas, sem números
 * de pedido, datas e códigos. "UBER *TRIP 8F3K2 12/11" → "UBER TRIP". Em
 * "Compra no débito|CASA DAS QUENTINHAS" o tipo é igual em todos os
 * lançamentos, então a sugestão sai do que vem depois da última barra.
 */
export function suggestRulePattern(description: string): string {
  const afterBar = description.slice(description.lastIndexOf('|') + 1);
  return leadingWords(afterBar) || leadingWords(description);
}
