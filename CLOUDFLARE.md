# Publicação no Cloudflare

## Estrutura atual

- Worker: `investbtc`, gerado em `.output/server/wrangler.json` pelo build.
- Pages: `investebtc`, com `pages-worker.js` encaminhando as requisições ao Worker.
- D1: `investbtc`, binding `DB`.
- R2 privado: `investbtc-media`, binding `MEDIA`; arquivos públicos são entregues pela rota de mídia do portal.
- KV: binding `SESSIONS`.
- Domínios: `investebtc.com.br` e `abc24horas.investebtc.com.br`.

Os identificadores existentes estão em `wrangler.jsonc`. Não recrie os recursos
nem substitua os IDs ao publicar uma atualização. O GitHub guarda o código;
os registros D1, arquivos R2, sessões e segredos continuam no Cloudflare.

## Publicar uma atualização

Instale as dependências com `npm ci` e autentique a CLI na conta Cloudflare
que já contém os recursos. Use uma versão compatível do Wrangler;
a última publicação verificada usou `wrangler@4.160.0`.

```sh
npm run test
npm run build
node scripts/check-social-runtime.mjs
```

Confira as migrações pendentes antes de executá-las no banco remoto.
O comando `npm run deploy` compila, aplica migrações D1 e publica o Worker.
O comando `npm run deploy:pages` também publica o proxy Pages.
Se usar diretamente a CLI, mantenha a configuração gerada do Worker
e aplique as migrações de `migrations/` separadamente quando necessário.

O fluxo existente `.github/workflows/deploy-cloudflare.yml` publica apenas o
Worker: compila e publica, mas não executa migrações nem republica o proxy Pages.
Exige `CLOUDFLARE_API_TOKEN` nos segredos do GitHub Actions.
O envio inicial do código usa `[skip ci]` para não disparar deploy.

## Segredos

Mantenha os valores no Cloudflare, nunca no GitHub ou em arquivos versionados.
Os segredos usados pela aplicação incluem `ADMIN_SETUP_TOKEN`,
`SOCIAL_CREDENTIALS_KEY` e eventuais tokens de integrações configurados no
servidor. Conexões Facebook/Instagram também podem ser administradas no painel:
os tokens são armazenados cifrados e dependem da chave já instalada no Worker.
Não substitua essa chave: os tokens existentes precisam dela para ser lidos.

Uma cópia apenas deste repositório não constitui backup dos dados de produção.
Faça exportações D1 e R2 em armazenamento privado quando precisar de um backup.
