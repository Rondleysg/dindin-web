import { normalizeText, suggestRulePattern } from './rule-pattern';

describe('suggestRulePattern', () => {
  it.each([
    ['UBER *TRIP 8F3K2 12/11', 'UBER TRIP'],
    ['Padaria São João Ltda 0001', 'PADARIA SAO JOAO'],
    ['123 456', ''],
  ])('%s → %s', (description, expected) => {
    expect(suggestRulePattern(description)).toBe(expected);
  });
});

describe('normalizeText', () => {
  it('tira acento e sobe a caixa', () => {
    expect(normalizeText(' café  são ')).toBe('CAFE SAO');
  });
});
