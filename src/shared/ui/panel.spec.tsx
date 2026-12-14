import { render, screen } from '@testing-library/react';
import { Panel } from './panel';

describe('Panel', () => {
  it('é uma região com o nome do título', () => {
    render(
      <Panel title="patrimônio" axis="agora">
        conteúdo
      </Panel>,
    );
    const panel = screen.getByRole('region', { name: 'patrimônio' });
    expect(panel).toHaveTextContent('agora');
    expect(screen.getByRole('heading', { name: 'patrimônio' })).toBeInTheDocument();
  });

  it('com conclusão, ela vira o título e o nome da região continua o mesmo', () => {
    render(
      <Panel title="sobra do mês" conclusion="sobram R$ 10,00">
        conteúdo
      </Panel>,
    );
    expect(screen.getByRole('region', { name: 'sobra do mês' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'sobram R$ 10,00' })).toBeInTheDocument();
  });
});
