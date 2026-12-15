# Etapa 6: pessoas e pessoa

> Plano detalhado da etapa 6 do [plano global](plano-global.md). Usa o kit da [etapa 0](00-fundacao.md) e as peças das etapas [1](01-inicio.md) a [5](05-extrato.md). Os valores e nomes aqui são exemplos, nunca dados reais.

## Decisões desta etapa

- **Pessoas vira um ranking.** Do maior saldo para o menor, com barra, valor escrito e o selo "vencido". Quem está em dia vai para o fim, sem barra. Clicar numa pessoa abre a página dela.
- **Empréstimos ficam separados, com aviso.** O saldo continua só com rateios, como hoje. A pessoa com empréstimo aberto ganha uma linha "+ R$ 2.000,00 de empréstimo", com link para o empréstimo.
- **O destaque da pessoa é o saldo em degraus.** Uma linha do saldo ao longo do tempo: sobe quando uma parte vence e desce quando a pessoa paga. O passado é cheio; o futuro, tracejado até a última parcela.
- **A cobrança vira um card ao lado do saldo**, com o começo da mensagem à vista e o botão "copiar". Com tudo pago, o card diz "nada a cobrar".
- **A API não muda.** O saldo no tempo sai do que `GET /api/people/:id` já devolve: o saldo inicial, as partes (`schedule`) e os recebimentos (`repayments`).
- **Títulos que são conclusões**, como nas outras telas.

## 1. Pessoas (`/pessoas`)

### 1.1 Ordem de leitura

1. Título e a frase de apoio de hoje.
2. **Card herói amarelo**, na largura toda: "a receber" grande, com "já vencido" e "a vencer" ao lado. A conclusão diz "4 pessoas te devem R$ 1.234,56".
3. **Painel "quem te deve"**, na largura toda: o ranking.
4. "nova pessoa", a data de início e as arquivadas, como hoje.

O herói e o ranking ficam um embaixo do outro, cada um na largura toda. Lado a lado, o ranking (que cresce com o número de pessoas) deixaria o herói alto e vazio.

### 1.2 Card herói

| Número     | De onde vem                                                 | Como aparece                                      |
| ---------- | ----------------------------------------------------------- | ------------------------------------------------- |
| a receber  | soma dos saldos positivos das pessoas ativas                | `Money` herói, contando                           |
| já vencido | soma de `overdueCents`                                      | `Money` com ícone de alerta quando passa de zero  |
| a vencer   | soma de `upcomingCents`                                     | `Money`                                           |
| você deve  | soma dos saldos negativos (crédito da pessoa), só se houver | linha de apoio: "e você deve R$ 12,34 a 1 pessoa" |

- **Conclusão:** "4 pessoas te devem R$ 1.234,56"; com uma só, "Ana te deve R$ 600,00"; com ninguém devendo, "ninguém te deve nada".

### 1.3 Ranking: `RankBars`

- **Itens:** as pessoas ativas, com o saldo (`outstandingCents`) como tamanho da barra.
- **Apoio embaixo do nome:**
  - "a vencer R$ 123,45", quando há;
  - "+ R$ 2.000,00 de empréstimo", quando há empréstimo ativo com `remainingCents` acima de zero (a soma por pessoa vem de `GET /api/loans`). O texto é um link para o empréstimo; com mais de um, para `/emprestimos`.
- **Selo:** "vencido R$ 200,00" (`StatusBadge bad`) quando `overdueCents` passa de zero.
- **Em dia e crédito:** quem está em zero vai para o fim, sem barra, com o valor "em dia". Quem tem crédito também vai para o fim, sem barra, com "crédito de R$ 12,34" em `good`.
- **Conclusão do painel:** "Ana deve a maior parte: 45% do que falta"; com uma pessoa só, o painel fica sem conclusão.
- **Mudanças no `RankBars`** (o empréstimo é o outro lugar que o usa, e continua igual):
  - `to?: string` por item: o nome vira link;
  - `value?: ReactNode` por item: troca o valor escrito ("em dia", "crédito de …");
  - os itens com valor trocado vão para o fim, na ordem em que chegaram.

### 1.4 Estados

- Esqueleto: o herói e uma lista de 4 linhas, como hoje.
- Ninguém cadastrado: o `EmptyState` de hoje, e o herói não aparece.
- Erro: o `ErrorState` de hoje.

## 2. Pessoa (`/pessoas/:personId`)

### 2.1 Ordem de leitura

1. "← pessoas", o nome e o selo "arquivada". As ações "editar" e "arquivar" vão para a direita do título.
2. **Linha de cima** (2 colunas no `lg`, com a mesma altura):
   - **saldo:** o saldo grande ("falta R$ 600,00", "crédito de R$ 12,34" ou "em dia"), o selo "vencido R$ 200,00", e vencido, a vencer, já pagou e saldo inicial em 2×2. Embaixo, "contando a partir de …" e o link "mudar", como hoje;
   - **cobrança:** o card da mensagem.
3. **Painel "o saldo no tempo"**: o gráfico em degraus.
4. Empréstimos, quando há (os `LoanTile` de hoje).
5. As listas "já venceu", "a vencer" e "recebimentos".

### 2.2 Card de cobrança

- **Mostra:**
  - as primeiras linhas da mensagem, cortadas com um esmaecido embaixo, na altura do card do saldo;
  - os botões "copiar" e "ver tudo". "ver tudo" abre a mensagem inteira no card, que então cresce.
- **Valores ocultos:** a tela mostra `R$ ••••`, e o texto copiado vai com os valores de verdade, como hoje.
- **Nada a cobrar:** com saldo em zero ou crédito, e sem parcela de empréstimo atrasada, o card diz "nada a cobrar", com `StatusBadge good` "em dia", e esconde os botões.
- **Título:** "cobrança"; a conclusão diz "R$ 200,00 já venceu" ou "nada venceu ainda".

### 2.3 O saldo no tempo: `ProjectionChart` com `step`

- **Os pontos** saem de uma função pura nova, `balanceHistory(detail, today)`, em `features/people/balance-history.ts`:
  - **início:** a data de início (`startDate`) com o saldo inicial. Sem data de início, o dia antes do primeiro evento, com o saldo inicial;
  - **cada parte que venceu** (`schedule` com `dueDate` até hoje) soma no dia em que vence. Estorno (valor negativo) desce;
  - **cada recebimento** desce no dia em que caiu;
  - **hoje** fecha o realizado, com o saldo de agora. Ele tem que bater com `outstandingCents` menos o que ainda vai vencer; o teste confere isso;
  - **o futuro** (`projected` do gráfico): as partes depois de hoje, somadas no dia em que vencem, até a última. As partes projetadas (`projected: true`) entram igual: o tracejado já diz "previsto".
  - Eventos do mesmo dia viram um ponto só.
- **Marcas:** cada dia com evento ganha uma bolinha. `in` (+) é a parte que venceu e `out` (−) é o pagamento, com a descrição no ponteiro ("venceu: MERCADO 2/6", "pagou: PIX ANA"). Com vários no mesmo dia, o ponteiro lista todos.
- **Eixo:** `formatCompactCents`. O marcador de hoje e o ponteiro vêm do `ProjectionChart`.
- **Conclusão:**
  - "Ana te deve R$ 600,00 desde out", com "desde" no primeiro dia depois da última vez em que o saldo foi zero (ou no início);
  - com saldo zero, "em dia desde 05/12";
  - com futuro, o subtítulo diz "e vencem mais R$ 1.234,56 até set/27".
- **Sem histórico:** nada rateado nem pago e sem saldo inicial, o painel não aparece; fica o `EmptyState` de hoje.

### 2.4 Listas

- **já venceu:** como hoje, com a data e a parcela. O valor do estorno usa `Money meaning="good"`.
- **a vencer:**
  - mostra as 5 próximas e um botão "ver as outras 38";
  - "projetada" vira `StatusBadge projected` "previsto".
- **recebimentos:** como hoje, com `Money meaning="good"`.
- **Sem animação por linha**, como no extrato.

### 2.5 Estados

- Esqueleto: as duas cards de cima, o gráfico e uma lista.
- Erro: o `ErrorState` de hoje.

## 3. Movimento

| O quê          | Como                                                                                |
| -------------- | ----------------------------------------------------------------------------------- |
| Primeira carga | O herói, o ranking e os cards entram em sequência (`FIRST_LOAD`); os números contam |
| Ranking        | As barras crescem da esquerda em sequência, uma vez só, ao aparecer na tela         |
| Saldo no tempo | A linha se desenha da esquerda; o tracejado vem depois                              |
| Cobrança       | "ver tudo" abre a mensagem com a altura animada                                     |
| Listas         | Nada                                                                                |

Com os valores ocultos, os números não animam, o ponteiro e os títulos mostram `R$ ••••`, e as barras e a linha continuam.

## 4. Arquivos

```
src/shared/ui/charts/
  rank-bars.tsx              (to e value por item)
src/features/people/
  people-page.tsx            (herói, ranking)
  people-overview.tsx        (novo: herói e ranking)
  person-page.tsx            (linha de cima, gráfico, listas)
  person-overview.tsx        (novo: saldo, cobrança e o gráfico)
  balance-history.ts         (novo: pontos, futuro e marcas)
  conclusions.ts             (novo: as frases)
```

## 5. Entrega, em 3 PRs

| PR  | Repositório | O quê                                                                                  |
| --- | ----------- | -------------------------------------------------------------------------------------- |
| 6A  | dindin-web  | Pessoas: herói, ranking com `to` e `value`, e a linha de empréstimo                    |
| 6B  | dindin-web  | Pessoa: o card do saldo, o card de cobrança, o `balanceHistory` e o gráfico em degraus |
| 6C  | dindin-web  | Pessoa: as listas com os selos do kit, "ver as outras" e as ações ao lado do título    |

## 6. Verificação

- **Web:** `typecheck`, `lint`, `format:check` e os testes.
- **Specs novos:**
  - `balance-history.spec.ts`: com e sem data de início, o estorno, pagamentos e partes no mesmo dia, o fim do realizado batendo com o saldo da API, e o futuro;
  - `people/conclusions.spec.ts`: cada frase, com uma, várias e nenhuma pessoa;
  - `rank-bars.spec.tsx`: o link e o valor trocado no fim.
- **Specs que mudam:** `people-page.spec.tsx` e `person-page.spec.tsx`. Os nomes acessíveis de hoje continuam ("a receber", "saldo", "Mensagem de cobrança", "já venceu", "a vencer", "recebimentos"), para mexer o mínimo. Os mocks continuam só com os helpers de `@mocks/server`.
- **No navegador:**
  - 375 px, 768 px e 1440 px, nos temas claro e escuro;
  - pessoas: com várias pessoas, com uma só e com empréstimo;
  - pessoa: com muitas partes a vencer, só com recebimentos, em dia e sem nada;
  - o saldo e a cobrança com a mesma altura, sem espaço vazio;
  - com os valores ocultos, nenhum valor aparece no texto, nos `aria-label` nem na prévia da mensagem.
- **Capturas no PR:** com os valores ocultos.
