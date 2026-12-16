# Revisão de SEO — 16/12/2026

## Alterações publicadas

As alterações desta revisão foram aplicadas ao conteúdo do D1 do Worker investbtc, usando o plugin Cloudflare. Não exigiram alteração do código do Worker.

- Seis títulos SEO revisados, preservando as manchetes visíveis e o título do NewsArticle.
- Descrições de Netflix e Regra 50-30-20 reescritas como resumos, removendo listas de palavras-chave.
- Duas imagens conferidas visualmente e corrigidas com texto alternativo, dimensões e loading="lazy"/decoding="async".
- Links contextuais para guias e editorias em três matérias.
- Datas editoriais não foram renovadas para simular notícias recentes.

| Slug | Novo título SEO |
|---|---|
| the-economist-2027-significado-imagens-previsoes-futuro | The Economist 2027: imagens e interpretações |
| vaquinha-pt-fracassou-lula-pix-campanha-2026 | Vaquinha do PT: Pix para despesas da campanha |
| netflix-aumenta-precos | Netflix: novos preços dos planos em 2026 |
| regra-50-30-20-organizar-seu-orcamento-economizar-dinheiro | Regra 50-30-20: como organizar seu orçamento |
| cartao-okx-cashback-10-mastercard-metal-brasil | Cartão OKX: cashback e Mastercard de metal |
| deflow-destaca-taxas-competitivas-compra-bitcoin-permite-usuario-mantenha-custodia-proprio | DeFlow: taxas de Bitcoin e autocustódia |

## Validação

- Requisições HTTP às seis páginas: 200, títulos e alterações de conteúdo confirmados.
- GSC Wizard audit_onpage_seo, consulta em 16/12/2026: seis páginas indexáveis, zero problemas apontados pelo auditor, canônicas próprias e zero erros de schema. Isto não é garantia de posicionamento ou auditoria factual das matérias.
- Inspeção adicional de 15 URLs em 16/12/2026: 14 indexadas; /categoria/politica desconhecida pelo Google. A página Política responde 200 e permite indexação. Não foi detectado bloqueio técnico; não é justificativa para inventar texto ou prometer indexação.
- O tracker acompanha 89 URLs; parte ainda aguarda inspeção. Relatório de acompanhamento e histórico de inspeção são fontes diferentes.
- Amostra inicial de páginas escolhida por exposição no período 16/11/2026 a 13/12/2026. Medir CTR novamente após recrawl e uma janela de dados suficiente; não atribuir melhora de tráfego imediatamente às alterações.

## Pendências externas

- GA4 properties/561810639: fuso observado America/Rio_Branco. Ajustar para America/Sao_Paulo se esse for o fuso operacional desejado.
- Marcar contact_request_prepared como evento principal de intenção de contato. Não representa mensagem recebida ou venda. O plugin possui analytics.readonly.
- O painel do navegador não ficou disponível nesta sessão; nenhuma alteração administrativa no GA4 foi realizada.
- Core Web Vitals de campo indisponíveis no GSC Wizard por ausência de chave CrUX. Melhorias nas duas imagens foram verificadas no HTML; não foi medida evolução de LCP/INP/CLS.
- Workflow .github/workflows/deploy-cloudflare.yml já aponta main, conta correta e investbtc, com testes e build antes do deploy. A publicação automática depende do segredo CLOUDFLARE_API_TOKEN no GitHub. Não inserir token no repositório, relatório ou chat. A conexão OAuth do plugin não deve ser extraída para essa finalidade.
- A página /pagina/publicidade contém divulgação de livro, enquanto seu título e metadados anunciam espaços publicitários. Revisar editorialmente essa divergência antes de substituir o conteúdo do autor.

## Referências

- https://developers.google.com/search/docs/appearance/title-link
- https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
