# Etapa 5: extrato

> Plano detalhado da etapa 5 do [plano global](plano-global.md). Usa o kit da [etapa 0](00-fundacao.md) e as peças das etapas [1](01-inicio.md) a [4](04-cartoes.md). Os valores e nomes aqui são exemplos, nunca dados reais.

## Decisões desta etapa

- **O extrato abre no mês atual.** Em cima, "‹ dezembro de 2026 ›", com setas para trocar de mês. O período livre (de/até) e "todo o histórico" continuam, dentro dos filtros.
- **O destaque é um calendário de calor.** O mês numa grade de 7 colunas, cada dia mais forte quanto mais saiu. Clicar num dia filtra a lista por ele. Ao lado, entradas, saídas, saldo e a fila "a revisar".
- **Filtros viram busca e etiquetas.** Uma busca por texto (a API já aceita `q`) e um botão "filtros" que abre os campos. Cada filtro ligado vira uma etiqueta removível.
- **Os totais vêm da API.** A lista é paginada (50 por vez), então somar no cliente daria um total errado. Entra uma rota nova, `GET /api/movements/summary`, com os mesmos filtros da lista.
- **Títulos que são conclusões**, como nas outras telas.

## 1. API: `GET /api/movements/summary` (dindin-api)

- **Filtros:** os mesmos de `GET /api/movements` (conta, de, até, situação, revisar, classificação, categoria, `q`), sem página.
- **Resposta:**

```ts
{
  inCents: number; // o que entrou
  outCents: number; // o que saiu, positivo
  count: number; // quantos lançamentos, todos
  days: {
    date: ('2026-12-05', inCents, outCents, count);
  }
  []; // só os dias com lançamento
  axis: 'MOVEMENT_DATE';
}
```

- **O que entra nas somas:**
  - a data é a do lançamento (a compra no cartão conta no dia da compra);
  - pagamento de fatura, transferência entre as minhas contas e ignorados ficam fora de entradas e saídas, mas contam em `count`. Assim a compra no cartão não conta duas vezes (na compra e no pagamento da fatura);
  - o valor é o do lançamento inteiro. A parte das pessoas num rateio continua dentro: quem cuida dela é a tela de pessoas;
  - contas em outra moeda ficam fora das somas (conferir se existe alguma ao implementar).
- **Implementação:** um `aggregate` no Mongo com o mesmo `match` de `list` (extraído para uma função comum), agrupado por `date`. Testes de serviço com o repositório em memória, como os outros.

## 2. Tela (`/extrato`)

### 2.1 Ordem de leitura

1. Título, "novo lançamento" e a troca de mês ("‹ dezembro de 2026 ›").
2. **Bloco de cima:** o calendário de calor (2 colunas e 2 linhas no `xl`) e 4 KPIs em 2×2: entradas, saídas, saldo e a revisar.
3. **Busca, "filtros" e as etiquetas** dos filtros ligados.
4. **A lista**, agrupada por dia, com o total do dia no cabeçalho.

### 2.2 Período na URL

| Parâmetro  | Quando                                     | Efeito                                                                      |
| ---------- | ------------------------------------------ | --------------------------------------------------------------------------- |
| `mes`      | padrão: o mês atual, quando não há período | `from` e `to` são o primeiro e o último dia do mês; o calendário aparece    |
| `de`/`ate` | período livre, nos filtros                 | apaga `mes`; o calendário aparece só se o período couber num mês            |
| `tudo=1`   | "todo o histórico", nos filtros            | sem datas; sem calendário; os KPIs somam tudo                               |
| `dia`      | clique num dia do calendário               | a lista e os KPIs ficam só nesse dia; o calendário continua mostrando o mês |

- As setas trocam `mes` e limpam `dia`. A seta para a frente para no mês atual, a não ser que haja lançamento futuro (parcelas já lançadas).
- Um link antigo com `de`/`ate` continua valendo.

### 2.3 Calendário de calor: `CalendarHeatmap`

Peça nova do kit (`src/shared/ui/charts/calendar-heatmap.tsx`).

```ts
CalendarHeatmap({
  month: '2026-12',
  days: { date, cents, inCents?, count }[],
  today,
  selected?: '2026-12-05',
  onSelect: (date | null) => void,
  format,
  label,
})
```

- **Grade:** 7 colunas, de domingo a sábado, com as iniciais em cima ("d s t q q s s"). Os dias de fora do mês ficam vazios.
- **Cor:** uma rampa sequencial de um tom só (`series-1`), com 5 degraus por faixa do máximo do mês (0, até 25%, 50%, 75% e 100%). Dia sem saída fica `raised`. O degrau mais forte troca o número do dia para `canvas`, para continuar legível.
- **Marcas:**
  - entrada no dia: um ponto `good` no canto;
  - hoje: contorno `ink`;
  - dia futuro: borda tracejada;
  - dia escolhido: contorno `brand` grosso.
- **Detalhe:** uma linha `role="status"` embaixo, como no `MonthBars`: "sex., 5 de dez. · saiu R$ 1.234,56 · entrou R$ 0,00 · 7 lançamentos". Sem nada escolhido, ela mostra o dia mais caro.
- **Clique e teclado:** cada dia é um botão. Clicar escolhe o dia, e clicar de novo volta ao mês. As setas andam entre os dias (cima e baixo andam uma semana).
- **Legenda:** "menos ▢▢▢▢▢ mais", e o valor do degrau mais forte.
- **Título-conclusão** (`movements/conclusions.ts`):
  - "o dia mais caro foi 05/12: R$ 1.234,56";
  - num dia escolhido: "05/12: saiu R$ 1.234,56 em 7 lançamentos";
  - sem saídas: "nenhuma saída em dezembro".
- **Animação:** as células aparecem em onda diagonal (20 ms por diagonal, no máximo 600 ms), uma vez só. Trocar de mês troca as cores sem animar a grade de novo.

### 2.4 KPIs

| KPI       | Valor             | Texto auxiliar                                         | Significado                                    |
| --------- | ----------------- | ------------------------------------------------------ | ---------------------------------------------- |
| entradas  | `inCents`         | "em 12 lançamentos" ou o `Delta` contra o mês anterior | `good` com seta                                |
| saídas    | `outCents`        | `Delta` contra o mês anterior, com `higherIsBad`       | neutro; o `Delta` diz se é bom ou ruim         |
| saldo     | entradas − saídas | "sobrou" ou "faltou"                                   | `good` ou `bad` pelo sinal, com ícone          |
| a revisar | a fila de revisão | botão "revisar agora", que liga o filtro               | `attention` com ícone; zero vira "tudo em dia" |

- O `Delta` contra o mês anterior só aparece quando o período é um mês inteiro. Ele usa uma segunda chamada a `summary` com o mês anterior.
- **A revisar** não segue o período: é a fila inteira, como hoje.

### 2.5 Busca, filtros e etiquetas

- **Busca:** um campo com ícone de lupa, "buscar na descrição ou em quem". Espera 300 ms depois da última tecla e grava em `busca` na URL, que vai como `q` para a API.
- **"filtros":** um botão com a contagem ("filtros · 2"), que abre um painel com conta, situação, classificação, categoria e período (livre ou todo o histórico). O painel fecha no Esc e no clique fora.
- **Etiquetas:** cada filtro ligado vira uma etiqueta ("Nubank ×", "sem categoria ×", "de 01/11 a 15/11 ×"). O × desliga o filtro. Com duas ou mais, aparece "limpar tudo".
- **"tudo" e "a revisar":** o seletor de hoje continua, ao lado da busca.

### 2.6 Lista

- **Cabeçalho do dia:** a data e, à direita, "saiu R$ 123,45" e "entrou R$ 67,89", tirados de `days` do resumo. Assim batem mesmo quando o dia está partido entre duas páginas.
- **Linha:**
  - um ícone de direção à esquerda do valor: seta para dentro (entrada) ou para fora (saída);
  - neutros (transferência entre as minhas contas, pagamento de fatura) com um ícone de troca e o valor em `ink-muted`;
  - entrada com `Money meaning="good"`;
  - "futuro" vira `StatusBadge projected`; "pendente" vira `StatusBadge attention`; "manual" continua `Badge`.
- **Sem animação por linha.** A lista longa não anima; só o calendário e os KPIs.
- **Seleção em massa, edição, rateio e "carregar mais"** continuam como estão.

## 3. Movimento

| O quê          | Como                                                                                           |
| -------------- | ---------------------------------------------------------------------------------------------- |
| Primeira carga | O calendário e os KPIs entram em sequência (`FIRST_LOAD`); os números contam                   |
| Calendário     | Onda diagonal uma vez só; trocar de mês só troca as cores (150 ms)                             |
| Troca de mês   | Os KPIs vão do valor antigo ao novo                                                            |
| Filtros        | O painel abre com opacidade e 8 px de subida; as etiquetas entram e saem com `AnimatePresence` |
| Lista          | Nada                                                                                           |

Com os valores ocultos, os números não animam, o detalhe e os cabeçalhos mostram `R$ ••••`, e as cores do calendário continuam.

## 4. Arquivos

```
dindin-api/src/
  domain/movement/services/summarize-movements-service.ts   (novo)
  domain/movement/repository/i-movement-repository.ts       (summarize)
  infrastructure/database/repositories/movement-repository.ts (aggregate; match comum)
  application/controllers/movement-controller.ts            (GET /movements/summary)

dindin-web/src/
  shared/ui/charts/calendar-heatmap.tsx   (novo)
  shared/ui/icons.tsx                     (lupa, seta para dentro, para fora, troca)
  features/movements/
    movements-api.ts         (getMovementSummary, q)
    movement-filters.ts      (mes, dia, tudo, busca)
    movements-summary.tsx    (novo: calendário e KPIs)
    movements-toolbar.tsx    (novo: busca, filtros e etiquetas)
    conclusions.ts           (novo)
    movements-page.tsx       (troca de mês, bloco de cima, cabeçalhos com total)
    movement-row.tsx         (ícone de direção, etiquetas do kit)
```

## 5. Entrega, em 3 PRs

| PR  | Repositório | O que entra                                                                          |
| --- | ----------- | ------------------------------------------------------------------------------------ |
| 5A  | dindin-api  | `GET /api/movements/summary`, com testes                                             |
| 5B  | dindin-web  | Troca de mês, `CalendarHeatmap`, os 4 KPIs e o total do dia nos cabeçalhos           |
| 5C  | dindin-web  | Busca, painel de filtros e etiquetas; ícone de direção e etiquetas do kit nas linhas |

## 6. Verificação

- **API:** `npm test` com casos para cada filtro, os neutros fora das somas, os dias agrupados e a conta de outra moeda.
- **Web:** `typecheck`, `lint`, `format:check` e os testes.
- **Specs novos:**
  - `calendar-heatmap.spec.tsx`: a grade começa no dia da semana certo, os degraus, o clique escolhe e desescolhe, as setas e o modo oculto;
  - `movements/conclusions.spec.ts`: cada frase;
  - `movement-filters.spec.ts`: `mes` padrão, `de`/`ate` apaga `mes`, `dia` estreita o período, `tudo`, e links antigos.
- **Specs que mudam:** `movements-page.spec.tsx`, o maior do app. Os nomes acessíveis de hoje continuam ("Filtros do extrato", "O que mostrar", os campos), para mexer o mínimo nele. Os mocks continuam só com os helpers de `@mocks/server`, com o resumo mockado junto da lista.
- **No navegador:**
  - 375 px, 768 px, 1280x800 e 1920x1080, nos temas claro e escuro;
  - um mês cheio, um mês sem saída, um dia escolhido, a busca e três filtros ligados;
  - o calendário não estica nem fica com espaço vazio ao lado dos KPIs;
  - com os valores ocultos, nenhum valor aparece no texto nem nos `aria-label`.
- **Capturas no PR:** com os valores ocultos.
