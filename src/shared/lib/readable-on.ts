const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** A cor como `#rrggbb`, ou `null` se não é um hex válido (a Pluggy manda sem `#`). */
export function toHexColor(value: string | null | undefined): string | null {
  const match = value ? HEX.exec(value.trim()) : null;
  if (!match) return null;
  const digits = match[1]!;
  const full =
    digits.length === 3
      ? digits
          .split('')
          .map((d) => d + d)
          .join('')
      : digits;
  return `#${full.toLowerCase()}`;
}

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Luminância relativa (WCAG), de 0 (preto) a 1 (branco). */
function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  return (
    0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  );
}

/**
 * Que texto lê melhor sobre a cor: `light` (claro) ou `dark` (escuro), o que
 * der mais contraste. `null` se a cor não é um hex válido.
 */
export function readableOn(color: string | null | undefined): 'light' | 'dark' | null {
  const hex = toHexColor(color);
  if (!hex) return null;
  const l = luminance(hex);
  // Contraste com o branco (1,05 / (l + 0,05)) contra o preto ((l + 0,05) / 0,05).
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.05 ? 'light' : 'dark';
}
