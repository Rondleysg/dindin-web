# Etapa 4: cartões e fatura

> Plano detalhado da etapa 4 do [plano global](plano-global.md). Usa o kit da [etapa 0](00-fundacao.md) e as peças que nasceram no [início](01-inicio.md), em [empréstimos](02-emprestimos.md) e em [investimentos](03-investimentos.md). Os valores e nomes aqui são exemplos, nunca dados reais.

## Decisões desta etapa

- **O destaque da lista é "a pagar".** O card amarelo soma o que ainda vai sair do bolso: as faturas fechadas sem pagar (o que falta delas) e as abertas. A frase diz quando vence a próxima. O limite usado vira um KPI ao lado: ele inclui parcelas de meses à frente e ficaria bem maior que as faturas.
- **Cada cartão ganha um desenho de cartão.** Um cartãozinho desenhado (nome, `•• 4019` e banco), com a barra do limite embaixo, que muda de cor perto do fim, e as faturas aberta e fechada com etiqueta de estado.
- **Na fatura, os meses viram barras.** Uma barra por fatura, com a altura do total: as passadas cheias, as futuras tracejadas e a da tela em destaque. Clicar abre a fatura. Troca a faixa de chips.
- **Títulos que são conclusões**, como nas outras telas.
- **Nada muda na API.** Tudo sai de `GET /api/cards`, `GET /api/cards/:id/bills` e `GET /api/cards/:id/bills/:month`. As contas novas (a pagar, composição da fatura) ficam no cliente, em funções puras com testes.

## 1. Lista (`/cartoes`)

### 1.1 Ordem de leitura

1. Título e a frase de apoio, como hoje.
2. **Bloco de cima:** "a pagar" (herói) e 4 KPIs: limite usado, vence primeiro, atrasado e abertas.
3. **Os cartões**, em grade, ordenados pela próxima fatura a vencer.

### 1.2 Grade do bloco de cima

A mesma de empréstimos e investimentos: o herói em cima no celular, na linha inteira com os KPIs em 2×2 embaixo a partir do `sm`, e ocupando 2 de 4 colunas e 2 linhas no `xl`.

### 1.3 A pagar (herói)

- `Panel` tom `brand`, rótulo "a pagar", raio de 32 px.
- **A conta** (`cards/card-totals.ts`), por cartão:
  - a fechada, quando não está paga (`UNPAID`, `PARTIAL` ou `OVERDUE`): o total menos o que já foi pago;
  - a aberta: o total até agora;
  - as futuras ficam de fora (já entram no limite usado).
- **Título-conclusão:**
  - "a próxima vence em 3 dias: R$ 1.234,56 no platinum";
  - com uma atrasada: "1 fatura atrasada: R$ 1.234,56";
  - nada a pagar: "nada a pagar agora".
- **Número herói:** a soma, com `Money size="hero"`.
- **Linha de baixo:** "R$ 1.234,56 em faturas fechadas · R$ 567,89 nas abertas".
- **Por cartão:** uma `SegmentedBar` no tom do amarelo (`on-brand` com opacidades diferentes), uma fatia por cartão, com a legenda curta embaixo. Com um cartão só, a barra some.

### 1.4 KPIs

| KPI            | Valor                              | Texto auxiliar                          | Significado                                  |
| -------------- | ---------------------------------- | --------------------------------------- | -------------------------------------------- |
| limite usado   | soma de `usedCents`                | `Meter` com o % de soma de `limitCents` | o `Meter` usa os limiares (atenção, ruim)    |
| vence primeiro | o valor da próxima fatura a vencer | "platinum · em 3 dias"                  | `attention` com ícone quando faltam ≤ 5 dias |
| atrasado       | o que falta pagar das atrasadas    | "em 1 cartão"                           | `bad` com ícone; sem atraso, "nada atrasado" |
| abertas        | soma das abertas                   | "fecham entre 27/12 e 03/01"            | neutro                                       |

- Os cartões sem limite informado ficam fora da conta do limite, e o texto auxiliar diz "sem o limite de 1 cartão".

### 1.5 Cada cartão

- **Desenho de cartão** (`cards/card-art.tsx`): proporção de cartão de verdade, raio de 16 px, fundo `ink` com texto `canvas` (o amarelo é só do herói). Mostra o nome, `•• 4019` e o banco abreviado (`shortEntityName`). Sem marca de bandeira nem logo.
- **Limite:** `Meter` com `thresholds={{ attention: 0.8, bad: 1 }}`: neutro até 80%, atenção acima, ruim acima de 100%. Embaixo, "usado R$ X · disponível R$ Y de R$ Z". Troca a `LimitBar` amarela.
- **Faturas:** as linhas da aberta e da fechada continuam como links, com `StatusBadge` no lugar do `Badge`:

| Estado da fatura    | Etiqueta             | Status      |
| ------------------- | -------------------- | ----------- |
| paga                | "paga"               | `good`      |
| vence em até 5 dias | "vence em 3 dias"    | `attention` |
| vence depois        | "vence 10/01"        | `neutral`   |
| paga em parte       | "falta R$ 123,45"    | `attention` |
| atrasada            | "atrasada há 4 dias" | `bad`       |
| aberta              | "fecha em 13 dias"   | `neutral`   |

- **Layout:** no celular, o desenho em cima e o resto embaixo; a partir do `md`, o desenho à esquerda (largura fixa) e o limite e as faturas à direita. A grade é de 1 coluna até o `lg` e 2 a partir dele, para os cards não ficarem espremidos.

## 2. Fatura (`/cartoes/:cardId/:month`)

### 2.1 Ordem de leitura

1. "← cartões", o nome do cartão e "fatura de janeiro de 2027", como hoje.
2. **Os meses em barras.**
3. **Bloco de cima:** a fatura (herói) e "do que é feita" (composição), lado a lado a partir do `lg`.
4. **Os lançamentos.**

### 2.2 Meses em barras: `MonthBars`

Peça nova do kit (`src/shared/ui/charts/month-bars.tsx`), que os recorrentes podem usar depois.

```ts
MonthBars({
  months: { key: '2027-01', label: 'jan/27', cents, kind: 'past' | 'current' | 'future', href }[],
  selected: '2027-01',
  format,
  label,
})
```

- Uma barra por fatura, com a altura proporcional ao total e o mês embaixo.
- **Desenho:**
  - passadas: cheias em `ink-muted`;
  - a aberta (`current`): cheia em `series-1`;
  - futuras: hachuradas e com borda tracejada, como o previsto do `PlanVsActualBars`;
  - a da tela: fundo `brand` atrás da coluna, como o chip de hoje.
- Cada barra é um link (`aria-current="page"` na da tela). O detalhe mostra o mês, o total e o estado ("paga", "aberta", "futura").
- Com muitas faturas, a faixa rola e abre centrada na fatura da tela, como hoje.
- **Animação:** as barras crescem da base, em sequência, uma vez só; trocar de fatura não anima de novo.

### 2.3 A fatura (herói)

- `Panel` tom `brand`, rótulo pelo estado: "fatura aberta", "fatura fechada" ou "fatura futura".
- **Título-conclusão** (`cards/conclusions.ts`):
  - paga: "paga";
  - fechada sem pagar: "vence em 3 dias" ou "vence 10/01";
  - paga em parte: "falta pagar R$ 123,45";
  - atrasada: "atrasada há 4 dias";
  - aberta: "fecha em 13 dias";
  - futura: "R$ 1.234,56 já lançado ou previsto".
- **Número herói:** o total, com `Money size="hero"`.
- **Linhas de baixo:** "fecha 27/12 · vence 04/01 · mínimo R$ X", a contagem ("12 lançamentos · 3 parcelas previstas") e a nota de hoje (de onde vem o total), em `text-sm opacity-75`.
- **Pagamento:** numa fechada ainda não paga, um `Meter` de pago sobre o total, no tom do amarelo.

### 2.4 Do que é feita (composição)

- `Panel` "do que é feita", com uma `Donut` e a legenda.
- **As fatias** (`cards/bill-composition.ts`, função pura com testes):
  - **à vista:** lançamentos sem parcela;
  - **parcela nova:** a 1ª parcela de uma compra;
  - **parcela antiga:** parcelas de compras de faturas anteriores (2ª em diante), reais ou projetadas;
  - **assinaturas previstas:** os itens `EXPECTED`;
  - **encargos:** juros, multa e IOF que o banco lança como lançamento (pela descrição), mais a diferença entre o total do banco e a soma dos lançamentos. Os `charges` aparecem por extenso embaixo da legenda.
- Créditos e estornos (valores positivos) não entram nas fatias: viram uma linha embaixo, "− R$ 12,34 de estornos".
- **A parte das pessoas:** uma linha "R$ 123,45 disso é das pessoas", somando as partes do rateio de outras pessoas (`shares` com `personId`). Antes de implementar, conferir se a parte de um rateio de compra vale por parcela ou pela compra inteira.
- **Título-conclusão:** a maior fatia, por exemplo "metade é parcela antiga" (de 45% a 55%), "62% é à vista" ou "tudo à vista".
- As cores seguem a ordem fixa das séries; os encargos usam `bad`, porque são custo a mais.

### 2.5 Lançamentos

- A lista continua, com o rateio, a classificação e o editor como hoje.
- **Etiquetas:** "pendente" vira `StatusBadge attention`; "projetada" e "assinatura prevista" viram `StatusBadge projected`.
- **Valores:** créditos com `Money meaning="good"`; projetados e neutros continuam em `ink-muted`.
- **Parcelas de uma compra:** o `PurchaseTimeline` passa a usar o `InstallmentTrack` do kit, no tom de superfície.
  - As parcelas já lançadas aparecem como "lançada" e as projetadas como "projetada" (o `InstallmentTrack` aceita outras palavras para os estados).
  - O "hoje" é o de verdade (cada parcela vence por volta do dia 10 do mês da fatura), e a parcela da fatura na tela ganha um anel.
  - O `InstallmentTrack` ganha um `dateLabel` opcional por item, para mostrar "jan/27" no lugar do dia.
- A frase de compra ("compra de 05/09, em 10 parcelas, total estimado R$ X") continua em cima da trilha.

## 3. Movimento

| O quê           | Como                                                                    |
| --------------- | ----------------------------------------------------------------------- |
| Primeira carga  | O herói e os KPIs entram em sequência (`FIRST_LOAD`); os números contam |
| `Meter`         | Cresce com `scaleX`; a cor do limiar já vem certa, sem trocar no meio   |
| Meses em barras | As barras crescem da base, uma vez só                                   |
| Composição      | As fatias da rosca crescem em sequência                                 |
| Parcelas        | A trilha aparece ao abrir a compra                                      |

Com os valores ocultos, os números não animam, os detalhes mostram `R$ ••••`, e as formas (barras, rosca, `Meter`) continuam.

## 4. Arquivos

```
src/shared/ui/
  charts/month-bars.tsx           (novo)
  charts/installment-track.tsx    (dateLabel opcional)
src/features/cards/
  card-totals.ts                  (novo: a pagar, limite, vence primeiro, atrasado)
  bill-composition.ts             (novo: as fatias e a parte das pessoas)
  conclusions.ts                  (novo: as frases das duas telas)
  card-art.tsx                    (novo)
  cards-page.tsx                  (herói, KPIs, cartões)
  bill-labels.ts                  (billStatus passa a dar o Status do kit)
  bill-page.tsx                   (barras, herói, composição, etiquetas)
  purchase-timeline.tsx           (InstallmentTrack)
```

## 5. Entrega, em 3 PRs

| PR  | O que entra                                                                                          |
| --- | ---------------------------------------------------------------------------------------------------- |
| 4A  | A lista: `card-totals`, herói "a pagar", KPIs, desenho de cartão, `Meter` com limiar e `StatusBadge` |
| 4B  | A fatura, parte de cima: `MonthBars`, herói da fatura e "do que é feita"                             |
| 4C  | A fatura, lançamentos: etiquetas do kit, créditos em `good` e as parcelas no `InstallmentTrack`      |

## 6. Verificação

- **Checagens:** `typecheck`, `lint`, `format:check` e os testes.
- **Specs novos:**
  - `cards/card-totals.spec.ts`: fechada paga, sem pagar, paga em parte e atrasada; cartão sem limite; nenhum cartão;
  - `cards/bill-composition.spec.ts`: cada fatia, estornos fora das fatias, encargos com a diferença do banco e a parte das pessoas;
  - `cards/conclusions.spec.ts`: cada frase das duas telas;
  - `month-bars.spec.tsx`: os links, o mês da tela, as futuras e o modo oculto.
- **Specs que mudam:** `cards-page.spec.tsx` (o herói, os KPIs e as etiquetas) e `bill-page.spec.tsx` (as barras no lugar dos chips, o herói e a composição).
- **No navegador:**
  - 375 px, 768 px, 1280x800 e 1920x1080, nos temas claro e escuro;
  - um cartão perto do limite, uma fatura atrasada, uma paga, uma aberta e uma futura;
  - nenhum card esticado e vazio;
  - com os valores ocultos, nenhum valor aparece.
- **Capturas no PR:** com os valores ocultos.
