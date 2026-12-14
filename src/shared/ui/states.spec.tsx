import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EmptyState, ErrorState, Loading, SkeletonList } from './states';

describe('estados', () => {
  it('Loading é uma região de status com o nome do que carrega', () => {
    render(
      <Loading label="carregando o extrato">
        <SkeletonList rows={2} />
      </Loading>,
    );
    expect(screen.getByRole('status', { name: 'carregando o extrato' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });

  it('ErrorState avisa e "tentar de novo" chama o refetch', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<ErrorState title="Não foi possível carregar o extrato." onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar o extrato.');
    await user.click(screen.getByRole('button', { name: 'tentar de novo' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('ErrorState sem refetch não mostra o botão', () => {
    render(<ErrorState title="falhou" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('EmptyState mostra a frase e a ação', () => {
    render(<EmptyState title="nenhum cartão ainda." action={<a href="/conexoes">conectar</a>} />);
    expect(screen.getByText('nenhum cartão ainda.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'conectar' })).toBeInTheDocument();
  });
});
