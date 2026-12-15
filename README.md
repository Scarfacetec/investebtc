# Investe BTC e ABC 24 Horas

Código dos portais https://investebtc.com.br/ e https://abc24horas.investebtc.com.br/,
com painel administrativo compartilhado e conteúdo separado por portal.

Repositório: https://github.com/Scarfacetec/investebtc

O servidor roda no Cloudflare Worker `investbtc`. O projeto Pages `investebtc`
encaminha as requisições ao Worker por `pages-worker.js`.
Artigos, usuários e configurações ficam no D1; imagens enviadas ficam no R2;
sessões ficam no KV. Esses dados e os segredos de produção não estão neste repositório.
Consulte [CLOUDFLARE.md](./CLOUDFLARE.md) antes de publicar.

Para instalar, verificar e compilar:

```sh
npm ci
npm run test
npm run build
```

Os arquivos `.env`, `.dev.vars`, backups, relatórios locais, perfis de navegador,
dependências e saídas de compilação são excluídos pelo `.gitignore`.
Nunca adicione tokens ou senhas ao código.

## Origem do projeto

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
