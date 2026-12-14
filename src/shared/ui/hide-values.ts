import { useCallback, useEffect, useSyncExternalStore } from 'react';

/**
 * Modo "ocultar valores": troca todo valor em dinheiro por `R$ ••••`, para
 * abrir o app perto de alguém. Lembra a última escolha neste navegador.
 *
 * Estado de módulo, como a sessão: qualquer componente lê sem precisar de
 * provider, e todos redesenham juntos quando o modo muda.
 */
const STORAGE_KEY = 'dindin:ocultar-valores';

const listeners = new Set<() => void>();

function readStored(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

let hidden = readStored();

function setHidden(next: boolean): void {
  hidden = next;
  try {
    if (next) localStorage.setItem(STORAGE_KEY, '1');
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Sem localStorage (aba privada bloqueada): vale só até fechar a aba.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Volta ao que está guardado. Para os testes, que trocam o `localStorage` entre um e outro. */
export function resetHideValues(): void {
  hidden = readStored();
  listeners.forEach((listener) => listener());
}

export function useHideValues(): { readonly hidden: boolean; readonly toggle: () => void } {
  const current = useSyncExternalStore(
    subscribe,
    () => hidden,
    () => false,
  );
  const toggle = useCallback(() => setHidden(!hidden), []);
  return { hidden: current, toggle };
}

/** Um campo de texto com o foco: ali o `H` maiúsculo é digitação, não atalho. */
function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  );
}

/** `Shift+H` liga e desliga o modo, menos com o foco num campo. Montado uma vez, no layout. */
export function useHideValuesShortcut(): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (!event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key !== 'H' && event.key !== 'h') return;
      if (isTyping(event.target)) return;
      event.preventDefault();
      setHidden(!hidden);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
