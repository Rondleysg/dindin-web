# Etapa 8: categorias, conexões, configurações, entrar e página não encontrada

> Plano detalhado da etapa 8 do [plano global](plano-global.md), a última. Usa o kit da [etapa 0](00-fundacao.md) e as peças das etapas [1](01-inicio.md) a [7](07-recorrentes.md). Os valores e nomes aqui são exemplos, nunca dados reais.

## Decisões desta etapa

- **Categorias: uma barra em cada linha.** Cada categoria de gasto mostra a parte dela no gasto do mês, com a porcentagem e o valor no fim ("comida · 30% · R$ 1.234,56"). A lista vai da maior para a menor; as sem gasto no mês ficam no fim, e as arquivadas recolhidas.
- **Conexões: uma faixa de status geral no topo.** Ela diz "todos os bancos leram hoje" ou "1 banco precisa de atenção", com uma linha por banco e há quanto tempo leu. O passo a passo de conectar desce para o fim, recolhido.
- **Configurações, entrar e página não encontrada:** só acabamento, com o kit.
- **A API não muda.** O peso de cada categoria vem do bloco `categories` de `GET /api/dashboard`, que já existe.
- **Entrega em 2 PRs:** o 8A com categorias e conexões, e o 8B com o resto.

## 1. Categorias (`/categorias`)

### 1.1 Ordem de leitura

1. Título e a frase de apoio.
2. **"gastos"**: um `Panel` com a conclusão e a lista das categorias de gasto, com a barra.
3. **"receitas"**: um `Panel` com a lista das categorias de receita, sem barra (o peso das receitas não é decisão de organização).
4. **"nova categoria"**: o formulário de hoje.
5. **"regras"**: a lista de hoje, com o vazio desenhado.

### 1.2 A barra

- **Dado:** `categories.items` do resumo do mês (`useDashboard` do mês atual), ligado pela `categoryId`. O total é `categories.totalCents`. O "sem categoria" (`categoryId: null`) entra como uma linha própria, no fim das que têm gasto, sem botão de arquivar.
- **Linha:** a bolinha da cor, o nome, a barra fina (`Meter size="sm"`, `tone="neutral"`, com a cor da categoria quando houver), a porcentagem e o valor. A porcentagem fica visível com os valores ocultos; o valor vira `R$ ••••`.
- **Ordem:** as que têm gasto, da maior para a menor; depois as sem gasto, por nome. As arquivadas ficam recolhidas no fim ("ver as 3 arquivadas"), como as encerradas de recorrentes.
- **Conclusão do painel:** "comida é 30% do seu gasto", com a maior; "nenhum gasto este mês" quando não há; e, com mais da metade sem categoria, "metade do gasto está sem categoria".
- **Subtítulo:** "a parte de cada uma no gasto deste mês".
- Se o resumo falhar, a lista aparece sem as barras, e o painel diz "não deu para ver o peso de cada uma agora".

### 1.3 Regras

- Cada regra vira uma linha com o trecho em destaque, a direção com ícone (entrada ou saída, como no extrato) e o efeito em `Badge`.
- "apagar" pede confirmação, como "excluir" em recorrentes.

## 2. Conexões (`/conexoes`)

### 2.1 Faixa de status geral

- **Um `Panel` no topo**, com a conclusão:
  - "todos os bancos leram hoje";
  - "todos em dia, o último leu ontem" (quando a leitura mais antiga é de ontem);
  - "1 banco precisa de atenção" (com alerta, erro de leitura, login vencido ou consentimento vencido);
  - "nenhum banco conectado".
- **Uma linha por banco:** o logo, o nome, um `StatusBadge` e o tempo desde a última leitura ("leu há 2 h", "leu ontem", "leu há 5 dias"), com `formatRelativeDay` ou um formatador novo de horas.
  - `good` "em dia" quando leu nas últimas 24 h e não tem alerta;
  - `attention` "lendo" enquanto `isSyncing`, e "consentimento vence em 5 dias" quando falta pouco;
  - `bad` "precisa de atenção" com alerta, erro ou consentimento vencido.
- Clicar na linha rola até o card do banco.

### 2.2 Cards dos bancos

- O selo de estado e o de consentimento passam a ser `StatusBadge`.
- "última sincronização: 15/12, 10:30" vira "leu há 2 h", com a data completa no `title`.
- O resultado da leitura ("3 novos, 1 atualizado") vira um `StatusBadge good`.

### 2.3 Conectar

- O formulário amarelo desce para o fim da tela e fica recolhido atrás de "conectar outro banco". Sem nenhum banco, ele aparece aberto, no topo.

## 3. Configurações (`/configuracoes`)

- Cada seção (exportar, acessos, assistentes, excluir) vira um `Panel` com título e subtítulo.
- **Acessos:** a lista ganha esqueleto e vazio desenhado, e a data relativa ("há 2 dias").
- **Assistentes:** o selo da chave vira `StatusBadge` ("ativa" `good`, "revogada" neutro).
- **Excluir tudo:** o painel ganha a borda `bad` e o ícone de alerta no título. A confirmação continua igual.

## 4. Entrar e página não encontrada

- **Entrar:** o nome do Dindin grande, com a entrada da primeira carga (`FIRST_LOAD`), e o formulário num `Panel`. Os erros usam o `Alert` de hoje.
- **Página não encontrada:** o nome do Dindin, o título "essa página não existe" no tamanho das outras telas, uma frase curta e o botão "voltar ao início" (`Button`), no lugar do link solto de hoje.

## 5. Movimento

| O quê               | Como                                                           |
| ------------------- | -------------------------------------------------------------- |
| Barras de categoria | Crescem da esquerda ao aparecer, uma vez só (o `Meter` já faz) |
| Faixa de conexões   | Entra com `FIRST_LOAD`; as linhas, uma depois da outra         |
| "lendo"             | O ícone gira enquanto `isSyncing`                              |
| Conectar recolhido  | Abre com a altura animada                                      |
| Entrar              | O nome e o formulário entram em sequência                      |

## 6. Arquivos

```
src/features/classification/
  categories-page.tsx        (painéis, barras e arquivadas recolhidas)
  category-weights.ts        (novo: o peso de cada categoria no mês)
  conclusions.ts             (novo)
src/features/connections/
  connections-page.tsx       (faixa no topo, conectar no fim)
  connections-overview.tsx   (novo: a faixa de status geral)
  connection-health.ts       (novo: o estado de cada banco e a frase)
  connection-card.tsx        (selos do kit e "leu há 2 h")
src/features/settings/       (painéis e selos)
src/features/auth/login-page.tsx
src/app/not-found-page.tsx
src/shared/lib/format.ts     (formatSince: "há 2 h", "ontem", se faltar)
```

## 7. Entrega, em 2 PRs

| PR  | Repositório | O quê                                                                                         |
| --- | ----------- | --------------------------------------------------------------------------------------------- |
| 8A  | dindin-web  | Categorias (barras, ordem, arquivadas e regras) e conexões (faixa, selos, conectar recolhido) |
| 8B  | dindin-web  | Configurações, entrar e página não encontrada                                                 |

## 8. Verificação

- **Web:** `typecheck`, `lint`, `format:check` e os testes.
- **Specs novos:**
  - `category-weights.spec.ts`: a ordem, o "sem categoria", as arquivadas e a porcentagem;
  - `connection-health.spec.ts`: cada estado e cada frase, com o tempo desde a leitura;
  - as conclusões de cada tela.
- **Specs que mudam:** os de categorias, conexões, configurações e entrar, mantendo os nomes acessíveis. Os mocks continuam só com os helpers de `@mocks/server`; categorias passa a mockar `/dashboard`.
- **No navegador:**
  - 375 px, 768 px e 1440 px, nos temas claro e escuro;
  - categorias com e sem gasto no mês, e com a parte sem categoria;
  - conexões todas em dia (o caso dos dados locais) e, nos testes, uma com alerta;
  - a página não encontrada num endereço qualquer;
  - com os valores ocultos, nenhum valor aparece no texto, nos `aria-label` nem no ponteiro.
- **Capturas no PR:** com os valores ocultos.
