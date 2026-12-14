import { act, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { resetHideValues, useHideValues, useHideValuesShortcut } from './hide-values';

function Probe() {
  useHideValuesShortcut();
  const { hidden } = useHideValues();
  return (
    <>
      <p>{hidden ? 'oculto' : 'visível'}</p>
      <input aria-label="busca" />
    </>
  );
}

describe('ocultar valores', () => {
  it('lembra a escolha no localStorage', () => {
    const { result } = renderHook(() => useHideValues());
    expect(result.current.hidden).toBe(false);

    act(() => result.current.toggle());
    expect(result.current.hidden).toBe(true);
    expect(localStorage.getItem('dindin:ocultar-valores')).toBe('1');

    // Ao abrir de novo, começa do jeito que ficou.
    resetHideValues();
    expect(renderHook(() => useHideValues()).result.current.hidden).toBe(true);

    act(() => result.current.toggle());
    expect(localStorage.getItem('dindin:ocultar-valores')).toBeNull();
  });

  it('Shift+H alterna, menos com o foco num campo', async () => {
    const user = userEvent.setup();
    render(<Probe />);

    await user.keyboard('{Shift>}H{/Shift}');
    expect(screen.getByText('oculto')).toBeInTheDocument();

    await user.click(screen.getByRole('textbox', { name: 'busca' }));
    await user.keyboard('{Shift>}H{/Shift}');
    expect(screen.getByText('oculto')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'busca' })).toHaveValue('H');

    await user.click(document.body);
    await user.keyboard('{Shift>}H{/Shift}');
    expect(screen.getByText('visível')).toBeInTheDocument();
  });
});
