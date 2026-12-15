# Etapa 7: recorrentes

> Plano detalhado da etapa 7 do [plano global](plano-global.md). Usa o kit da [etapa 0](00-fundacao.md) e as peças das etapas [1](01-inicio.md) a [6](06-pessoas.md). Os valores e nomes aqui são exemplos, nunca dados reais.

## Decisões desta etapa

- **Uma tela só, sem abas.** A agenda do mês mostra assinaturas e receitas juntas. Embaixo vêm duas seções, "assinaturas" e "receitas", cada uma com os seus cards e o botão de criar.
- **O destaque é a agenda do mês, uma faixa de 1 a 31.** Cada dia em que cai algo ganha um marcador: cheio quando já caiu, vazado quando ainda vai cair, vermelho com ícone quando atrasou. Hoje fica marcado. As receitas ficam em cima da faixa e as assinaturas embaixo.
- **No topo, duas barras do que já caiu.** "assinaturas: R$ 123,45 de R$ 234,56 já cobrados" e "receitas: R$ 1.000,00 de R$ 5.000,00 já recebidos", cada uma com um `Meter`.
- **Cada card mostra mini barras do valor.** Uma barra por mês com o valor que veio de verdade, contra uma linha do valor esperado. Assim fica claro quando a cobrança subiu. O mês que não veio fica vazio, com ícone.
- **A API não muda.** `GET /api/recurrences` já devolve as ocorrências de cinco meses atrás até o próximo, com a situação, a data real e o valor.
- **Títulos que são conclusões**, como nas outras telas.

## 1. Tela (`/recorrentes`)

### 1.1 Ordem de leitura

1. Título e a frase de apoio de hoje.
2. **Os dois cards de cima**, lado a lado no `md`, com a mesma altura: assinaturas e receitas do mês.
3. **Painel "o mês"**, na largura toda: a agenda.
4. **"assinaturas"**: os cards e "nova assinatura".
5. **"receitas"**: os cards e "nova receita recorrente".
6. As encerradas, recolhidas no fim de cada seção ("ver as 2 encerradas").

### 1.2 O que entra no mês

- **Só as ativas no mês:** a recorrente com ocorrência do mês atual (`occurrences[].month` igual ao mês de hoje). A encerrada (`endMonth` antes do mês) e a que ainda não começou ficam fora da agenda e dos totais.
- **Já caiu:** a ocorrência `SEEN`, pelo valor real (`amountCents` da ocorrência).
- **Vai cair:** `EXPECTED` sem atraso, pelo valor esperado.
- **Atrasou:** `EXPECTED` com `late`, pelo valor esperado.
- **Não veio:** `MISSED` só aparece em meses passados, nunca no mês atual.
- As contas ficam numa função pura nova, `monthAgenda(recurrences, today)`, em `features/recurrences/month-agenda.ts`. Ela devolve os itens do mês (dia, tipo, situação, valor) e os totais de cada tipo (já caiu, falta e total).

### 1.3 Cards de cima

| Card        | Número grande  | Barra (`Meter`)                     | Linha de apoio                                   |
| ----------- | -------------- | ----------------------------------- | ------------------------------------------------ |
| assinaturas | o total do mês | já cobrado contra o total (`good`)  | "R$ 123,45 já cobrados · 1 atrasada" (com ícone) |
| receitas    | o total do mês | já recebido contra o total (`good`) | "R$ 1.000,00 já recebidos · falta R$ 4.000,00"   |

- **Conclusão de cada card:**
  - assinaturas: "faltam 2 de 3 cobranças", "todas já foram cobradas" ou "1 cobrança atrasou";
  - receitas: "falta 1 receita" ou "tudo já chegou".
- Sem nenhuma recorrente de um tipo, o card desse tipo diz "nenhuma assinatura" ou "nenhuma receita" e oferece criar.

### 1.4 Agenda: `MonthAgenda` (novo, em `shared/ui/charts`)

- **Props:** `month`, `today`, `items: { key, day, kind: 'in' | 'out', status: 'done' | 'due' | 'late', label, cents }[]`, `format` e `label`.
- **Desenho:**
  - uma linha horizontal com os dias 1 a 31 (ou o último dia do mês), com marcas leves a cada 5 dias e no último;
  - o trecho até hoje fica mais escuro; o marcador de hoje é uma linha vertical com "hoje";
  - as receitas (`in`) ficam em cima da linha e as assinaturas (`out`) embaixo, cada uma com o nome curto ao lado;
  - **já caiu:** círculo cheio (`good` nas receitas, `ink` nas assinaturas); **vai cair:** círculo vazado com borda; **atrasou:** círculo `bad` com o ícone de alerta;
  - dois itens no mesmo dia, do mesmo lado, empilham para fora da linha;
  - no celular, a faixa continua horizontal, e os nomes saem dos marcadores e vão para uma legenda embaixo, em ordem de dia.
- **Ponteiro e teclado:** passar o ponteiro, ou focar com Tab, num marcador mostra o nome, o dia, a situação e o valor ("academia · dia 6 · cobrada · R$ 99,90"). As setas andam entre os marcadores.
- **Movimento:** a linha se desenha da esquerda, e os marcadores aparecem em sequência, por dia, uma vez só.
- **Conclusão do painel:**
  - "faltam 3 contas fixas este mês, R$ 234,56";
  - com tudo caído, "o fixo do mês já caiu todo";
  - com atraso, "1 cobrança atrasou: streaming, era 11/12".

### 1.5 Card de cada recorrente

- **Topo:** o nome, "todo dia 6 · conta · categoria" e o valor, como hoje.
- **Selo do mês:** "cobrada em 06/12" (`StatusBadge good`), "prevista para 27/12" (`projected`), "atrasada, era 11/12" (`bad`), "não veio" (`bad`) ou "encerrada" (`Badge`). O "rateio padrão" continua `Badge`.
- **Mini barras (`AmountHistory`, novo, em `shared/ui/charts`):**
  - uma barra por ocorrência, no valor real quando veio e no esperado, tracejada, quando ainda vai cair;
  - uma linha horizontal no valor esperado de hoje;
  - o mês que não veio fica sem barra, com o ícone de alerta embaixo;
  - quando o valor real passa do esperado em mais que a tolerância, a barra ganha `attention` e o card diz "subiu para R$ 109,90 em nov".
  - O `MonthBars` da fatura não serve aqui: ele é uma navegação entre meses, com um mês selecionado. O `AmountHistory` é pequeno, sem eixo, e só mostra o valor de cada mês no ponteiro.
- **Ações:** "editar" e "excluir" continuam, com a confirmação de hoje.

### 1.6 Estados

- Esqueleto: os dois cards, a faixa e uma lista de 3.
- Sem nenhuma recorrente: o `EmptyState` de hoje, com os dois botões de criar, e sem a agenda.
- Erro: o `ErrorState` de hoje.

## 2. Movimento

| O quê          | Como                                                                           |
| -------------- | ------------------------------------------------------------------------------ |
| Primeira carga | Os dois cards e a agenda entram em sequência (`FIRST_LOAD`); os números contam |
| Barras do mês  | O `Meter` cresce da esquerda                                                   |
| Agenda         | A linha se desenha e os marcadores aparecem por dia, uma vez só                |
| Mini barras    | Crescem da base ao aparecer na tela, uma vez só                                |
| Formulário     | Abre com a altura animada, como os outros formulários                          |

Com os valores ocultos, os números não animam, o ponteiro e as conclusões mostram `R$ ••••`, e as barras e os marcadores continuam.

## 3. Arquivos

```
src/shared/ui/charts/
  month-agenda.tsx           (novo)
  amount-history.tsx         (novo)
src/features/recurrences/
  recurrences-page.tsx       (sem abas: cards, agenda e duas seções)
  recurrences-overview.tsx   (novo: os dois cards e a agenda)
  recurrence-tile.tsx        (o card, saído da página, com as mini barras)
  month-agenda.ts            (novo: os itens e os totais do mês)
  conclusions.ts             (novo: as frases)
```

## 4. Entrega, em 2 PRs

| PR  | Repositório | O quê                                                                                                     |
| --- | ----------- | --------------------------------------------------------------------------------------------------------- |
| 7A  | dindin-web  | Tela sem abas, `monthAgenda`, os dois cards com `Meter` e o `MonthAgenda`                                 |
| 7B  | dindin-web  | O card de cada recorrente: selos do kit, mini barras com o esperado e "subiu", e as encerradas recolhidas |

## 5. Verificação

- **Web:** `typecheck`, `lint`, `format:check` e os testes.
- **Specs novos:**
  - `month-agenda.spec.ts`: o que entra no mês (encerrada e a que não começou ficam fora), cada situação, o valor real contra o esperado e os totais;
  - `month-agenda.spec.tsx` (o gráfico): os marcadores por lado e situação, o mesmo dia empilhado, o teclado e os valores ocultos;
  - `amount-history.spec.tsx`: a barra prevista, o mês que não veio, a linha do esperado e o "subiu";
  - `recurrences/conclusions.spec.ts`: cada frase.
- **Specs que mudam:** `recurrences-page.spec.tsx`. Os testes que trocavam de aba passam a usar a seção "receitas". Os mocks continuam só com os helpers de `@mocks/server`.
- **No navegador:**
  - 375 px, 768 px e 1440 px, nos temas claro e escuro;
  - um mês com algo cobrado, algo atrasado e algo a cair; uma recorrente encerrada; um mês sem nada;
  - os dois cards de cima com a mesma altura;
  - com os valores ocultos, nenhum valor aparece no texto, nos `aria-label` nem no ponteiro.
- **Capturas no PR:** com os valores ocultos.
