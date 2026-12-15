# Etapa 1: tela de início

> Plano detalhado da etapa 1 do [plano global](plano-global.md). Usa o kit da [etapa 0](00-fundacao.md). Os valores aqui são exemplos, nunca dados reais.

## Decisões desta etapa

- **Topo com a sobra em destaque.** O card amarelo da sobra fica largo e alto, e saldo do mês e patrimônio ficam menores, ao lado. Os 7 cards deixam de ter o mesmo peso.
- **Fluxo do dinheiro com os detalhes recolhidos.** Um gráfico novo (`FlowBars`) mostra para onde foi a receita do mês. Os quadros de "detalhes do mês" ficam num "ver detalhes", que abre ao clicar.
- **Títulos que são conclusões.** Cada card diz o que o número quer dizer ("faltam R$ 1.234,56 de faturas"). O nome do card vira o rótulo pequeno de cima, e o nome da região continua o mesmo para os testes.
- **Nada muda na API.** Tudo sai do `GET /api/dashboard` de hoje.

## 1. Layout

### 1.1 Ordem de leitura

1. Saudação e avisos (API fora do ar, conexões): como hoje.
2. Mês e as setas para trocar: como hoje.
3. Frases do mês (`InsightsStrip`) e "isto parece receita": como hoje.
4. **Bloco de cima:** sobra (herói), saldo do mês e patrimônio.
5. **Bloco do meio:** ritmo de gasto, para onde foi o gasto, faturas e próximos 7 dias.
6. **Abaixo da dobra** (com `Reveal`):
   - para onde foi a receita (`FlowBars`) e o "ver detalhes do mês";
   - últimos 6 meses.

### 1.2 Grade

| Largura        | Bloco de cima                                                         | Bloco do meio                                                      |
| -------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------ |
| celular (<768) | uma coluna: sobra, saldo e patrimônio                                 | uma coluna                                                         |
| `md` (768+)    | sobra na linha inteira; saldo e patrimônio lado a lado embaixo        | 2 colunas; categorias na linha inteira                             |
| `xl` (1280+)   | sobra ocupa 2 de 3 colunas e 2 linhas; saldo e patrimônio empilhados  | 3 colunas: ritmo, categorias (2 colunas); faturas, próximos 7 dias |
| `2xl` (1536+)  | sobra ocupa 2 de 4 colunas; saldo e patrimônio lado a lado, à direita | 4 colunas: ritmo, categorias (2), faturas; próximos 7 dias ao lado |

- A sobra tem `min-h` para não ficar mais baixa que os dois cards ao lado.
- Nenhum buraco na grade, em nenhuma largura. Conferir nas 4 larguras com e sem pessoas e empréstimos.

## 2. Cada card

### 2.1 Sobra (herói)

- `Panel` tom `brand`, rótulo "sobra do mês", raio de 32 px.
- **Título-conclusão** (a partir de `leftover`):
  - projetada ≥ 0: "sobram R$ 1.234,56 até o fim do mês";
  - projetada < 0: "faltam R$ 1.234,56 para fechar o mês";
  - mês que já acabou: "sobraram R$ 1.234,56" ou "faltaram R$ 1.234,56".
- **Número herói:** a sobra realizada, com `Money size="hero"`.
  - Neste PR, o `Money` herói ganha o "R$" e os centavos menores (60%, peso 600), como no will bank. O texto acessível continua inteiro.
  - Os specs que procuram o número herói passam a usar `toHaveTextContent`, porque o texto fica dividido em partes.
- **Anel:** o realizado contra o projetado.
  - O trecho realizado fica cheio. O que falta até a projetada fica tracejado, com o rótulo "previsto".
  - Com sobra negativa, o anel some e o número ganha `meaning="bad"`: seta, cor e o "−".
- **Linha de baixo:**
  - "projetada R$ 1.234,56";
  - `Delta` contra o mês anterior, em dinheiro e com `higherIsGood` ("R$ 123,45 a mais que nov");
  - a `Sparkline` dos 6 meses, maior (h-14), com o ponto de hoje.
- Entradas sem classificar: o aviso e o "classificar" continuam, mais discretos, embaixo.

### 2.2 Saldo do mês

- `Panel` normal, compacto.
- **Título-conclusão:** "entrou mais do que saiu" ou "saiu mais do que entrou".
- `Money size="kpi" signed`, mais o `Delta` contra o mês anterior, que vem de `trend[-2].cashBalanceCents`.
- As duas barras (entrou e saiu) ficam como hoje, com `good` e `bad`.
- As notas (caixinhas e cartão) ficam num texto auxiliar de uma linha.

### 2.3 Patrimônio

- `Panel` normal, compacto.
- **Título-conclusão:** "você tem R$ 1.234,56 hoje". A conclusão usa `Money` e respeita o modo oculto.
- `Money size="kpi"` e a `SegmentedBar`.
- A lista das 4 partes usa `ChartLegend` com o valor ao lado. As faturas em aberto ficam numa linha separada, como hoje.

### 2.4 Ritmo de gasto

- **Título-conclusão:** a frase de `paceMessage`, que hoje fica embaixo do número.
- Gasto e média ficam lado a lado, com `Money size="card"`.
- **`PaceChart`:**
  - a área do mês até hoje fica cheia;
  - a projeção até o fim do mês fica tracejada, numa reta do ritmo atual. O cálculo é feito no cliente, a partir de `pace.days`.
  - A legenda vira `ChartLegend` com três itens: "meu gasto", "previsto" e a média.

### 2.5 Para onde foi o gasto

- **Título-conclusão:** "comida é 30% do seu gasto", com a maior categoria e a parte dela.
- A rosca e a lista ficam como estão.
- O "+12%" de cada categoria vira `Delta` contra o mês anterior, com `higherIsBad`. A seta e a cor passam a seguir o significado.
- O "ainda sem categoria" vira `StatusBadge status="attention"` com o link "categorizar".

### 2.6 Faturas do mês

- **Título-conclusão:** "faltam R$ 1.234,56 de 3 faturas"; tudo pago: "faturas do mês pagas".
- Cada fatura ganha um `StatusBadge`:
  - paga (`good`);
  - vence em N dias (`attention`, até 5 dias), com `formatRelativeDay`;
  - atrasada (`bad`).
- A barra do que já foi pago continua.

### 2.7 Próximos 7 dias

- **Título-conclusão:** "entram R$ 1.234,56 e saem R$ 234,56".
- Os dias usam `formatRelativeDay` ("hoje", "amanhã", "em 3 dias") no lugar do `dayLabel` local.
- O que entra usa `Money meaning="good"`; o que sai fica neutro.

### 2.8 Últimos 6 meses

- Vai para baixo da dobra, depois do fluxo.
- **Título-conclusão:** "sobrou em 4 dos últimos 6 meses".
- O detalhe ao passar o mouse vira o `ChartTooltip` único (seção 4).

## 3. Para onde foi a receita: `FlowBars`

### 3.1 O dado

O que entra e o que sai do mês, sempre com os valores projetados. É a mesma conta da sobra projetada na API (`build-month-summary.ts`), então as duas colunas sempre somam igual:

| Coluna da esquerda (entra)    | Valor                                                            |
| ----------------------------- | ---------------------------------------------------------------- |
| receita                       | `income.receivedCents + income.expectedCents`                    |
| pessoas                       | `people.receivedCents + max(0, people.expectedCents − received)` |
| empréstimos que voltam        | `loans.receivedCents + max(0, loans.expectedCents − received)`   |
| **faltou** (só com sobra < 0) | `−leftover.projectedCents`                                       |

| Coluna da direita (sai)      | Valor                                                    |
| ---------------------------- | -------------------------------------------------------- |
| faturas                      | `bills.dueCents`                                         |
| fora do cartão               | `otherExpenses.spentCents + otherExpenses.expectedCents` |
| emprestado                   | `loans.lentCents`                                        |
| **sobra** (só com sobra ≥ 0) | `leftover.projectedCents`                                |

- Itens com valor zero não aparecem.
- Um teste confere que as duas colunas somam igual para os fixtures de hoje.
- A conta fica numa função pura, `flowOf(summary)`, em `features/dashboard/home/flow.ts`, com spec.

### 3.2 O desenho (`src/shared/ui/charts/flow-bars.tsx`)

```ts
FlowBars({ sources: IFlowNode[], targets: IFlowNode[], format, label })
// IFlowNode = { key, label, cents, tone: 'series-1'…'series-4' | 'good' | 'bad' | 'muted' }
```

- **Duas colunas de blocos**, com a altura proporcional ao valor e 6 px de espaço entre eles. As faixas que ligam os dois lados são curvas SVG (`path` cúbico) e têm a altura do valor.
- **Ligações:** a esquerda é distribuída na direita em ordem, do jeito de um Sankey simples, sem `d3`. Cada fonte divide o seu valor entre os destinos na proporção de cada um.
- **Cores:**
  - receita `series-1`, pessoas `series-4`, empréstimos `series-3`;
  - faturas e fora do cartão `muted`;
  - a sobra `good`, com a faixa em `good` a 25%; o "faltou" `bad`.
- **Rótulos:**
  - do lado de fora de cada bloco, o nome e o `Money`;
  - no celular, os rótulos vão para baixo do gráfico como lista, e o gráfico fica com 180 px de altura.
- **Hover numa faixa:** ela fica forte e as outras somem a 30%. O `ChartTooltip` mostra "receita → faturas: R$ 1.234,56".
- **Animação:**
  - os blocos crescem a partir da base (`scaleY`, `DURATION.bars`);
  - depois, as faixas se desenham da esquerda para a direita (`pathLength`, `DURATION.draw`, `STAGGER.bars`).
  - Tudo uma vez só, ao aparecer na tela (`Reveal`).
- **Valores ocultos:** o desenho continua, porque as proporções não revelam valores. Os rótulos e o tooltip mostram `R$ ••••`.

### 3.3 "Ver detalhes do mês"

- Abaixo do fluxo há um botão "ver detalhes do mês", com seta.
- Ao clicar, abre o `MonthDetails` de hoje (receita, meu gasto, fora do cartão, pessoas, empréstimos, evitáveis e recorrentes do mês), com `AnimatePresence` e altura animada.
- Começa fechado e não lembra o estado.
- **Testes:** os specs que procuram os painéis de detalhe passam a clicar em "ver detalhes do mês" antes. A troca é mecânica, num helper `openMonthDetails()` no próprio spec.

## 4. `ChartTooltip` (`src/shared/ui/charts/chart-tooltip.tsx`)

- Sai de dentro do `PaceChart` e do `TrendBars`. Hoje cada um tem o seu detalhe próprio, e os dois passam a usar o `ChartTooltip`, assim como o `FlowBars`.
- **Desenho:** fundo `ink`, texto `canvas`, raio de 12 px, sombra leve, seta. Aparece só com opacidade (`DURATION.tooltip`).
- **Posição:** acima do ponto, sem sair do card. Em tela de toque, aparece no toque e some no próximo toque fora.

## 5. Movimento

| O quê           | Como                                                                                          |
| --------------- | --------------------------------------------------------------------------------------------- |
| Primeira carga  | Os cards entram em sequência (`FIRST_LOAD`): sobra, saldo, patrimônio, depois o bloco do meio |
| Número herói    | Conta em `DURATION.count`; saldo e patrimônio em `DURATION.countSmall`                        |
| Anel            | Desenha o realizado e depois aparece o tracejado do previsto                                  |
| Troca de mês    | Como hoje: desliza na direção da seta e os números vão do valor antigo ao novo                |
| Abaixo da dobra | `Reveal`: fluxo e últimos 6 meses                                                             |
| Ver detalhes    | Altura e opacidade, 250 ms                                                                    |

## 6. Arquivos

```
src/shared/ui/
  money.tsx              (+ R$ e centavos menores no herói)
  charts/flow-bars.tsx   (novo)
  charts/chart-tooltip.tsx (novo; PaceChart e TrendBars passam a usar)
  charts/pace-chart.tsx  (+ trecho previsto tracejado)
  charts/ring.tsx        (+ trecho previsto tracejado)
src/features/dashboard/
  month-summary.tsx      (grade nova)
  home/conclusions.ts    (novo: as frases-conclusão, funções puras)
  home/flow.ts           (novo: flowOf)
  home/flow-card.tsx     (novo: FlowBars + "ver detalhes")
  home/*-card.tsx        (conclusões, Delta, StatusBadge, Money)
```

## 7. Entrega, em 2 PRs

| PR  | O que entra                                                                                                                                                                   |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1A  | Grade nova, sobra herói (com o `Money` herói e o anel com previsto), conclusões de todos os cards, `Delta` e `StatusBadge` nos cards, `formatRelativeDay` nos próximos 7 dias |
| 1B  | `FlowBars`, `flowOf`, "ver detalhes do mês", `ChartTooltip` e o trecho previsto do `PaceChart`                                                                                |

## 8. Verificação

- **Checagens:** `typecheck`, `lint`, `format:check` e os testes.
- **Specs novos:**
  - `conclusions.spec.ts`: cada frase, sobra positiva, negativa, mês passado e tudo pago;
  - `flow.spec.ts`: as duas colunas somam igual, zeros somem e "faltou" aparece com sobra negativa;
  - `flow-bars.spec.tsx`: os rótulos, o modo oculto e o tooltip;
  - `money.spec.tsx`: o herói dividido, com o texto inteiro;
  - o teste do modo oculto no início, cobrindo o fluxo e a conclusão.
- **No navegador:**
  - 375 px, 768 px, 1280x800 e 1920x1080, nos temas claro e escuro;
  - sem buraco na grade em nenhuma largura;
  - sobra positiva e negativa, e um mês passado;
  - com os valores ocultos, nenhum valor aparece.
- **Capturas no PR:** com os valores ocultos.
