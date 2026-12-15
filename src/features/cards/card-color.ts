import { readableOn, toHexColor } from '@shared/lib/readable-on';
import { type ICard } from './cards-api';

/** A cor do banco do cartão e o tom do texto que lê sobre ela; `null` se o banco não tem cor. */
export function cardColorOf(card: ICard): { color: string; text: 'light' | 'dark' } | null {
  const color = toHexColor(card.institution?.primaryColor);
  const text = readableOn(color);
  return color && text ? { color, text } : null;
}
