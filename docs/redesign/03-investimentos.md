# Etapa 3: investimentos

> Plano detalhado da etapa 3 do [plano global](plano-global.md). Usa o kit da [etapa 0](00-fundacao.md) e as peças que nasceram no [início](01-inicio.md) e em [empréstimos](02-emprestimos.md). Os valores e nomes aqui são exemplos, nunca dados reais.

## Decisões desta etapa

- **O destaque é "investido agora".** O card amarelo mostra o total aplicado, caixinhas incluídas, com a evolução embaixo. O rendimento vira um KPI ao lado. Assim o destaque funciona mesmo quando o banco não informa o valor aplicado.
- **"Rendeu desde" é corrigido na API antes da tela.** Hoje a conta trata o dinheiro que sai de uma caixinha como perda, porque o banco não manda as entradas e saídas das caixinhas. A conta passa a usar só os investimentos com entradas e saídas conhecidas (seção 1).
- **A evolução é o saldo com marcas.** Uma linha do saldo total por dia, com uma bolinha nos dias de aplicação e de resgate, para explicar os saltos. Isso troca a ideia do plano global de dividir o saldo em "aplicado" e "rendimento": as caixinhas não têm histórico de entradas e saídas, então essa divisão não teria como ser montada.
- **A divisão fica num card só, com abas.** O card "onde está" tem uma rosca e a legenda, com abas "por tipo" e "por banco". Isso evita dois cards meio vazios lado a lado.
- **Títulos que são conclusões**, como nas outras telas: o nome do card vira o rótulo pequeno de cima, e o nome da região continua o mesmo para os testes.

## 1. API: "rendeu desde" sem as caixinhas (PR 3A, dindin-api)

**O problema.** `yieldSince` é a diferença do saldo total entre a primeira e a última foto, menos as aplicações e os resgates do período. As caixinhas entram no saldo, mas o banco não manda as entradas e saídas delas. Se R$ 1.000,00 saem de uma caixinha para a conta, a conta mostra "rendeu − R$ 1.000,00".

**A correção**, em `build-investment-overview.ts`:

- `yieldSince` passa a somar só os investimentos (os que têm `transactions`), sem as caixinhas.
  - Para cada investimento: saldo na última foto − saldo na primeira foto − aplicações + resgates do período.
  - O resgatado conta com saldo zero na última foto, como hoje.
- Hoje, só as transações **depois** da primeira foto entram (`t.date > first.date`). O que caiu no mesmo dia da primeira foto pode já estar, ou não, no saldo daquela foto. A regra continua igual, e o caso ganha um teste para deixar a escolha registrada.
- `yieldSince` ganha o campo `scope: 'INVESTMENTS'` e o número de investimentos somados, para a tela poder dizer "sem contar as caixinhas".
- Sem nenhum investimento com duas fotos no período, `yieldSince` volta `null`, e a tela diz que ainda não dá para calcular.
- `evolution` continua com tudo (investimentos e caixinhas): é o saldo, não o rendimento.

**Testes** (`build-investment-overview.spec.ts`):

- dinheiro saindo de uma caixinha não muda o "rendeu";
- um resgate no período não vira perda;
- só caixinhas resulta em `null`;
- uma transação no mesmo dia da primeira foto fica de fora da conta.

## 2. Tela (`/investimentos`)

### 2.1 Ordem de leitura

1. Título e a frase de apoio, como hoje.
2. **Bloco de cima:** "investido agora" (herói) e 4 KPIs: rendimento, rendeu desde, este mês e lucro dos resgatados.
3. **Evolução**, na largura toda.
4. **Onde está** (rosca com abas) e **este mês** (aplicações e resgates), lado a lado a partir do `lg`.
5. **Aplicados agora**, **caixinhas** e **resgatados**.

Do item 3 para baixo, os blocos aparecem ao rolar (`Reveal`).

### 2.2 Grade do bloco de cima

A mesma de empréstimos:

| Largura        | Como fica                                                         |
| -------------- | ----------------------------------------------------------------- |
| celular (<640) | o herói em cima; os 4 KPIs um embaixo do outro                    |
| `sm` (640+)    | o herói na linha inteira; os 4 KPIs em 2×2 embaixo                |
| `xl` (1280+)   | o herói ocupa 2 de 4 colunas e 2 linhas; os 4 KPIs em 2×2 ao lado |

### 2.3 Investido agora (herói)

- `Panel` tom `brand`, rótulo "investido agora", raio de 32 px.
- **Título-conclusão** (`investments/conclusions.ts`):
  - com investimentos e caixinhas: "R$ 1.234,56 em 3 investimentos e 2 caixinhas";
  - só caixinhas: "tudo em 2 caixinhas";
  - nada aplicado: "nada aplicado agora".
- **Número herói:** `totalCents`, com `Money size="hero"`.
- **Evolução curta:** a `Sparkline` do saldo (`evolution`) na largura do card, como no herói do início, com o `Delta` do período embaixo ("R$ 123,45 a mais que em 09/12"). Com menos de duas fotos, a linha some e fica só o número.

### 2.4 KPIs

Os 4 usam o `KpiCard` do kit:

| KPI                  | Valor                             | Texto auxiliar                             | Significado                               |
| -------------------- | --------------------------------- | ------------------------------------------ | ----------------------------------------- |
| rendimento           | `profitCents`, com sinal          | "sobre R$ 1.234,56 aplicados"              | `good` ou `bad` com ícone                 |
| rendeu desde 09/12   | `yieldSince.cents` (já corrigido) | "sem contar as caixinhas"                  | `good` ou `bad` com ícone                 |
| este mês             | aplicado − resgatado, com sinal   | "R$ 100,00 aplicados, R$ 50,00 resgatados" | neutro: mover dinheiro não é bom nem ruim |
| lucro dos resgatados | `realized.profitCents`, com sinal | "R$ 10,64 de imposto e IOF"                | `good` ou `bad` com ícone                 |

- **Sem dado, sem "—":**
  - Quando o banco não informa o aplicado (`profitKnown: 'NONE'`), o rendimento mostra `StatusBadge neutral` "o banco não informa".
  - Quando `yieldSince` é `null`, o KPI mostra "ainda não dá para calcular", com o motivo embaixo: "precisa de dois dias de fotos" ou, quando há fotos mas só caixinhas, "só conta investimentos: as caixinhas não informam o que entra e sai".
  - Quando `profitKnown` é `SOME`, o texto auxiliar diz "em parte dos investimentos".

### 2.5 Evolução: `ProjectionChart`

Peça nova do kit, prevista no plano global. Nasce aqui e serve depois para o saldo de uma pessoa (em degraus).

```ts
ProjectionChart({
  points: { date: string; cents: number }[],
  projected?: { date: string; cents: number }[], // tracejado; não usado aqui
  marks?: { date: string; kind: 'in' | 'out'; label: string; cents: number }[],
  today: string,
  format,
  label,
  step?: boolean, // degraus, para o saldo de uma pessoa
})
```

- **Arquivo:** `src/shared/ui/charts/projection-chart.tsx`.
- **Desenho:**
  - a linha do saldo em `series-1`, com uma área suave embaixo;
  - 3 linhas de grade discretas, com o valor abreviado no eixo (`R$ 1,2 mil`);
  - as datas da ponta e do meio embaixo.
- **Marcas:**
  - uma bolinha sobre a linha em cada dia com aplicação (`in`) ou resgate (`out`);
  - a de aplicação tem ícone "+" e a de resgate "−", as duas em `ink`: mover dinheiro não é bom nem ruim.
  - Os dias vêm das `transactions` dos investimentos (aplicados e resgatados).
- **Ponteiro:**
  - uma linha vertical segue o mouse, com o `ChartTooltip`: a data, o saldo e, se houver, "aplicou R$ 100,00 em CDB X";
  - as setas andam entre os dias.
- **Título-conclusão:** "R$ 123,45 a mais que em 09/12" ou "R$ 123,45 a menos que em 09/12". Com resgates no período, o eixo diz "o saldo de cada dia; as bolinhas são aplicações e resgates".
- **Pouco dado:** com menos de 2 fotos, o card mostra o `EmptyState` com a frase de hoje ("a evolução aparece a partir do segundo dia…"), sem a caixa vazia do gráfico.
- **Animação:** a linha se desenha da esquerda para a direita (`pathLength`), a área aparece depois e as marcas surgem em sequência, uma vez só.

### 2.6 Onde está

- Um `Panel` "onde está", com abas "por tipo" e "por banco" (`role="tablist"`, como em recorrentes).
- **Rosca** (`Donut`, já existente): até 4 fatias, da quarta em diante vira "outros" (`foldParts`, que já existe). No centro, a fatia maior e o percentual.
- **Legenda** ao lado: cor, nome, valor e percentual.
- **Título-conclusão:** "62% está em caixinha" ou "62% está no Banco X". Com uma fatia só: "tudo em caixinha".
- Trocar de aba anima as fatias de uma divisão para a outra.

### 2.7 Aplicações e resgates do mês

O card se chama "aplicações e resgates do mês" para não repetir o nome do KPI "este mês".

- O `Panel` "este mês" fica com:
  - a linha de três números de hoje (aplicado, resgatado, imposto e IOF);
  - a lista de aplicações e resgates.
- Cada item ganha um ícone "+" (aplicação) ou "−" (resgate), a data relativa da última semana ("há 3 dias") e o valor.
- **Título-conclusão:** "aplicou R$ 100,00 e resgatou R$ 50,00", "aplicou R$ 100,00" ou "nenhuma aplicação ou resgate".

### 2.8 Listas

- **Aplicados agora:** cards em grade (`lg:grid-cols-2`), no lugar das linhas, com:
  - nome, tipo, taxa e banco;
  - o saldo e o rendimento com `Delta` em % sobre o aplicado ("+ R$ 12,34 · 1,2%");
  - "vence em 2 dias" com `StatusBadge attention` quando faltam 30 dias ou menos, e a data curta nos outros.
- **Caixinhas:** cards pequenos com nome, taxa e saldo. A frase de apoio continua.
- **Resgatados:** cards mais discretos, com:
  - "aplicou R$ X, voltou R$ Y", os dias e o imposto;
  - o lucro com sinal e ícone;
  - um `Meter` fino do lucro sobre o aplicado, quando os dois são conhecidos.

## 3. Movimento

| O quê           | Como                                                                      |
| --------------- | ------------------------------------------------------------------------- |
| Primeira carga  | O herói e os KPIs entram em sequência (`FIRST_LOAD`); os números contam   |
| Evolução        | A linha se desenha, a área aparece depois e as marcas surgem em sequência |
| Rosca           | As fatias crescem ao aparecer; trocar de aba anima de uma divisão à outra |
| Abaixo da dobra | `Reveal`: evolução, onde está, este mês e as listas                       |

Com os valores ocultos, os números não animam, os detalhes e o eixo mostram `R$ ••••`, e as formas (linha, rosca, marcas) continuam, porque não revelam valores.

## 4. Arquivos

```
dindin-api
  src/domain/investment/services/build-investment-overview.ts   (yieldSince sem caixinhas)
  src/domain/investment/services/build-investment-overview.spec.ts
dindin-web
  src/shared/ui/charts/projection-chart.tsx    (novo)
  src/features/investments/
    conclusions.ts                (novo: as frases da tela)
    investments-api.ts            (yieldSince.scope e count)
    investment-cards.tsx          (novo: herói, KPIs, onde está, este mês)
    investments-page.tsx          (a grade nova e as listas em cards)
```

## 5. Entrega, em 3 PRs

| PR  | Repositório | O que entra                                                                           |
| --- | ----------- | ------------------------------------------------------------------------------------- |
| 3A  | dindin-api  | `yieldSince` só com os investimentos, com `scope` e o número somado, e os testes      |
| 3B  | dindin-web  | O bloco de cima (herói e KPIs), "onde está" com abas, "este mês" e as listas em cards |
| 3C  | dindin-web  | `ProjectionChart` com marcas, no card de evolução                                     |

O 3B depende do 3A, por causa do campo novo. O 3C pode vir antes ou depois do 3B. No 3B, o card de evolução sai: a linha do saldo fica no herói até o 3C trazer o `ProjectionChart`.

## 6. Verificação

- **Checagens:** `typecheck`, `lint`, `format:check` e os testes nos dois repositórios.
- **Specs novos:**
  - `investments/conclusions.spec.ts`: cada frase, com e sem caixinhas, nada aplicado, uma fatia só, mês sem movimento;
  - `projection-chart.spec.tsx`: o nome do gráfico, o ponteiro com a marca do dia, as setas e o modo oculto.
- **Specs que mudam:** os de `investments-page.spec.tsx` que procuram os números antigos (`Stat`) passam a procurar pelos KPIs e pelo herói.
- **No navegador:**
  - 375 px, 768 px, 1280x800 e 1920x1080, nos temas claro e escuro;
  - só caixinhas (o caso de hoje), investimentos ativos, nada aplicado e só resgatados;
  - nenhum card esticado e vazio;
  - com os valores ocultos, nenhum valor aparece.
- **Capturas no PR:** com os valores ocultos.
