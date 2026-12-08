import { cn } from './cn';

describe('cn', () => {
  it('a classe de quem usa vence a do componente na mesma propriedade', () => {
    expect(cn('bg-transparent text-ink hover:bg-raised', 'text-canvas hover:bg-canvas/10')).toBe(
      'bg-transparent text-canvas hover:bg-canvas/10',
    );
  });

  it('não confunde tamanho de texto com cor', () => {
    expect(cn('text-sm text-ink', false, 'text-negative')).toBe('text-sm text-negative');
  });
});
