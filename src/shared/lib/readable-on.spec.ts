import { readableOn, toHexColor } from './readable-on';

describe('toHexColor', () => {
  it('põe o # e expande o hex curto', () => {
    expect(toHexColor('EF294B')).toBe('#ef294b');
    expect(toHexColor('#abc')).toBe('#aabbcc');
  });

  it('o que não é hex vira null', () => {
    expect(toHexColor(null)).toBeNull();
    expect(toHexColor('')).toBeNull();
    expect(toHexColor('red')).toBeNull();
    expect(toHexColor('12345')).toBeNull();
  });
});

describe('readableOn', () => {
  it('texto claro sobre cor escura', () => {
    expect(readableOn('000000')).toBe('light');
    expect(readableOn('#820ad1')).toBe('light');
    expect(readableOn('ec7000')).toBe('dark');
  });

  it('texto escuro sobre cor clara', () => {
    expect(readableOn('ffffff')).toBe('dark');
    expect(readableOn('#ffd60a')).toBe('dark');
  });

  it('sem cor válida, null', () => {
    expect(readableOn(null)).toBeNull();
    expect(readableOn('azul')).toBeNull();
  });
});
