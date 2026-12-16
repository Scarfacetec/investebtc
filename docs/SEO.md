# SEO do InvesteBTC

## Implementação de dezembro de 2026

- Identidade NewsMediaOrganization ligada à página inicial e às notícias, com IDs estáveis, URL canônica, idioma e perfil social publicado pelo portal.
- NewsArticle usa o título visível e o autor cadastrado. Redação é Organization; autores individuais são Person. Não são inventadas biografias ou credenciais.
- Datas com fuso são normalizadas; datas antigas sem fuso mantêm apenas o dia. Uma atualização anterior à publicação não é anunciada como dateModified.
- Editorias e mercados têm CollectionPage, ItemList apenas das notícias renderizadas e BreadcrumbList. Editorias vazias continuam noindex.
- JSON-LD escapa caracteres de HTML para impedir fechamento antecipado do elemento script.
- Sitemap de notícias mantém os títulos completos. A janela de 48 horas, exclusão de publicações futuras e divisão dos sitemaps existentes são preservadas.
- IndexNow usa o domínio de cada portal, agrupa as notícias agendadas e limita o tempo de espera. Uma falha do provedor não interrompe a publicação.
- Google Analytics G-7RZNCMRGNK mantém a exigência de consentimento no InvesteBTC. contact_click, contact_request_prepared e share_click usam somente canais permitidos, sem nome, mensagem ou URL de WhatsApp com texto.
- contact_request_prepared significa abertura do WhatsApp com formulário válido. Não significa mensagem enviada, venda ou lead recebido. share_click significa intenção de compartilhar, não conclusão.
- Prévia grande de imagens liberada para buscadores; imagens responsivas e carregamento condicionado dos serviços externos existentes são preservados.
- Tag pública de propriedade do Search Console fornecida pelo administrador instalada na raiz.
- Testes do projeto e checagem do Worker gerado passam a anteceder o deploy automático da branch main.

## Google, Bing e mecanismos de IA

O robots.txt permite rastrear o conteúdo público e restringe administração, autenticação, busca interna e endpoints. Não há garantia de indexação, posicionamento ou citação por IA. Marcação estruturada e envio de sitemap não substituem qualidade editorial, fontes verificáveis e manutenção das informações.

Não foram copiados preços, promoções, depoimentos ou páginas de serviços da Scarface para o portal financeiro. Informações jurídicas, autoria e políticas existentes não devem receber fatos sem confirmação.

## Configuração externa a concluir

1. Após a publicação, confirmar a propriedade https://investebtc.com.br/ no Search Console e enviar https://investebtc.com.br/sitemap-index.xml e https://investebtc.com.br/sitemap-news.xml.
2. Associar a propriedade GA4 correta do Investe BTC ao domínio no GSC Wizard e revisar eventos principais no Analytics. Não marcar clique ou formulário preparado como venda confirmada.
3. Adicionar/verificar o domínio no Bing Webmaster Tools; manter o arquivo público de prova do IndexNow disponível em cada domínio.
4. Verificar Core Web Vitals de campo quando houver volume suficiente. Não substituir dados reais por estimativas do laboratório.

## Referências

- https://developers.google.com/search/docs/appearance/structured-data/article
- https://developers.google.com/search/docs/crawling-indexing/sitemaps/news-sitemap
- https://developers.google.com/search/docs/appearance/ai-features
- https://www.indexnow.org/documentation