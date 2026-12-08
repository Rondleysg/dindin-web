# Desenvolvimento do dindin-web

Para quem quer mexer no código. Para instalar e usar o Dindin, veja o [README](../README.md).

## Stack

React 19 · Vite · TypeScript strict · TanStack Query · React Router · Tailwind v4 · Zod · Vitest + Testing Library + msw

## Como rodar

```bash
cp .env.example .env    # VITE_API_URL; ausente = http://localhost:3334/api
npm install
npm run dev             # http://localhost:5174
```

A porta 5174 foge da 5173 padrão do Vite, para conviver com outros projetos locais.

| Comando                           | O que faz                        |
| --------------------------------- | -------------------------------- |
| `npm run dev`                     | Vite com hot reload              |
| `npm run build`                   | Typecheck + build para `dist/`   |
| `npm run typecheck`               | `tsc -b`                         |
| `npm run lint` / `npm run format` | ESLint (type-checked) e Prettier |
| `npm test`                        | Vitest (happy-dom)               |

## Estrutura

```
src/
  app/          providers, rotas, layout, QueryClient
  features/     uma pasta por funcionalidade: <x>-api.ts, use-<x>.ts, telas
  shared/       config (env), lib (api-client), ui
  __mocks__/    servidor msw e os helpers de mock dos testes
  test/         setup do Vitest e renderWithProviders
```

Aliases: `@app/*`, `@features/*`, `@shared/*`, `@mocks/*` e `@test/*`. Ao mudar um alias, atualize `tsconfig.app.json` e `vite.config.ts`.

## Testes

- Mock de requisição só pelos helpers de `@mocks/server`: `mockGetRequest`, `mockPostRequest`, `mockPutRequest`, `mockPatchRequest`, `mockDeleteRequest` e `mockNetworkError`. Nada de `server.use` nem de importar `msw` num teste. Se faltar algo, estenda `src/__mocks__/server.ts`.
- Para outra resposta depois de uma ação, chame o helper de novo antes dela: o último registro vence.
- Requisição sem mock falha o teste (`onUnhandledRequest: 'error'`).
- Para conferir parâmetros ou corpo enviados, use `vi.spyOn`, com `vi.restoreAllMocks()` no `afterEach`.

## Convenções

- Texto de tela sem jargão: quem usa o Dindin não precisa saber o que é API, item, UUID ou JSON. Detalhe técnico fica no log e na documentação.
- `import.meta.env` só em `shared/config/env.ts`, validado por Zod.
- A tela não recalcula dinheiro: todo número vem da API, em centavos inteiros.
- Named exports apenas. Exceção: config de ferramenta.
- Cores só pelos tokens de `index.css` (`brand`, `surface`, `ink`, `line`, `positive`, `negative`), que já trazem o tema escuro.
- Visual: amarelo vivo, cantos bem arredondados, botões em pílula, títulos em minúsculas e fonte Sora. Os blocos prontos ficam em `shared/ui` (`Button`, `TextField`, `SelectField`, `Badge`, `Alert`, `Wordmark`).
- Data civil (`YYYY-MM-DD`) é formatada como meio-dia UTC (`shared/lib/format.ts`): o fuso de quem abre a tela não muda o dia.

## Status

A numeração das etapas é única para este repositório e a [dindin-api](https://github.com/Rondleysg/dindin-api); a tabela completa está no [guia de desenvolvimento da API](https://github.com/Rondleysg/dindin-api/blob/main/docs/DESENVOLVIMENTO.md).

| Etapa                          | Entrega                                                                                                 |
| ------------------------------ | ------------------------------------------------------------------------------------------------------- |
| 0 — Fundação                   | ✅ Toolchain, env com Zod, cliente de API com `ApiError`, layout, msw com os helpers, CI                |
| 1 — Login                      | ✅ Tela de login, sessão em memória com refresh por cookie, rotas protegidas, sair                      |
| 2 — Conexões, contas e extrato | ✅ Tela de Conexões (colar o itemId, contas, consentimento, sincronizar) e Extrato unificado            |
| 3 — Classificação e categorias | ✅ Classificação e categoria no extrato, fila "a revisar", lote, regras, contas e lançamentos manuais   |
| 4 — Cartões e faturas          | ✅ Tela de Cartões (limite, fatura aberta e fechada) e Fatura (resumo, lançamentos, parcelas)           |
| 5 — Pessoas e rateio           | ✅ Rateio no extrato e na fatura, telas de Pessoas e da pessoa, a receber, mensagem de cobrança         |
| 6 — Assinaturas e o mês        | ✅ Tela de Recorrentes (assinaturas e receitas), resumo do mês no início, assinatura prevista na fatura |
| 7 — Endurecimento e uso diário | ✅ Avisos das conexões no início e em Conexões, tela de Configurações (exportar, acessos, excluir tudo) |

### O que a etapa 0 entregou

- **`api-client`** separa três falhas que a tela trata de jeitos diferentes:
  - erro da API, com o `code` do back;
  - erro sem corpo JSON, como um 502 de proxy;
  - API inacessível, com `status 0` e `NETWORK_ERROR`.
- **A tela inicial** consulta o `/health/ready` e só diz algo quando há problema, sem termo técnico: os dados inacessíveis (503) ou o servidor fora do ar.

### O que a etapa 7 entregou

- **Avisos das conexões**, vindos da API (`alerts`): nova autorização pedida, consentimento vencido ou vencendo em até 30 dias, Pluggy sem atualizar e sync parado há mais de 48 h.
  - Na tela inicial, um quadro lista o que cada banco precisa e leva às Conexões. Some quando está tudo em dia.
  - Em Conexões, cada aviso aparece no card. Vermelho é o que já parou; laranja (`--color-warning`), o que vai parar.
- **Configurações** (`/configuracoes`, no menu):
  - **exportar**: baixa o JSON de tudo (`dindin-AAAA-MM-DD.json`);
  - **acessos recentes**: entradas, senhas erradas, exportações e tentativas de exclusão, com data, navegador e IP. O que merece atenção fica em vermelho;
  - **excluir tudo**: pede a senha e a frase `EXCLUIR TUDO`. Depois, a sessão acaba e a tela de entrar diz que tudo foi apagado. Se a Pluggy falhar, a tela diz que nada foi apagado.

### O que a etapa 6 entregou

- **Recorrentes** (`/recorrentes`): duas abas, assinaturas e receitas. Cada uma mostra o valor, o dia, a conta ou o cartão, a categoria, o que aconteceu no mês ("cobrada em", "prevista para", "atrasada", "não veio") e uma faixa dos últimos meses. O cadastro pede o trecho da descrição que reconhece a cobrança, a tolerância no valor, a categoria (só as do tipo certo), os meses de início e fim e, na assinatura, o rateio padrão de cada cobrança. Editar e excluir mudam o extrato na hora, porque a API reclassifica.
- **Resumo do mês**, na tela inicial, com setas para trocar de mês (`?mes=AAAA-MM`). Cada número diz em que data foi contado:
  - sobra realizada × projetada;
  - receita, recebida e ainda esperada, pela data em que o dinheiro entrou;
  - meu gasto (total, a parte dos outros, o meu), pela data do lançamento;
  - faturas que vencem no mês, com o que falta pagar e o link para cada uma;
  - gastos fora do cartão;
  - pessoas: o que vence no mês, o que entrou e o que falta, mais o total de todos os meses;
  - gasto por categoria e as recorrentes do mês.
- **Fatura**: a assinatura que ainda não foi cobrada aparece como "assinatura prevista", com o dia esperado.
- **Extrato**: o lançamento reconhecido ganha o selo "assinatura" ou "receita recorrente". O rateio que vem da assinatura avisa que salvar ali muda só aquele lançamento.

### O que a etapa 5 entregou

- **Rateio**: no extrato e na fatura, todo gasto ou estorno tem "ratear". O editor marca quem divide (e se eu entro), tem "dividir igual" (o centavo que sobra vai para a primeira pessoa) e mostra a minha parte, que é o que sobra do total. Numa parcela, o rateio vale para a compra inteira, pelo total estimado, inclusive as parcelas que ainda vão cair. A linha mostra "rateado com …".
- **Recebimentos**: no editor de classificação, uma devolução tem "Quem pagou"; escolher a pessoa vale como recebimento dela, e a regra "sempre que" passa a valer para a pessoa. O lançamento manual de entrada também tem "Quem pagou", para o dinheiro em espécie.
- **Pessoas** (`/pessoas`): o total a receber e o já vencido; cada pessoa com o saldo ("falta", "crédito de", "em dia"); cadastro com o saldo na data de início; a data de início, que decide o que entra no saldo; as arquivadas.
- **Pessoa** (`/pessoas/:pessoa`): vencido, a vencer, já pagou e saldo inicial; o que já venceu e o que vai vencer, parcela por parcela; os recebimentos; editar e arquivar (a API só arquiva com saldo zerado); e a mensagem de cobrança, pronta para copiar.

### O que a etapa 4 entregou

- **Cartões** (`/cartoes`): cada cartão com o limite usado e o disponível (como o banco informa), a fatura aberta e a última fechada, com o valor e o estado do pagamento ("paga", "pago R$ X de R$ Y", "vence 10/12", "atrasada").
- **Fatura** (`/cartoes/:cartao/:competencia`):
  - uma faixa com os meses, da fatura mais velha à última com parcela projetada;
  - o resumo: aberta, fechada ou futura; o total; fechamento, vencimento e mínimo; os encargos. Na fatura do banco, quando os lançamentos não batem com o total, a diferença aparece como encargos e ajustes;
  - os lançamentos, com a classificação e a categoria da etapa 3. A parcela que o banco ainda não mandou aparece como "projetada", com o valor apagado;
  - clicar em "parcela n/N" abre a linha do tempo da compra: em que fatura cai cada parcela, quais são projetadas e o total estimado. Se a compra começou antes do histórico ou tem estorno, a linha diz.

### O que a etapa 3 entregou

- **Extrato** (`/extrato`):
  - cada lançamento mostra a classificação (gasto, receita, pagamento de fatura, transferência minha…), a categoria e o selo "a revisar". Pagamento de fatura, transferência minha e ignorado aparecem com o valor apagado, porque não contam;
  - clicar nos selos abre o editor ali mesmo. "automático" mostra o que o Dindin decidiu e devolve o campo a ele; escolher outro valor é a correção manual, que nada sobrescreve. No que pede revisão, o editor já vem no valor detectado e salvar o confirma;
  - "sempre que uma saída tiver o mesmo trecho, fazer igual" cria a regra junto com a correção, com o trecho sugerido a partir da descrição ("UBER *TRIP 8F3K2" → "UBER TRIP");
  - "tudo | a revisar · N": a fila das entradas sem classificação e das detecções de baixa confiança;
  - filtros novos de classificação e categoria (`?classificacao=…&categoria=…`, `none` = sem categoria);
  - seleção por linha ou de todos os visíveis, e uma barra para aplicar a mesma classificação e/ou categoria a todos;
  - "novo lançamento", para quem tem conta manual: conta, data, saída ou entrada, valor ("12,50" ou "1.234,56"), descrição e categoria. O lançamento manual pode ser apagado pelo editor.
- **Categorias** (`/categorias`): gastos e receitas separados, criar, arquivar e desarquivar. Abaixo, as regras em português ("saída em que a descrição contém “PADARIA” → Alimentação"), com o botão de apagar.
- **Conexões** ganhou as **contas manuais**: carteira, benefício ou outra, com saldo inicial e o saldo atual.
- Os erros da API viram frase pelo `describeApiError`: num 422, o primeiro detalhe ("Use pelo menos 3 letras"); em outro 4xx, a mensagem.

### O que a etapa 2 entregou

- **Conexões** (`/conexoes`):
  - um formulário para colar o `itemId` do Meu Pluggy, com o passo a passo: autorizar o banco no Meu Pluggy, conectar o conector MeuPluggy no Demo do Dashboard (um item por banco) e copiar o id em Connected Items. O UUID é validado antes de ir à API;
  - um cartão por banco, com estado do item, selo de sandbox e Open Finance, e as contas: saldo, final do número e, no cartão, vencimento e limite disponível;
  - a validade do consentimento, que vira alerta 30 dias antes de vencer;
  - "sincronizar", que diz o que mudou ("3 novos, 1 atualizado") ou mostra o aviso da API quando nada foi lido, como num banco pedindo nova autorização.
- **Extrato** (`/extrato`):
  - todas as contas numa lista só, agrupada por dia;
  - em cada lançamento: conta, método, parcela, contraparte e o selo "pendente". Com data depois de hoje, o selo é "futuro": são as parcelas que alguns bancos já lançam para os próximos meses;
  - filtros de conta, período e situação, guardados na URL (`?conta=…&de=…&ate=…&status=…`);
  - "carregar mais" com `useInfiniteQuery`, 50 por página;
  - sem banco conectado, leva às Conexões.
- **A tela não recalcula dinheiro.** Os valores vêm da API em centavos, já com o sinal de quem tem a conta (negativo sai), e só são formatados.

### O que a etapa 1 entregou

- **Login** em `/entrar`. Não há cadastro aberto. Depois da etapa 7, enquanto a API diz `needsSetup` (`GET /auth/setup`), a mesma tela vira "criar sua conta": nome, e-mail, senha e confirmação. Ao criar, a sessão já começa. A consulta não fica em cache (`gcTime: 0`), porque muda depois de excluir tudo.
- **Sessão:**
  - o access token fica só em memória, nunca em `localStorage`;
  - o refresh token vive num cookie HttpOnly que o JavaScript não lê;
  - ao abrir a página, a sessão é restaurada por `POST /auth/refresh`, com uma tela de espera até a resposta.
- **`api-client`:** manda o Bearer em toda requisição. Num 401 fora de `/auth/`, renova o token uma vez e repete a requisição; renovações simultâneas viram uma só.
- **Rotas:** `ProtectedRoute` manda para `/entrar` e volta para onde a pessoa estava; `PublicOnlyRoute` tira de `/entrar` quem já entrou.
- **Sair** encerra a sessão na API e volta para o login, mesmo se a API não responder.
