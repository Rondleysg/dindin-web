# Plano global do redesign do Dindin

> Guia para o planejamento detalhado de cada tela, uma por vez. Cada tela ganha o seu plano em `docs/redesign/<tela>.md`, a partir deste.
>
> O repositório é público. Por isso, este documento e os planos de tela nunca trazem valores reais, só exemplos como "R$ 1.234,56".

## 0. Contexto e decisões já tomadas

- **Base:** o dindin-web (React 19, Tailwind 4, `motion` 15, React Query, Vite). Os gráficos são SVG feito à mão, em `src/shared/ui/charts/`, sem biblioteca de gráficos. As cores vêm dos tokens de `src/index.css`.
- **Tema escuro:** já existe e segue o sistema (`prefers-color-scheme`). Continua assim, sem seletor manual.
- **Ocultar valores:** lembra a última escolha, por navegador.
- **Direção visual escolhida: "Amarelo vivo"** (seção 2). Evolui o visual atual, inspirado no will bank, sem a marca.
- **Orçamento por categoria e metas de poupança ficam fora.** Hoje não existe dado para eles. O redesign usa só o que já existe, e as duas ideias ficam registradas como "a fazer" na seção 7.
- **Foco em ser bonito, sem trabalho de acessibilidade:** o Dindin tem um usuário só, que não precisa disso. Não entram validação para daltonismo, contraste mínimo, "ver como tabela", navegação de gráfico pelo teclado nem cuidados de movimento reduzido.
- **Textos de tela:** sem jargão técnico. Sempre em minúsculas, como já é o padrão do Dindin.

---

## 1. Inventário

A legenda dos tipos de dado usada na tabela de cada tela:

| Sigla   | Tipo de dado     |
| ------- | ---------------- |
| **KPI** | número principal |
| **ST**  | série temporal   |
| **CAT** | categorias       |
| **PT**  | parte de um todo |
| **PRG** | progresso        |
| **FLX** | fluxo            |
| **RNK** | ranking          |
| **STS** | status           |
| **LST** | lista            |
| **AGD** | agenda ou datas  |

### 1.1 Início (`/`)

- **Arquivos:** `features/home/home-page.tsx` e `features/dashboard/month-summary.tsx`, mais os cards de `features/dashboard/home/`.
- **Objetivo:** "como está o meu mês, e o que eu preciso fazer?"
- **Dados exibidos:**

| Dado                                                       | Tipo                       |
| ---------------------------------------------------------- | -------------------------- |
| Sobra realizada e projetada                                | KPI, PRG                   |
| Saldo do mês no caixa                                      | KPI, FLX                   |
| Patrimônio e a composição dele                             | KPI, PT, ST de 6 meses     |
| Ritmo de gasto: acumulado do dia contra a média de 3 meses | ST                         |
| Para onde foi o dinheiro                                   | CAT, PT                    |
| Faturas                                                    | AGD, PRG pago contra total |
| Próximos 7 dias                                            | AGD                        |
| Tendência de 6 meses: receita, gasto e sobra               | ST                         |
| Frases de retorno                                          | STS                        |
| Sugestões de renda                                         | LST                        |
| Detalhes do mês                                            | LST                        |

- **Visualização atual:**
  - `Card`;
  - `AnimatedNumber`, `Ring`, `SegmentedBar`, `Sparkline`, `PaceChart`, `Donut` e `TrendBars`;
  - entrada em sequência e troca de mês deslizando.
- **Problemas:**
  - São 7 cards do mesmo peso. Fora o card amarelo, nada diz qual é o mais importante.
  - Os títulos são rótulos ("ritmo de gasto"), não conclusões. A conclusão fica na faixa de frases, longe do gráfico.
  - O carregamento é só o texto "Carregando o resumo…", sem esqueleto, o que faz a tela pular.
  - A projeção e o realizado se distinguem só pela cor no anel.
  - Não existe o modo "ocultar valores".
  - "Detalhes do mês" é um bloco de texto longo, sem visualização.

### 1.2 Extrato (`/extrato`)

- **Arquivos:** `movements-page.tsx`, `movement-row.tsx` e `bulk-bar.tsx`.
- **Objetivo:** "o que entrou e saiu, e o que falta classificar?"
- **Dados exibidos:**
  - os lançamentos agrupados por dia (LST);
  - as classificações em selos (STS);
  - filtros por período, conta, classificação e texto;
  - a fila "a revisar";
  - a seleção em massa.
- **Visualização atual:** só lista e selos, sem nenhum gráfico.
- **Problemas:**
  - Não há visão do período: nem total de entradas e saídas, nem um mapa dos dias.
  - Entrada e saída aparecem como sinal e cor, sem ícone.
  - O tamanho da fila "a revisar" não ganha destaque.
  - A lista longa não tem esqueleto.
  - Os cabeçalhos de dia não trazem o total do dia.

### 1.3 Cartões (`/cartoes`)

- **Arquivo:** `cards-page.tsx`.
- **Objetivo:** "quanto eu devo em cada cartão, e quando vence?"
- **Dados exibidos:**
  - limite usado e disponível (PRG);
  - a fatura aberta, a fechada e as próximas (AGD, KPI);
  - o estado de cada fatura (STS).
- **Visualização atual:** a `LimitBar` (div com largura, sem animação) e a lista de faturas.
- **Problemas:**
  - Falta o total devido somando todos os cartões.
  - A barra de limite é amarela, que é a cor da marca, e não muda quando o limite está perto do fim.
  - Não há comparação com as faturas anteriores.

### 1.4 Fatura (`/cartoes/:cardId/:month`)

- **Arquivos:** `bill-page.tsx` e `purchase-timeline.tsx`.
- **Objetivo:** "do que é feita esta fatura, e o que ainda vai cair?"
- **Dados exibidos:**
  - o total, o pago e o estado (KPI, STS);
  - os encargos;
  - os lançamentos (LST);
  - as parcelas de cada compra (PRG, AGD);
  - o rateio com pessoas.
- **Visualização atual:** número grande, selos e a linha de parcelas (bolinhas).
- **Problemas:**
  - A composição da fatura (à vista, parcelado, encargos e a parte das pessoas) não aparece como um todo.
  - A troca entre faturas é uma lista de links, sem uma linha do tempo.
  - As parcelas futuras não se diferenciam das já pagas o bastante.

### 1.5 Empréstimos (`/emprestimos`)

- **Arquivos:** `loans-page.tsx`, `loan-chart.tsx` e `loan-tile.tsx`.
- **Objetivo:** "quanto está na rua, quanto voltou e quanto falta receber?"
- **Dados exibidos:**
  - os KPIs: na rua, recebido, lucro, a receber, atrasado e taxa;
  - o fluxo do mês e da semana: previsto, recebido e falta (PRG);
  - o mês a mês, 12 meses passados e 6 futuros (ST com projeção);
  - o resumo por pessoa (RNK);
  - a lista de ativos e encerrados.
- **Visualização atual:** `Kpi` local, `Flow` em `dl` e `LoanChart`. O `LoanChart` é um SVG simples sem animação, marcado no código para ser trocado.
- **Problemas:**
  - São 6 KPIs do mesmo tamanho, sem hierarquia.
  - Os meses futuros não se distinguem dos realizados.
  - O "atrasado" é só texto vermelho, sem ícone.
  - O ranking por pessoa não tem barras.

### 1.6 Empréstimo (`/emprestimos/:loanId`)

- **Arquivo:** `loan-page.tsx`.
- **Objetivo:** "este empréstimo está em dia? quanto falta?"
- **Dados exibidos:**
  - o resumo: valor, parcela, taxa e lucro (KPI);
  - o cronograma parcela a parcela: paga, atrasada ou a vencer (STS, AGD);
  - os recebimentos (LST);
  - a baixa e a edição.
- **Visualização atual:** número grande, uma tabela de parcelas e selos.
- **Problemas:**
  - O progresso (pagas contra total) não é visual.
  - O atraso se perde no meio da tabela.

### 1.7 Investimentos (`/investimentos`)

- **Arquivo:** `investments-page.tsx`.
- **Objetivo:** "quanto eu tenho investido, e está rendendo?"
- **Dados exibidos:**
  - o total e o rendimento (KPI);
  - a distribuição por tipo e por instituição (PT);
  - a evolução pelas fotos diárias (ST);
  - as aplicações e os resgates do mês (FLX);
  - a lista de aplicados, caixinhas e resgatados.
- **Visualização atual:** `SegmentedBar`, `Sparkline` e `dl`.
- **Problemas:**
  - A evolução é uma linha pequena, sem eixo, sem valor no ponteiro e sem separar o aplicado do rendimento.
  - O rendimento não tem destaque.

### 1.8 Pessoas (`/pessoas`)

- **Arquivo:** `people-page.tsx`.
- **Objetivo:** "quem me deve, e quanto?"
- **Dados exibidos:**
  - o total a receber e o total a pagar (KPI);
  - o saldo de cada pessoa (RNK);
  - as arquivadas;
  - o cadastro de pessoa.
- **Visualização atual:** dois números grandes, a lista e selos.
- **Problemas:**
  - A lista não é ordenada nem desenhada como ranking.
  - Saldos positivos e negativos se distinguem só pela cor.

### 1.9 Pessoa (`/pessoas/:personId`)

- **Arquivos:** `person-page.tsx`, `split-editor.tsx` e `charge-message.ts`.
- **Objetivo:** "quanto esta pessoa me deve, e de onde veio esse valor?"
- **Dados exibidos:**
  - o saldo (KPI);
  - os rateios e os recebimentos (LST);
  - os empréstimos dela;
  - a mensagem de cobrança;
  - a data de início.
- **Visualização atual:** número grande e listas.
- **Problemas:**
  - Não se vê como o saldo chegou ao valor de hoje.
  - A mensagem de cobrança e o saldo ficam em blocos separados.

### 1.10 Recorrentes (`/recorrentes`)

- **Arquivos:** `recurrences-page.tsx` e `recurrence-form.tsx`.
- **Objetivo:** "o que é fixo todo mês, e já caiu?"
- **Dados exibidos:**
  - as abas de receita e gasto;
  - cada recorrente com valor, dia, conta e selos (STS);
  - os últimos meses em bolinhas (ST de status).
- **Visualização atual:** cards, selos e bolinhas.
- **Problemas:**
  - Falta o total fixo do mês e a parte dele que já caiu.
  - O mês não aparece como uma agenda: não dá para ver em que dias cada recorrente cai.

### 1.11 Categorias (`/categorias`)

- **Arquivo:** `categories-page.tsx`.
- **Objetivo:** "como eu organizo os gastos?" É uma tela de gestão.
- **Dados exibidos:**
  - as categorias por tipo, com cor (CAT);
  - o arquivamento;
  - as regras "sempre que" (LST).
- **Visualização atual:** listas e selos.
- **Problemas:** a categoria não mostra quanto pesa no mês, então não dá contexto para decidir arquivar ou criar outra.

### 1.12 Conexões (`/conexoes`)

- **Arquivos:** `connections-page.tsx` e `connection-card.tsx`.
- **Objetivo:** "os bancos estão atualizando?"
- **Dados exibidos:**
  - o estado de cada conexão (STS);
  - a última leitura (AGD);
  - as contas;
  - os passos para conectar;
  - os alertas.
- **Visualização atual:** cards, selos e `Alert`.
- **Problemas:**
  - O "está tudo bem?" não aparece de relance.
  - O quanto a leitura é recente é só texto.

### 1.13 Configurações (`/configuracoes`)

- **Arquivos:** `settings-page.tsx` e `assistants-section.tsx`.
- **Objetivo:** "exportar, ver os acessos, as chaves do assistente e excluir tudo."
- **Dados exibidos:** listas de auditoria e de chaves (LST, STS) e a zona de perigo.
- **Problemas:** só acabamento. Faltam esqueleto e estado vazio desenhado.

### 1.14 Entrar (`/entrar`) e página não encontrada

- **Arquivos:** `login-page.tsx` e `not-found-page.tsx`.
- **Objetivo:** entrar ou criar a conta. Não há dado financeiro.
- **Problemas:** a página não encontrada destoa do resto (`text-xl font-semibold`, sem a marca).

### 1.15 Problemas que valem para todas as telas

1. Não existe esqueleto em nenhum lugar, só o texto "Carregando…".
2. Não existe o modo "ocultar valores".
3. Os tons bom e ruim são nomeados pela direção (`positive`, `negative`), não pelo significado, e quase nunca levam ícone.
4. O amarelo da marca aparece como dado: a barra de limite usa amarelo.
5. As projeções só se distinguem pela cor.
6. Os títulos são rótulos, não conclusões.
7. Os KPIs são desenhados de jeitos diferentes em cada tela: o `Kpi` de empréstimos, o `dl` de investimentos e o número grande de pessoas.
8. O `Card` do início vive em `dashboard/home`, e as outras telas montam card à mão com `rounded-card border bg-surface`.

---

## 2. Direção visual: "Amarelo vivo"

### 2.1 Personalidade

- **Moderno, vibrante e direto.** O amarelo é a voz da marca, o preto quase puro dá firmeza, e os números são grandes e pesados.
- **Disciplina:** o amarelo aparece em **um destaque por tela**, além da seleção de texto e do foco no tema escuro. Nunca é cor de dado.
- **A outra opção, descartada:** "calmo premium", quase monocromático, com números finos. Fica registrada só como referência.

### 2.2 Paleta semântica

A cor diz o significado, nunca a direção. Os tokens novos ficam em `index.css`, ao lado dos que já existem:

| Token novo                           | Significado                                               | Claro                                            | Escuro     | Sempre junto com                  |
| ------------------------------------ | --------------------------------------------------------- | ------------------------------------------------ | ---------- | --------------------------------- |
| `--color-good` (hoje `positive`)     | bom para mim: entrou, gastei menos, recebi                | `#1f9d55`                                        | `#4ccf83`  | sinal "+" ou seta, e ícone ↗      |
| `--color-bad` (hoje `negative`)      | ruim para mim: saldo negativo, atraso, gastei mais        | `#d6453d`                                        | `#ff6b61`  | sinal "−", ícone ⚠ ou ↘ e o texto |
| `--color-attention` (hoje `warning`) | algo pede ação logo: vence em 2 dias, limite perto do fim | `#b45309`                                        | `#f59e0b`  | ícone "!"                         |
| `--color-projected`                  | o que ainda vai acontecer                                 | `ink-muted` a 55%, com traço tracejado e hachura | idem       | o rótulo "previsto"               |
| `--color-neutral-data`               | dado sem julgamento: um total ou uma parte                | `ink` e `ink-muted`                              | idem       | —                                 |
| `--color-series-1…4`                 | identidade de série (categoria, tipo, instituição)        | já existem                                       | já existem | legenda                           |

- Gasto que **sobe** é `bad`, receita que **sobe** é `good`, e o "delta" decide a cor pelo significado (`Delta`, seção 3).
- Os valores são os de hoje. Só os nomes mudam, para falar de significado.
- Daqui em diante, `positive`, `negative` e `warning` viram apelidos dos tokens novos. A troca de nome acontece aos poucos, tela a tela.

### 2.3 Tipografia dos números

- **Família:** Sora Variable, a que já existe. Todos os números usam `tabular-nums` e `font-feature-settings: "tnum"`. Conferido no navegador: com `tabular-nums`, os algarismos da Sora têm a mesma largura.
- **Escala** (as três primeiras ficam em `heroNumberClass`, que já se ajusta ao comprimento do texto):

| Uso            | Tamanho e peso                       |
| -------------- | ------------------------------------ |
| Número herói   | 48–56 px, peso 800, `tracking-tight` |
| KPI            | 28–32 px, peso 800                   |
| Valor no card  | 20–24 px, peso 700                   |
| Valor em lista | 15–16 px, peso 700                   |
| Valor auxiliar | 12–13 px, peso 500, `ink-muted`      |

- O "R$" e os centavos do número herói saem em 60% do tamanho e com peso 600, como no will bank.

### 2.4 Cards

- Raio 28 px (`--radius-card`, já existe), com 1 px de `line` e fundo `surface`, sem sombra. O hover sobe 2 px e escurece a borda.
- O **card herói**, um por tela, tem fundo `brand`, texto `on-brand` e raio maior (32 px).
- Os cards internos e os campos usam `--radius-field` (16 px) e fundo `raised`.
- O espaçamento interno é de 24 px (20 px no celular), com 16 px de espaço entre cards.

### 2.5 Linguagem de movimento

| Situação                            | Duração                                 | Curva                          | Observação                                                               |
| ----------------------------------- | --------------------------------------- | ------------------------------ | ------------------------------------------------------------------------ |
| Entrada dos cards (primeira carga)  | 450 ms                                  | `[0.16, 1, 0.3, 1]` (out-expo) | intervalo de 60 ms entre cards; sobe 12 px                               |
| Número contando                     | 900 ms (herói), 600 ms (KPI)            | out-expo                       | do valor anterior para o novo; o mesmo valor não anima                   |
| Linha ou anel se desenhando         | 900–1100 ms                             | out-expo                       | `pathLength`                                                             |
| Barras crescendo                    | 600 ms                                  | out-expo                       | `scaleY` ou `scaleX` a partir da base; intervalo de 40–120 ms entre elas |
| Troca de filtro ou de mês           | 250 ms de deslize e 600 ms para o valor | out-expo                       | desliza na direção da seta; os valores vão do antigo ao novo             |
| Hover e pressão                     | 150 ms                                  | ease-out                       | sobe 2 px; ao pressionar, `scale 0.97`                                   |
| Aparecer ao rolar (abaixo da dobra) | 450 ms                                  | out-expo                       | `whileInView`, uma vez só, com margem de −10%                            |
| Tooltip                             | 120 ms                                  | ease-out                       | só opacidade                                                             |

- **Quando animar:**
  - na primeira carga;
  - quando o valor muda;
  - na troca de mês ou de filtro;
  - para dar resposta a um toque.
- **Quando não animar:**
  - num refetch sem mudança;
  - em listas longas, como cada linha do extrato;
  - com o modo "ocultar valores" ligado.

---

## 3. Kit compartilhado

Tudo fica em `src/shared/ui/`: componentes em `ui/`, gráficos em `ui/charts/`, movimento em `ui/motion/`. As telas não montam card, KPI ou gráfico à mão.

### 3.1 O que já existe e continua

| Peça                                                            | Onde está                    | Usado em                                   |
| --------------------------------------------------------------- | ---------------------------- | ------------------------------------------ |
| `AnimatedNumber`                                                | `charts/animated-number.tsx` | início; passa a ser a base do `Money`      |
| `Ring`                                                          | `charts/ring.tsx`            | início, empréstimo, recorrentes            |
| `Donut`                                                         | `charts/donut.tsx`           | início (categorias), fatura                |
| `SegmentedBar`                                                  | `charts/segmented-bar.tsx`   | início (patrimônio), investimentos, fatura |
| `Sparkline`                                                     | `charts/sparkline.tsx`       | início, KPI                                |
| `TrendBars`                                                     | `charts/trend-bars.tsx`      | início, base do `PlanVsActualBars`         |
| `PaceChart`                                                     | `charts/pace-chart.tsx`      | início                                     |
| `Badge`, `Alert`, `Button`, `TextField`, `SelectField`, `icons` | `shared/ui/`                 | todas                                      |
| `format.ts`                                                     | `shared/lib/`                | todas                                      |
| `heroNumberClass`, `CARD_ENTER`, `percentChange`                | `dashboard/home/`            | vão para `shared/`                         |

### 3.2 O que precisa ser adaptado

| Peça                                    | Mudança                                                                                                                                                         | Telas                                     |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `Card` → `Panel`                        | Sai de `dashboard/home` para `shared/ui/panel.tsx`. Tem tons `surface` e `brand` e um título que pode ser conclusão (`title` e `conclusion`)                    | todas                                     |
| `AnimatedNumber` → `Money`              | Respeita "ocultar valores", sinal "+/−" opcional, ícone de significado, centavos menores no herói e modo compacto (`R$ 1,2 mil`). Não anima com valores ocultos | todas                                     |
| `LimitBar` (cartões) → `Meter`          | Barra de progresso com tons por limiar: neutro, atenção acima de 80% e ruim acima de 100%. Anima com `scaleX` e tem `role="meter"`                              | cartões, fatura, empréstimos, recorrentes |
| `LoanChart` → `PlanVsActualBars`        | Variante do `TrendBars`: previsto (hachurado) contra realizado (cheio), com meses futuros tracejados e o marcador de hoje                                       | empréstimos, recorrentes                  |
| `Sparkline`                             | Ganha um trecho projetado tracejado e um ponto de hoje                                                                                                          | início, KPI, investimentos                |
| `TrendBars`                             | Ganha meses projetados e o mesmo tooltip do kit                                                                                                                 | início                                    |
| `PurchaseTimeline` → `InstallmentTrack` | Trilha de parcelas paga/atrasada/a vencer, com ícone e rótulo, usada também no cronograma do empréstimo                                                         | fatura, empréstimo                        |
| `format.ts`                             | Ganha `formatCompactCents` (`R$ 1,2 mil`, `R$ 3,4 mi`), `formatPercent`, `formatDelta` e `formatRelativeDay` ("em 2 dias")                                      | todas                                     |
| `insights-strip`                        | Os tons passam a usar `StatusBadge` e os ícones do kit                                                                                                          | início                                    |

### 3.3 O que é novo

| Peça                                                                        | Para quê                                                                                        | Props principais                                                                                                               | Animação                                                            | Telas                                                                    |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `HideValuesProvider` e `useHideValues`                                      | Modo "ocultar valores": botão de olho no menu, atalho `Shift+H`, guardado no `localStorage`     | —                                                                                                                              | sem animação; o texto vira `R$ ••••`                                | todas                                                                    |
| `KpiCard`                                                                   | O KPI padrão                                                                                    | `label`, `value`, `format`, `delta?`, `deltaMeaning` (`higherIsGood` ou `higherIsBad`), `trend?` (sparkline), `hint?`, `tone?` | contagem e entrada                                                  | início, empréstimos, investimentos, cartões, pessoas, recorrentes        |
| `Delta`                                                                     | Variação com seta, sinal, cor pelo significado e texto ("12% a menos que nov")                  | `now`, `before`, `meaning`, `format`                                                                                           | o número conta                                                      | onde houver comparação                                                   |
| `StatusBadge`                                                               | Estado com ícone, cor e palavra (em dia, atrasado, vence em 2 dias, atualizado)                 | `status`, `label`                                                                                                              | —                                                                   | todas as listas                                                          |
| `ProjectionChart`                                                           | Linha ou área com realizado cheio, projetado tracejado, uma faixa opcional e o marcador de hoje | `points`, `today`, `format`, `series`                                                                                          | `pathLength`; a área ganha opacidade depois da linha                | investimentos (evolução), início (patrimônio no detalhe), pessoa (saldo) |
| `CalendarHeatmap`                                                           | Gasto por dia do mês numa grade de calendário (7 colunas). Clicar filtra o dia                  | `days: {date, cents}`, `month`, `onSelect`                                                                                     | as células aparecem em onda diagonal (20 ms cada, no máximo 600 ms) | extrato                                                                  |
| `RankBars`                                                                  | Ranking horizontal ordenado, com o valor escrito no fim e o rótulo à esquerda                   | `items`, `format`, `meaning`                                                                                                   | `scaleX` em sequência                                               | pessoas, empréstimos (por pessoa), categorias                            |
| `MonthAgenda`                                                               | Os dias 1 a 31 numa faixa, com marcadores do que cai em cada dia e o que já caiu                | `items: {day, kind, done}`                                                                                                     | os marcadores aparecem em sequência                                 | recorrentes                                                              |
| `FlowBars` (Sankey simplificado)                                            | Receita → destinos (cartões, contas, pessoas, sobra) em duas colunas ligadas por faixas         | `sources`, `targets`, `links`                                                                                                  | as faixas se desenham da esquerda para a direita                    | início (abaixo da dobra)                                                 |
| `Skeleton` (`SkeletonText`, `SkeletonKpi`, `SkeletonChart`, `SkeletonList`) | O formato do conteúdo enquanto carrega                                                          | `lines`, `height`                                                                                                              | pulso de opacidade de 1,2 s em loop                                 | todas                                                                    |
| `EmptyState` e `ErrorState`                                                 | Vazio e erro desenhados: ícone, frase e ação                                                    | `title`, `action?`, `onRetry?`                                                                                                 | entrada simples                                                     | todas                                                                    |
| `ChartTooltip` e `ChartLegend`                                              | Tooltip único para todos os gráficos e legenda padrão                                           | —                                                                                                                              | tooltip só com opacidade                                            | todos os gráficos                                                        |
| `Reveal`                                                                    | Aparecer ao rolar, abaixo da dobra                                                              | `delay?`                                                                                                                       | `whileInView`, uma vez só                                           | telas longas                                                             |
| `motion/presets.ts`                                                         | As curvas e durações da seção 2.5 num lugar só                                                  | —                                                                                                                              | —                                                                   | todas                                                                    |
| `SectionHeader`                                                             | Título-conclusão, subtítulo com o eixo de tempo e a ação                                        | `title`, `axis?`, `action?`                                                                                                    | —                                                                   | todas                                                                    |

---

## 4. Mapa de destaques

Cada tela tem uma assinatura. Nenhum destaque se repete entre telas.

| Tela                           | O dado mais importante                      | Visualização de impacto (1–2)                                                                                                                                                   | Título-conclusão de exemplo                          |
| ------------------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Início                         | Sobra do mês                                | 1. Card herói amarelo com `Money` contando e `Ring` realizada/projetada. 2. `PaceChart` com o marcador de hoje                                                                  | "sobram R$ 1.234,56 até o fim do mês"                |
| Extrato                        | Por onde o dinheiro saiu neste período      | `CalendarHeatmap` de gasto por dia, que filtra a lista; KPIs de entradas e saídas do período                                                                                    | "o dia mais caro foi 05/12"                          |
| Cartões                        | O que falta pagar e o limite de cada cartão | Card herói "a pagar" (fechadas sem pagar e abertas), e cada cartão com desenho de cartão e `Meter` de limite com limiar                                                         | "a próxima vence em 3 dias: R$ 1.234,56 no platinum" |
| Fatura                         | Do que é feita a fatura                     | `MonthBars` das faturas, `Donut` da composição (à vista, parcela nova, parcela antiga, assinaturas e encargos) e `InstallmentTrack` nas compras parceladas                      | "metade é parcela antiga"                            |
| Empréstimos                    | Previsto contra recebido                    | `PlanVsActualBars` de 12 meses passados e 6 futuros com o marcador de hoje; KPI herói "a receber" (decidido no [plano de empréstimos](02-emprestimos.md), no lugar de "na rua") | "faltam R$ 1.234,56 para voltar"                     |
| Empréstimo                     | Em dia ou atrasado                          | `Ring` de parcelas pagas e `InstallmentTrack` do cronograma, com o atraso marcado                                                                                               | "2 parcelas atrasadas" ou "em dia"                   |
| Investimentos                  | Quanto está aplicado e como evoluiu         | Card herói "investido agora" com a evolução curta, e `ProjectionChart` do saldo com marcas nos dias de aplicação e resgate                                                      | "R$ 1.234,56 em 3 investimentos e 2 caixinhas"       |
| Pessoas                        | Quem me deve mais                           | `RankBars` de saldo por pessoa: a receber à direita, a pagar à esquerda, ambos com ícone                                                                                        | "4 pessoas te devem R$ 1.234,56"                     |
| Pessoa                         | Como o saldo chegou até aqui                | `ProjectionChart` em degraus com o saldo ao longo do tempo, ao lado da mensagem de cobrança                                                                                     | "ela te deve R$ 123,45 desde out"                    |
| Recorrentes                    | O que é fixo e já caiu                      | `MonthAgenda` do mês e um `Meter` do fixo que já caiu                                                                                                                           | "faltam 3 contas fixas este mês"                     |
| Categorias                     | O peso de cada categoria                    | `RankBars` compacto com a participação no mês, ao lado de cada categoria                                                                                                        | "comida é 30% do seu gasto"                          |
| Conexões                       | Está tudo atualizando?                      | Faixa de status geral (todos em dia ou N com problema) e `StatusBadge` com o tempo desde a última leitura                                                                       | "todos os bancos leram hoje"                         |
| Configurações                  | —                                           | Sem destaque de dado: tela utilitária, só acabamento                                                                                                                            | —                                                    |
| Entrar e página não encontrada | —                                           | O nome do Dindin grande, com entrada; sem dado                                                                                                                                  | —                                                    |

**Onde fica o `FlowBars`:** é um destaque secundário do início, abaixo da dobra. Os quadros de "detalhes do mês" ficam recolhidos num "ver detalhes", logo abaixo dele (decidido no [plano do início](01-inicio.md)). Não conta como assinatura.

---

## 5. Regras globais

### 5.1 Financeiras

1. **Cor pelo significado, nunca pela direção.** O `Delta` recebe `meaning`: gasto que sobe é ruim, receita que sobe é boa.
2. **Valores:** R$ com centavos em todo detalhe, lista e tooltip. A abreviação (`R$ 1,2 mil`) só aparece em resumos com pouco espaço: eixos, sparkline e `KpiCard` compacto. O valor completo aparece no tooltip.
3. **Saldo negativo inconfundível:** sinal "−", cor `bad` e ícone ⚠, as três coisas juntas.
4. **Projeção diferente do realizado:** traço tracejado, preenchimento hachurado ou mais claro e o rótulo "previsto". Nunca só a cor.
5. **Ocultar valores:** vale para todos os números de dinheiro, inclusive em eixos, tooltips e títulos-conclusão. Percentuais e contagens continuam visíveis. As capturas de PR são feitas com o modo ligado ou com dados de exemplo, porque o repositório é público.
6. **Eixo de tempo sempre dito:** cada card informa se fala da data do lançamento, da competência, do caixa ou de agora. A regra já existe na API.

### 5.2 Animações

1. Reforçam o significado do dado: o número conta, a barra cresce da base e a linha se desenha no sentido do tempo.
2. O estado final é sempre legível. A animação nunca esconde um valor.
3. A entrada leva de 400 a 900 ms, com intervalos entre os cards.
4. Ao filtrar, o valor vai do antigo ao novo, nunca de zero.
5. Nada anima de novo num re-render ou refetch sem mudança. O `AnimatedNumber` já faz isso.
6. Abaixo da dobra, o conteúdo aparece ao rolar, uma vez só.
7. Só se animam `transform`, `opacity` e `pathLength` (SVG). Nada de `width` ou `height`; as barras atuais já usam `scale`.

### 5.3 Acabamento

1. Títulos que são conclusões, calculados no cliente a partir dos dados ou pelos `insights` da API. Quando não há conclusão possível, o título vira rótulo.
2. `tabular-nums` em todo número e formatação pt-BR (`format.ts`).
3. Bom e ruim com ícone e sinal, pela clareza de leitura rápida.
4. Esqueleto, vazio e erro desenhados em toda tela.
5. Pensado primeiro para o celular (375 px) e conferido em 1920x1080, nos temas claro e escuro.
6. Sem jargão: "a receber", "previsto", "já caiu". Nunca "competência", "OWN_TRANSFER" ou "snapshot".

---

## 6. Roadmap

### 6.1 Ordem

| #   | Etapa                                                                                                                                                                                                                                            | Por que nesta ordem                                                                                                                                                                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0   | **Fundação do kit**: tokens semânticos, `motion/presets`, `Money` e `HideValuesProvider`, formatadores novos, `Panel`, `SectionHeader`, `KpiCard`, `Delta`, `StatusBadge`, `Skeleton`, `EmptyState`/`ErrorState`, `ChartTooltip` e `ChartLegend` | Todas as telas dependem disso. Fazer primeiro evita retrabalho e garante a mesma linguagem                                                                                           |
| 1   | **Início**                                                                                                                                                                                                                                       | Maior impacto, porque é a tela mais aberta, e menor risco, porque os gráficos já existem e o kit nasceu dela. Vira a tela de referência para as outras                               |
| 2   | **Empréstimos e empréstimo**                                                                                                                                                                                                                     | Troca o `LoanChart` provisório. O `PlanVsActualBars` e o `InstallmentTrack` nascem aqui. A tela é pequena e tem testes bons                                                          |
| 3   | **Investimentos**                                                                                                                                                                                                                                | O `ProjectionChart` nasce aqui. Os dados já existem e a tela é isolada                                                                                                               |
| 4   | **Cartões e fatura**                                                                                                                                                                                                                             | Reaproveitam o `Meter`, o `Donut` e o `InstallmentTrack`, que já existem nesse ponto                                                                                                 |
| 5   | **Extrato**                                                                                                                                                                                                                                      | É a tela mais usada, mas a de maior risco: lista longa, filtros, seleção em massa e o maior arquivo de testes. Entra depois que o kit estiver maduro. O `CalendarHeatmap` nasce aqui |
| 6   | **Pessoas e pessoa**                                                                                                                                                                                                                             | O `RankBars` e o `ProjectionChart` em degraus. O saldo ao longo do tempo pode precisar da API                                                                                        |
| 7   | **Recorrentes**                                                                                                                                                                                                                                  | O `MonthAgenda`                                                                                                                                                                      |
| 8   | **Categorias, conexões, configurações, entrar e página não encontrada**                                                                                                                                                                          | Só acabamento, com risco baixo, e reaproveitam o kit inteiro                                                                                                                         |

Cada etapa vira um plano de tela próprio (`docs/redesign/<tela>.md`) e um PR por repositório. O da etapa 0 é [00-fundacao.md](00-fundacao.md).

### 6.2 Dependências

| Item                                    | Precisa de                                                                                                                                                                                                                                             |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Destaque do extrato (`CalendarHeatmap`) | Gasto por dia. Primeiro, testar se o `pace` do `GET /api/dashboard` basta: ele é acumulado dia a dia, então a diferença entre dias dá o gasto diário. Se o extrato precisar de outros períodos, entra uma rota nova na API, `GET /api/movements/daily` |
| Saldo ao longo do tempo (pessoa)        | O histórico dos rateios e recebimentos. Ver se dá para montar no cliente com o que a rota da pessoa já devolve; se não der, um campo novo na API                                                                                                       |
| Participação por categoria (categorias) | O bloco `categories` do resumo do mês, já existente                                                                                                                                                                                                    |
| Composição da fatura                    | Os lançamentos da fatura, já existentes. O cálculo é feito no cliente                                                                                                                                                                                  |
| `FlowBars` (início)                     | Os blocos `income`, `bills`, `otherExpenses`, `people` e `leftover`, já existentes                                                                                                                                                                     |
| `Delta` contra o mês anterior           | O bloco `previous`, já existente                                                                                                                                                                                                                       |
| Bibliotecas                             | Nenhuma nova. Já existem `motion` 15, Tailwind 4 e SVG próprio. O `FlowBars` é feito à mão, sem `d3-sankey`                                                                                                                                            |

### 6.3 Riscos

- **Algarismos tabulares da Sora:** conferido no navegador, a Sora tem algarismos de mesma largura com `tabular-nums`. A fonte fica.
- **Desempenho no extrato:** animar cada linha está proibido. O mapa de calor anima uma vez só.
- **Ocultar valores e títulos-conclusão:** o título não pode vazar um valor. O texto de cada título usa `Money`.
- **Testes:** os specs atuais buscam texto e `aria-label`. As trocas de componente mantêm esses nomes, porque os testes acham as peças por eles, e os mocks continuam só com os helpers de `@mocks/server`.

### 6.4 Dúvidas que ficam para o plano de cada tela

1. ~~O `FlowBars` no início vale o espaço?~~ Decidido no [plano do início](01-inicio.md): entra, com os detalhes do mês recolhidos embaixo.

---

## 7. A fazer no futuro (fora deste redesign)

- **Orçamento por categoria:** limite mensal por categoria, com `BudgetBar` (gasto contra limite, com limiar de atenção) no início e em categorias. Exige um recurso novo na API.
- **Metas de poupança:** uma meta ligada a uma caixinha, com `ProgressRing` até o valor e a data. Exige um recurso novo na API, e reaproveita as caixinhas que o Dindin já lê.
