import { matchableText, suggestRulePattern } from './rule-pattern';

describe('suggestRulePattern', () => {
  it.each([
    ['UBER *TRIP 8F3K2 12/11', 'UBER TRIP'],
    ['Padaria São João Ltda 0001', 'PADARIA SAO JOAO'],
    ['123 456', ''],
    ['IFOOD 123 PEDIDO', 'IFOOD'],
    ['Transferência enviada pelo Pix|Maria de Fátima Souza', 'MARIA DE FATIMA'],
    ['Compra no débito|CASA DAS QUENTINHAS', 'CASA DAS QUENTINHAS'],
    ['PIX ENVIADO|12345', 'PIX ENVIADO'],
  ])('%s → %s', (description, expected) => {
    expect(suggestRulePattern(description)).toBe(expected);
  });

  it('a sugestão sempre aparece na descrição, do jeito que a API compara', () => {
    const description = 'Transferência Recebida|ZÉ *SILVA 12';
    expect(matchableText(description)).toContain(suggestRulePattern(description));
  });
});

describe('matchableText', () => {
  it('tira acento, sobe a caixa e troca pontuação por espaço', () => {
    expect(matchableText(' café|são  *joão. ')).toBe('CAFE SAO JOAO');
  });
});
