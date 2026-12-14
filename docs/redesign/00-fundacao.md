# Etapa 0: fundação do kit

> Plano detalhado da etapa 0 do [plano global](plano-global.md). É a base que todas as telas usam depois. Nenhuma tela muda de layout nesta etapa: as telas só passam a usar as peças novas onde a troca é mecânica (cores, dinheiro, carregamento e erro).

## Decisões desta etapa

- **Ocultar valores:** lembra a última escolha, por navegador (`localStorage`).
- **Tema:** continua seguindo o sistema. Não haverá seletor manual.
- **Sem trabalho de acessibilidade:** o Dindin tem um usuário só, que não precisa disso. O foco é ser bonito. Não entram validação para daltonismo, contraste mínimo, "ver como tabela", navegação de gráfico pelo teclado nem cuidados de movimento reduzido. Os `aria-label` que já existem ficam, porque os testes usam esses nomes para achar as peças.
- **Fonte:** a Sora fica, a mesma de hoje, escolhida na tela de entrar pelo estilo geométrico e pesado da inspiração no will bank. Com `tabular-nums`, os algarismos têm a mesma largura (conferido no navegador), então os valores alinham em coluna.
- **Paleta de bom, ruim e atenção:** fica a de hoje (`#1f9d55`, `#d6453d`, `#b45309` no claro), com nomes novos.

## 1. Entregas, em 3 PRs no dindin-web

| PR  | Nome                       | O que entra                                                                                                                                                                         | Muda o visual?                                     |
| --- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| A   | Cores e movimento          | Tokens semânticos com nomes novos, `motion/presets`, ícones novos, `StatusBadge` e os tons novos de `Badge` e `Alert`                                                               | Não                                                |
| B   | Dinheiro e ocultar valores | `HideValuesProvider`, o botão de olho, o atalho, `Money`, `maskMoneyText`, os formatadores novos e a troca de todos os valores das telas para `Money`                               | O botão de olho; o resto fica igual quando visível |
| C   | Peças de tela e estados    | `Panel`, `SectionHeader`, `KpiCard`, `Delta`, `Skeleton*`, `EmptyState`, `ErrorState`, `ChartLegend` e `Reveal`; os esqueletos e o erro nas 14 telas que hoje mostram "Carregando…" | Esqueleto no lugar do texto de carregamento        |

Os PRs seguem nesta ordem, porque cada um usa o anterior. Cada PR passa pelas checagens da seção 6 antes do merge.

---

## 2. PR A: cores e movimento

### 2.1 Tokens (`src/index.css`)

Tokens novos. Os nomes antigos (`positive`, `negative`, `warning`) viram apelidos dos novos, e as telas trocam o nome aos poucos, na etapa de cada uma:

| Token                                                     | Claro                                                             | Escuro    | Uso                          |
| --------------------------------------------------------- | ----------------------------------------------------------------- | --------- | ---------------------------- |
| `--color-good`                                            | `#1f9d55`                                                         | `#4ccf83` | bom para mim                 |
| `--color-bad`                                             | `#d6453d`                                                         | `#ff6b61` | ruim para mim, erro          |
| `--color-attention`                                       | `#b45309`                                                         | `#f59e0b` | pede ação logo               |
| `--color-projected`                                       | `color-mix(in oklab, var(--color-ink-muted) 55%, transparent)`    | idem      | o que ainda vai acontecer    |
| `--color-positive`, `--color-negative`, `--color-warning` | `var(--color-good)`, `var(--color-bad)`, `var(--color-attention)` | idem      | apelidos, até sair das telas |

Os valores são os de hoje: só os nomes mudam, para a tela falar de significado (bom, ruim, atenção) e não de direção.

### 2.2 Movimento (`src/shared/ui/motion/presets.ts`)

Um lugar só para as curvas e durações do plano global (seção 2.5):

```ts
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export const DURATION = {
  enter: 0.45,
  count: 0.9,
  countSmall: 0.6,
  draw: 1,
  bars: 0.6,
  slide: 0.25,
  hover: 0.15,
  tooltip: 0.12,
} as const;
export const STAGGER = { cards: 0.06, bars: 0.04 } as const;
export const ENTER: Variants; // hoje CARD_ENTER, em dashboard/home/home-motion.ts
export const FIRST_LOAD: Variants; // hoje em month-summary.tsx
export const REVEAL; // props de whileInView: once, margin -10%
```

- `Ring`, `Donut`, `SegmentedBar`, `Sparkline`, `TrendBars`, `PaceChart`, `AnimatedNumber` e `month-summary` trocam a curva e as durações escritas à mão pelos presets. Nenhum valor muda.
- `home-motion.ts` fica só com `percentChange`, que vai para `src/shared/lib/delta.ts` no PR C.

### 2.3 Ícones (`src/shared/ui/icons.tsx`)

São SVGs próprios, no mesmo estilo dos de hoje (traço de 2 px, 24x24):

- `EyeIcon` e `EyeOffIcon`, para ocultar valores;
- `TrendUpIcon` e `TrendDownIcon`, as setas ↗ e ↘ do `Delta`;
- `CheckIcon` (bom), `WarningIcon` (ruim), `AttentionIcon` (atenção) e `ClockIcon` (previsto);
- `RetryIcon` (erro) e `EmptyIcon` (vazio).

### 2.4 `StatusBadge` (`src/shared/ui/status-badge.tsx`)

```ts
type Status = 'good' | 'bad' | 'attention' | 'projected' | 'neutral';
StatusBadge({ status, children }); // ícone + texto, em pílula
```

- `Badge` continua para etiquetas sem julgamento ("sandbox", "manual"). Os tons `positive` e `negative` dele passam a usar os tokens novos.
- `insights-strip.tsx` troca o mapa próprio de tons pelo `StatusBadge`.
- `Alert` usa `bad` e `attention` e ganha o ícone do tom.

---

## 3. PR B: dinheiro e ocultar valores

### 3.1 Estado (`src/shared/ui/hide-values.tsx`)

```ts
HideValuesProvider({ children })          // em app/providers.tsx
useHideValues(): { hidden: boolean; toggle(): void }
```

- Guardado em `localStorage['dindin:ocultar-valores']` (`'1'` ou ausente). A tela abre do jeito que ficou da última vez.
- **Atalho `Shift+H`:** ignorado quando o foco está num campo (`input`, `textarea`, `select` ou `contenteditable`).
- **Botão de olho:**
  - no menu lateral, ao lado do nome e do "sair";
  - no celular, no menu de cima;
  - o ícone troca entre olho aberto e fechado, com a dica "ocultar valores" ou "mostrar valores".

### 3.2 `Money` (`src/shared/ui/money.tsx`)

```ts
Money({
  cents,
  currency = 'BRL',
  size = 'list', // 'hero' | 'kpi' | 'card' | 'list' | 'aux'
  signed = false, // + R$ 10,00 / − R$ 10,00 (formatSignedCents)
  meaning, // 'good' | 'bad' | undefined: cor + ícone
  compact = false, // R$ 1,2 mil, só em resumo; o valor cheio aparece ao passar o mouse
  animate = size === 'hero' || size === 'kpi',
  className,
});
```

- Por baixo usa o `AnimatedNumber`: conta do valor anterior para o novo, e nada anima de novo se o valor não mudou.
- **Com valores ocultos:**
  - mostra `R$ ••••`, sem animação;
  - percentuais e contagens continuam visíveis.
- **Tamanhos:** as classes do plano global (seção 2.3) e `tabular-nums` sempre. O `heroNumberClass` vem de `dashboard/home/hero-number.ts` para cá.
- **Número herói:** o "R$" e os centavos menores em `size="hero"` ficam para a etapa do início, quando o primeiro número herói for redesenhado. Neste PR, `Money` sempre gera um texto só. Assim os testes que procuram "R$ 1.234,56" continuam passando.

### 3.3 Textos com valor dentro

- `maskMoneyText(text, hidden)` em `src/shared/lib/format.ts` troca cada `R$ 1.234,56` (com ou sem sinal) de um texto por `R$ ••••`.
- **Onde se aplica:** nas frases do início que vêm da API (`insights`), nas mensagens de sugestão de renda e em qualquer texto montado com valor.
- **Mensagem de cobrança:** a tela mostra a mensagem mascarada, mas o botão "copiar" copia a mensagem real. Ocultar é para quem olha a tela, não para o texto enviado.

### 3.4 Formatadores novos (`src/shared/lib/format.ts`)

| Função                             | Exemplo                                                                                       |
| ---------------------------------- | --------------------------------------------------------------------------------------------- |
| `formatCompactCents(cents)`        | `123456` → `R$ 1,2 mil`; `345678900` → `R$ 3,5 mi`; abaixo de R$ 1.000, igual a `formatCents` |
| `formatPercent(value, { signed })` | `12` → `12%`; com sinal → `+12%`                                                              |
| `formatRelativeDay(civil, today)`  | `hoje`, `amanhã`, `ontem`, `em 3 dias`, `há 3 dias`                                           |

### 3.5 A troca nas telas

- São 115 pontos em 27 arquivos onde as telas escrevem `{formatCents(…)}` ou `{formatSignedCents(…)}`. Todos viram `<Money cents={…} />`, com `signed` quando era `formatSignedCents`.
- Uma cor de bom ou ruim aplicada ao lado do valor vira `meaning`.
- **Onde o valor é só texto,** como em `title` ou template de mensagem: entra o `maskMoneyText` ou o `useHideValues`.
- **Gráficos:** os 5 lugares que passam `format={formatCents}` para um gráfico (`PaceChart`, `TrendBars`, `Donut` e as fatias) passam o formatador de `useMoneyFormat()`, um hook que já respeita o modo oculto. Assim, eixos e detalhes também escondem.
- **Testes:** um spec por peça nova. Os specs das telas não mudam, porque o texto visível com valores à mostra é o mesmo. Um teste de tela, no início, liga o modo oculto e confere que nenhum `R$ 1` aparece.

---

## 4. PR C: peças de tela e estados

### 4.1 `Panel` (`src/shared/ui/panel.tsx`)

- É o `Card` de `dashboard/home/card.tsx`, movido e ampliado. Os 8 cards do início trocam a importação.

```ts
Panel({ title, conclusion?, label?, axis?, action?, tone = 'surface' | 'brand' | 'raised', interactive = false, as = 'section', className, children })
```

- **`conclusion`:** o título que é conclusão ("sobram R$ 1.234,56"). Quando existe, ele vira o `h3`, e `title` vira o rótulo pequeno em cima. O nome da região continua sendo `label ?? title`, porque os testes acham o card por ele.
- **`interactive`:** sobe 2 px no hover (`DURATION.hover`). Só é usado quando o painel inteiro é um link.
- Entra com `ENTER` (presets) quando está dentro de um pai com `FIRST_LOAD`.

### 4.2 `SectionHeader` (`src/shared/ui/section-header.tsx`)

```ts
SectionHeader({ title, axis?, action?, level = 2 })
```

Usado no título de cada seção das telas (h2), no lugar do `<h2 className="font-bold">` repetido.

### 4.3 `Delta` (`src/shared/ui/delta.tsx`) e `src/shared/lib/delta.ts`

```ts
percentChange(now, before): number | null        // movido de home-motion.ts
Delta({ now, before, meaning: 'higherIsGood' | 'higherIsBad', against: string /* "nov" */, mode = 'percent' | 'money' })
```

- A seta, o sinal e o texto vêm do dado. A cor vem do significado:
  - **`higherIsBad`** com valor subindo: ícone ↗, cor `bad`, "12% a mais que nov";
  - **igual:** neutro, "igual a nov";
  - **sem base** (`before ≤ 0`): não mostra nada.
- `mode='money'` mostra a diferença em R$ via `Money`, que respeita o modo oculto.

### 4.4 `KpiCard` (`src/shared/ui/kpi-card.tsx`)

```ts
KpiCard({ label, cents, delta?, trend?: number[], hint?, axis?, size = 'kpi' | 'hero', tone = 'surface' | 'brand', meaning? })
```

- É composto por `Panel`, `Money`, `Delta` opcional e `Sparkline` opcional.
- Neste PR não é aplicado nas telas. Ele entra na etapa de cada tela, no lugar do `Kpi` de empréstimos, do `dl` de investimentos e do número de pessoas.

### 4.5 Estados (`src/shared/ui/states.tsx`)

```ts
Skeleton({ className })                       // bloco base: bg-raised, pulso de opacidade de 1,2 s
SkeletonText({ lines = 3 }), SkeletonKpi(), SkeletonChart({ height }), SkeletonList({ rows = 5 })
Loading({ label, children })                  // children = os esqueletos; label ("carregando o extrato") fica como nome da região
EmptyState({ title, description?, action? })  // EmptyIcon + frase + ação
ErrorState({ title, onRetry? })               // role="alert", RetryIcon, botão "tentar de novo" (refetch)
```

- **Carregamento:** os 13 lugares que hoje mostram `Carregando…` (todos menos o `session-gate`, que é a tela inteira) trocam o texto por `Loading` com o esqueleto do formato da tela. O texto antigo fica como `label`. Nenhum spec procura "Carregando", então nada quebra.
- **Erro:** os `Alert` de "Não foi possível carregar …" viram `ErrorState` com o mesmo texto e o `refetch` da query. Os specs procuram esse texto e continuam passando.
- **Vazio:** os textos "nenhum … ainda" viram `EmptyState` com o mesmo texto.

### 4.6 Gráficos: `ChartLegend` (`src/shared/ui/charts/chart-legend.tsx`)

```ts
ChartLegend({ items: { key, label, swatch: 'solid' | 'dashed' | 'hatched', className }[] })
```

- A legenda padrão dos gráficos com mais de uma série: cheio para o realizado, tracejado para o previsto.
- O tooltip único (`ChartTooltip`) fica para a etapa do início. Ali está o único gráfico com tooltip próprio para extrair, o detalhe do `PaceChart` e do `TrendBars`.

### 4.7 `Reveal` (`src/shared/ui/motion/reveal.tsx`)

```ts
Reveal({ children, delay = 0 }); // whileInView uma vez, margem -10%, sobe 12 px
```

O início usa o `Reveal` no "abaixo da dobra" (tendência e detalhes do mês) já neste PR. É a única troca de layout da etapa, e é pequena.

---

## 5. Organização de arquivos depois da etapa

```
src/shared/
  lib/      format.ts (+ compact, percent, relativeDay, maskMoneyText), delta.ts
  ui/       panel.tsx, section-header.tsx, money.tsx, hide-values.tsx, kpi-card.tsx, delta.tsx,
            status-badge.tsx, states.tsx, icons.tsx (+ ícones novos), badge.tsx, alert.tsx
  ui/motion/  presets.ts, reveal.tsx
  ui/charts/  (existentes) + chart-legend.tsx
src/features/dashboard/home/
  card.tsx, home-motion.ts, hero-number.ts   → removidos (movidos para shared)
```

---

## 6. Verificação de cada PR

- **Checagens automáticas:** `npm run typecheck`, `npm run lint`, `npm run format:check` e `npm test`.
- **Specs novos** (Vitest + Testing Library; mocks só com os helpers de `@mocks/server`):

| Peça                                   | O que o teste confere                                                           |
| -------------------------------------- | ------------------------------------------------------------------------------- |
| `Money`                                | visível, oculto, com sinal, compacto, `meaning` com ícone                       |
| `HideValuesProvider`                   | lembra a escolha no `localStorage`; `Shift+H` alterna, menos com foco num campo |
| `maskMoneyText`                        | mascara valores com e sem sinal e deixa percentuais e datas                     |
| Formatadores novos                     | os exemplos da tabela 3.4                                                       |
| `Delta`                                | as quatro combinações de significado e direção, igual e sem base                |
| `StatusBadge`                          | ícone e texto em cada status                                                    |
| `Loading`, `ErrorState` e `EmptyState` | `role` e "tentar de novo" chamando o `refetch`                                  |

- **No navegador** (`localhost:5174`):
  - em 375 px e em 1920x1080;
  - tema claro e escuro, com `resize_window` e `colorScheme`;
  - com valores ocultos em todas as telas, para conferir que nenhum R$ aparece, inclusive nos eixos, nas frases do início e na mensagem de cobrança.
- **Capturas no PR:** sempre com os valores ocultos ou com dados de exemplo, porque o repositório é público.
- **Critério principal:** ficar bonito. Cada PR leva capturas de antes e depois para comparar.
