# Etapa 2: empréstimos

> Plano detalhado da etapa 2 do [plano global](plano-global.md). Usa o kit da [etapa 0](00-fundacao.md) e as peças que nasceram no [início](01-inicio.md). Os valores e nomes aqui são exemplos, nunca dados reais.

## Decisões desta etapa

- **O destaque da lista é "a receber".** O card amarelo mostra o que ainda falta voltar, com o lucro dentro, e um anel de quanto do combinado já voltou. Isso troca o "na rua" que o plano global sugeria: "na rua", lucro e atrasado ficam como KPIs menores ao lado.
- **Parcelas em trilha e em lista.** Na página de um empréstimo, uma trilha de bolinhas (paga, atrasada, a vencer, com ícone e o dia de hoje) fica no topo, ao lado de um anel de parcelas pagas. A lista continua embaixo, com etiquetas de estado.
- **Títulos que são conclusões**, como no início: o nome do card vira o rótulo pequeno de cima, e o nome da região continua o mesmo para os testes.
- **Nada muda na API.** Tudo sai de `GET /api/loans`, `GET /api/loans/portfolio` e `GET /api/loans/:id`.

## 1. Lista (`/emprestimos`)

### 1.1 Ordem de leitura

1. Título, a frase de apoio e o botão "novo empréstimo": como hoje.
2. **Bloco de cima:** "a receber" (herói) e 4 KPIs: na rua, lucro, atrasado e taxa média.
3. **Este mês e esta semana**, lado a lado.
4. **Mês a mês:** previsto contra recebido, 12 meses para trás e 6 para frente.
5. **Por pessoa**, só com mais de uma pessoa (como hoje).
6. **Ativos** e **encerrados**.

Do item 4 para baixo, os blocos aparecem ao rolar (`Reveal`).

### 1.2 Grade do bloco de cima

| Largura        | Como fica                                                         |
| -------------- | ----------------------------------------------------------------- |
| celular (<768) | o herói em cima; os 4 KPIs em 2×2                                 |
| `md` (768+)    | o herói na linha inteira; os 4 KPIs em 2×2 embaixo                |
| `xl` (1280+)   | o herói ocupa 2 de 4 colunas e 2 linhas; os 4 KPIs em 2×2 ao lado |

- No `xl`, a altura do herói é a de duas linhas de KPI. Conferir no navegador que nenhum card fica esticado e vazio (o problema que o início teve).

### 1.3 A receber (herói)

- `Panel` tom `brand`, rótulo "a receber", raio de 32 px.
- **Título-conclusão** (conta em `loans/conclusions.ts`):
  - com algo a receber: "faltam R$ 1.234,56 para voltar";
  - nada a receber, com empréstimos: "tudo já voltou".
- **Número herói:** `totals.remainingCents`, com `Money size="hero"`.
- **Linha de baixo:** "R$ 123,45 de lucro nisso" (`profitToReceiveCents`) e "já voltou R$ 1.234,56" (`receivedCents`).
- **Anel:** o que já voltou contra o total combinado: `receivedCents / (receivedCents + remainingCents)`.
  - O realizado fica cheio e o resto tracejado, como no início, com o rótulo "previsto".
  - No meio, a porcentagem e "já voltou".
  - Os empréstimos dados como perdidos ficam fora da conta: o anel fala do que ainda vai voltar.

### 1.4 KPIs

Os 4 usam o `KpiCard` do kit, com `Money size="kpi"`:

| KPI        | Valor                       | Texto auxiliar                                  | Significado                |
| ---------- | --------------------------- | ----------------------------------------------- | -------------------------- |
| na rua     | `capitalAtRiskCents`        | "3 ativos"                                      | neutro                     |
| lucro      | `realizedProfitCents`       | "+ R$ 123,45 ainda por vir" (`profitToReceive`) | `good` quando > 0          |
| atrasado   | `overdueCents`              | "em 1 empréstimo"                               | `bad` com ícone quando > 0 |
| taxa média | `averageMonthlyRatePercent` | "R$ 123,45 perdido", quando há perda            | neutro; a perda em `bad`   |

- Com nada atrasado, o KPI "atrasado" mostra "nada atrasado" com `StatusBadge status="good"`, em vez de "R$ 0,00".

### 1.5 Este mês e esta semana

- Dois `Panel`, lado a lado a partir do `md`.
- **Título-conclusão:**
  - "recebeu R$ 1.234,56 de R$ 2.345,67" enquanto falta algo;
  - "tudo recebido" quando `outstandingCents` é zero e havia previsto;
  - "nada previsto" quando o previsto é zero.
- **`Meter` novo** (`src/shared/ui/meter.tsx`): recebido contra previsto, tom `good`, `role="meter"`, crescendo com `scaleX`. Embaixo, os três números de hoje (previsto, recebido, falta) numa linha.
- O `Meter` já nasce com tons por limiar (`thresholds`), porque os cartões vão usar para o limite. Aqui ele usa só o tom fixo.

### 1.6 Mês a mês: `PlanVsActualBars`

Troca o `LoanChart` provisório (`src/features/loans/loan-chart.tsx` sai).

```ts
PlanVsActualBars({ months: IPlanMonth[], today: string, format, label })
// IPlanMonth = { key: '2026-12', label: 'dez', planned, actual, note? }
```

- **Arquivo:** `src/shared/ui/charts/plan-vs-actual-bars.tsx`. Os recorrentes vão usar depois.
- **Desenho:**
  - uma coluna por mês, na mesma base;
  - o previsto é a barra larga de trás, hachurada (`swatch="hatched"` da legenda);
  - o recebido é a barra estreita da frente, cheia, em `series-3`;
  - os meses depois de hoje mostram só o previsto, com contorno tracejado;
  - uma linha vertical marca o mês atual, com o rótulo "hoje".
- **Detalhe:** o `ChartTooltip` mostra o mês, o previsto, o recebido, o que falta e o lucro recebido (`receivedProfitCents`).
- **No celular:** um rótulo de mês sim, outro não, e sempre o atual (como hoje).
- **Animação:** as barras crescem da base em sequência (`DURATION.bars`, `STAGGER.bars`), uma vez só, ao aparecer.
- **Título-conclusão:** "até jun/27, devem voltar R$ 1.234,56", somando o `outstandingCents` do mês atual até o último mês do gráfico.

### 1.7 Por pessoa: `RankBars`

```ts
RankBars({ items: IRankItem[], format, label })
// IRankItem = { key, label, cents, hint?, status?: { status: Status, text: string } }
```

- **Arquivo:** `src/shared/ui/charts/rank-bars.tsx`. Pessoas e categorias vão usar depois.
- Uma linha por pessoa, ordenada pelo que falta receber (`remainingCents`), com o nome à esquerda, a barra no meio e o valor escrito no fim.
- **Texto auxiliar:** "2 ativos · lucro R$ 123,45".
- Quem tem atraso ganha `StatusBadge status="bad"` com "R$ 123,45 atrasado".
- Quem não deve mais nada vai para o fim, sem barra.
- **Título-conclusão:** "Ana tem a maior parte: R$ 1.234,56".
- **Animação:** as barras crescem com `scaleX`, em sequência.

### 1.8 Ativos e encerrados (`LoanTile`)

- A situação vira `StatusBadge`:

| Situação  | Status    | Palavra   |
| --------- | --------- | --------- |
| em dia    | `good`    | em dia    |
| em atraso | `bad`     | em atraso |
| quitado   | `good`    | quitado   |
| perdido   | `neutral` | perdido   |

- A barra de parcelas vira o `Meter` (pagas contra total).
- **A próxima parcela** usa `formatRelativeDay`: "próxima em 2 dias · R$ 240,00".
- O atraso vira `StatusBadge status="bad"`: "R$ 240,00 atrasado".
- Hover: sobe 2 px e escurece a borda, como os `Panel` interativos.
- Os encerrados ficam mais discretos (texto `ink-muted`, sem destaque no hover).

### 1.9 Carregando, vazio e erro

- O esqueleto ganha o formato novo: o herói alto ao lado de 4 KPIs, depois o gráfico e a lista.
- Vazio e erro continuam com `EmptyState` e `ErrorState`.

## 2. Página de um empréstimo (`/emprestimos/:loanId`)

### 2.1 Ordem de leitura

1. "← empréstimos", o nome da pessoa e o contrato ("R$ 1.000,00 em 5× semanais de R$ 240,00"). A situação vira `StatusBadge`.
2. **Herói:** o que falta receber e a trilha das parcelas.
3. **Números do contrato**, numa linha de KPIs pequenos.
4. Os botões (corrigir, dar como perdido, apagar): como hoje.
5. **Parcelas** (lista) e **recebimentos**, lado a lado a partir do `xl`.

### 2.2 Herói

- `Panel` tom `brand`, rótulo "a receber" (ou "perdido", se foi dado como perdido).
- **Título-conclusão** (`loans/conclusions.ts`):
  - em dia: "em dia: faltam R$ 1.234,56 em 2 parcelas";
  - em atraso: "2 parcelas atrasadas: R$ 480,00";
  - quitado: "quitado: voltou R$ 1.234,56, com R$ 234,56 de lucro";
  - perdido: "dado como perdido: R$ 1.234,56".
- **Número herói:** `remainingCents` (ou `lossCents`, se perdido), com `Money size="hero"`.
- **Anel:** parcelas pagas contra o total, com "3 de 5" no meio. O que falta fica tracejado.
- **A trilha** (`InstallmentTrack`, seção 2.3) ocupa a largura do card, embaixo do número.

### 2.3 `InstallmentTrack`

```ts
InstallmentTrack({ items: ITrackItem[], today: string, format, label })
// ITrackItem = { key, label: '3ª', date, cents, paidCents, status: 'PAID' | 'PARTIAL' | 'OVERDUE' | 'PENDING' }
```

- **Arquivo:** `src/shared/ui/charts/installment-track.tsx`. A fatura vai usar depois, nas compras parceladas.
- **Desenho:** uma bolinha por parcela, ligadas por uma linha.

| Estado   | Bolinha                   | Ícone           |
| -------- | ------------------------- | --------------- |
| paga     | cheia, `good`             | `CheckIcon`     |
| parcial  | metade cheia, `attention` | `AttentionIcon` |
| atrasada | cheia, `bad`              | `WarningIcon`   |
| a vencer | vazia, contorno tracejado | —               |

- A linha entre as pagas é cheia; dali em diante, tracejada.
- Um marcador "hoje" fica entre as duas parcelas em volta da data de hoje.
- Embaixo, só a data da primeira, a de hoje e a da última.
- **Detalhe:** ao passar ou tocar numa bolinha, o `ChartTooltip` mostra "3ª · 07/12 · R$ 240,00 · paga" (e "pagou R$ 120,00" na parcial).
- **Muitas parcelas:** até 16 cabem na largura. Acima disso, a trilha rola na horizontal e abre mostrando a parcela de hoje.
- **Animação:** a linha se desenha da esquerda para a direita (`pathLength`) e as bolinhas aparecem em sequência, uma vez só.
- **Teclado:** a trilha recebe foco e as setas andam entre as parcelas, como no `PaceChart`.

### 2.4 Números do contrato

Uma linha de KPIs pequenos (`Money size="card"`), em 2 colunas no celular e 5 no `xl`:

- taxa ("30,47% ao mês");
- já voltou;
- lucro: "R$ 160,00 de R$ 200,00" (realizado contra combinado), com um `Meter` fino embaixo;
- capital na rua (ou "faltava receber", se perdido);
- emprestado em (a data).

O "atrasado" sai daqui, porque já está na conclusão do herói e na trilha. A nota do empréstimo vai para uma linha de texto auxiliar.

### 2.5 Parcelas (lista)

- O estado de cada parcela vira `StatusBadge` (paga `good`, parcial `attention`, atrasada `bad`, a vencer `neutral`), no lugar do texto colorido.
- "pagou R$ 120,00" continua ao lado, na parcial e na atrasada.
- A parcela da vez (a primeira não paga) ganha um fundo `raised`.

### 2.6 Recebimentos

- As listas de recebimentos, "recebido antes do Dindin" e "dinheiro que saiu" continuam.
- Os valores que entraram usam `Money meaning="good"`; o que saiu fica neutro.
- As datas usam `formatRelativeDay` quando são da última semana ("ontem", "há 3 dias"), e a data curta nas outras.

## 3. Movimento

| O quê           | Como                                                                        |
| --------------- | --------------------------------------------------------------------------- |
| Primeira carga  | O herói e os KPIs entram em sequência (`FIRST_LOAD`); os números contam     |
| Anel            | Desenha o realizado e depois aparece o tracejado                            |
| Trilha          | A linha se desenha e as bolinhas aparecem em sequência                      |
| `Meter`         | Cresce com `scaleX` a partir da esquerda                                    |
| Gráficos        | Barras crescem da base (mês a mês) ou da esquerda (por pessoa), ao aparecer |
| Abaixo da dobra | `Reveal`: mês a mês, por pessoa, ativos e encerrados                        |

Com os valores ocultos, os números não animam e os detalhes mostram `R$ ••••`. Proporções (barras, anel, trilha) continuam, porque não revelam valores.

## 4. Arquivos

```
src/shared/ui/
  meter.tsx                       (novo)
  charts/plan-vs-actual-bars.tsx  (novo)
  charts/rank-bars.tsx            (novo)
  charts/installment-track.tsx    (novo)
src/features/loans/
  conclusions.ts                  (novo: as frases das duas telas)
  loans-page.tsx                  (herói, KPIs, este mês/semana, gráficos)
  loan-tile.tsx                   (StatusBadge, Meter, próxima parcela)
  loan-page.tsx                   (herói com trilha, KPIs, lista com StatusBadge)
  loan-labels.ts                  (SITUATION passa a dar o Status do kit)
  loan-chart.tsx                  (sai)
```

## 5. Entrega, em 2 PRs

| PR  | O que entra                                                                                                                 |
| --- | --------------------------------------------------------------------------------------------------------------------------- |
| 2A  | A lista: herói "a receber", KPIs, `Meter`, este mês/semana, `PlanVsActualBars`, `RankBars`, `LoanTile` novo e as conclusões |
| 2B  | A página do empréstimo: herói com anel, `InstallmentTrack`, KPIs do contrato, lista com `StatusBadge` e recebimentos        |

## 6. Verificação

- **Checagens:** `typecheck`, `lint`, `format:check` e os testes.
- **Specs novos:**
  - `loans/conclusions.spec.ts`: cada frase, com algo a receber, tudo recebido, nada previsto, em dia, em atraso, quitado e perdido;
  - `meter.spec.tsx`: o valor, o `role="meter"` e os tons por limiar;
  - `plan-vs-actual-bars.spec.tsx`: os meses futuros só com previsto, o marcador de hoje, o detalhe e o modo oculto;
  - `rank-bars.spec.tsx`: a ordem, o valor escrito e a etiqueta de atraso;
  - `installment-track.spec.tsx`: o estado de cada bolinha, o marcador de hoje, o detalhe e as setas.
- **Specs que mudam:** os de `loans-page.spec.tsx` e `loan-page.spec.tsx` que procuram os números antigos (`Stat`) passam a procurar pelos KPIs e pelo herói, com `toHaveTextContent` onde o número herói fica dividido.
- **No navegador:**
  - 375 px, 768 px, 1280x800 e 1920x1080, nos temas claro e escuro;
  - nenhum card esticado e vazio, em nenhuma largura;
  - um empréstimo em dia, um em atraso, um quitado e um perdido;
  - com os valores ocultos, nenhum valor aparece.
- **Capturas no PR:** com os valores ocultos.
