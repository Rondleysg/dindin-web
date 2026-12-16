# dindin-web

**A tela do Dindin**, um app de finanças pessoais de código aberto. Ele junta as suas contas, cartões e faturas de vários bancos num lugar só, lidos direto do banco pelo Open Finance.

O Dindin tem duas partes, e você precisa das duas:

- **[dindin-api](https://github.com/Rondleysg/dindin-api)**: o servidor, que conversa com os bancos e guarda os dados;
- **dindin-web** (este repositório): a tela que você usa no navegador.

**O que é o Dindin, que problemas ele resolve e a instalação completa, passo a passo, estão no [README da dindin-api](https://github.com/Rondleysg/dindin-api#readme).** Comece por lá.

## Ligar a tela

Com o servidor já rodando (passos 1 a 4 do guia da dindin-api):

```bash
cp .env.example .env
npm install
npm run dev
```

Abra [http://localhost:5174](http://localhost:5174). No primeiro acesso, a tela pede para você criar a sua conta. Depois, é só entrar com ela.

O `.env` tem um campo só:

| Campo          | O que é                                                                                |
| -------------- | -------------------------------------------------------------------------------------- |
| `VITE_API_URL` | O endereço do servidor, terminado em `/api`. Sem ele, vale `http://localhost:3334/api` |

## Publicar num servidor

A tela é um site estático. Para gerar os arquivos:

```bash
npm run build
```

A pasta `dist/` pode ser servida por qualquer servidor de arquivos, como Caddy, nginx ou Cloudflare Pages. Antes do build, ponha no `.env` o endereço público do servidor em `VITE_API_URL`.

A tela e o servidor precisam estar no mesmo domínio, como `dindin.exemplo.com` e `api.dindin.exemplo.com`, e os dois com HTTPS. Sem isso, o navegador não guarda o login. O resto da configuração está no [guia de instalação num servidor](https://github.com/Rondleysg/dindin-api/blob/main/DEPLOY.md).

Na Vercel, o `vercel.json` já faz isso: ele repassa `/api` e `/mcp` para o servidor e serve o resto como a própria tela. Troque nele o endereço do servidor pelo seu e ponha em `VITE_API_URL` o endereço da própria tela terminado em `/api`, como `https://seu-dindin.vercel.app/api`. Para o navegador, tela e servidor ficam no mesmo endereço, e o login se mantém.

## Para quem quer desenvolver

Estrutura, convenções, testes e o que cada etapa entregou estão em [docs/DESENVOLVIMENTO.md](docs/DESENVOLVIMENTO.md).

## Licença

[MIT](LICENSE)
