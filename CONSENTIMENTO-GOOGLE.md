# Consentimento Google — InvesteBTC

Configurado em 16/11/2026 no AdSense pub-7192404808117122.

- Mensagem publicada: **Consentimento InvesteBTC — Europa**, site investebtc.com.br, português (pt-PT) e inglês; consentir, não consentir em todas as regiões elegíveis e gerenciar opções.
- Política vinculada: https://investebtc.com.br/pagina/privacidade.
- Modo de consentimento habilitado para publicidade e análises. Interesse legítimo não vem pré-ativado.
- Não foi criada mensagem de recuperação de bloqueadores; a tela de inclusão de tags foi consultada para obter o carregador oficial de Privacy & messaging.

## Implementação

`ConsentManager` consulta `/api/privacy-region` uma vez por carregamento público. O Pages responde diretamente a partir de `request.cf.country`, sem D1 e com `private, no-store`. O Worker tem o mesmo fallback para acesso direto. EEE, Reino Unido, Suíça e países desconhecidos usam Google CMP; demais países mantêm o aviso local. As duas interfaces não são montadas juntas.

O carregador oficial `fundingchoicesmessages.google.com/i/pub-7192404808117122?ers=1` e o sinal `googlefcPresent` iniciam a CMP independentemente de anúncios. Analytics e AdSense aguardam indicadores válidos. O Consent Mode preserva separadamente armazenamento de análises, armazenamento de publicidade, dados de publicidade e personalização. Valores desconhecidos, não aplicáveis ou não configurados nunca viram autorização.

As decisões europeias vêm de `googlefc.getGoogleConsentModeValues`, com callbacks `CONSENT_MODE_DATA_READY` e eventos TCF para mudanças. Uma preferência local não equivale a consentimento TCF. O rodapé chama `showRevocationMessage` pela fila oficial. Não são gravados registros de consentimento no D1.

Administração/autenticação não carregam a CMP nem tags de medição. A navegação para esses caminhos bloqueia Analytics e pausa anúncios. Falha de região ou CMP mantém bloqueio e informa indisponibilidade, sem impedir leitura.

## Verificação e limitação externa

63 testes passaram na primeira versão; os 9 testes específicos passaram novamente após os ajustes finais. Build final concluído. Verificação HTTP pública das políticas, canonicals, sitemap, links e ausência de tags Google antecipadas passou.

No navegador, o fluxo local foi verificado: rejeição, reabertura pelo rodapé e nenhuma tag opcional carregada. O carregador oficial da CMP respondeu e expôs TCF/Consent Mode. Entretanto, a prévia europeia nesta sessão retornou indicadores NOT_APPLICABLE e não exibiu o diálogo; isso não comprova a exibição para visitantes europeus. A publicação está ativa no AdSense, que informa até uma hora para disponibilização. É necessário confirmar a exibição e as decisões europeias depois da disponibilização pelo Google, sem presumir sucesso apenas pelo status publicado.

Prévia documentada pelo Google: https://investebtc.com.br/pagina/cookies?fc=alwaysshow&fctype=gdpr. Conferir consentir, recusar, gerenciar opções e reabrir no rodapé. Em testes, bloquear coleta Analytics e requisições de anúncios para não contaminar audiência.

## Publicação

Worker final: `155b66c8-4a50-4f5e-8a12-e2785dc93b8c`.
Proxy Pages publicado: `d475d4d3.investebtc.pages.dev` (produção investebtc).
O proxy encaminha também os assets ao Worker; os ajustes subsequentes do aplicativo foram publicados no Worker. Novas mudanças no proxy exigem publicar Pages também.

Foram atualizadas apenas duas páginas institucionais existentes, mediante cópias e UPDATEs condicionais. Nenhuma migração de esquema, binding, ID de recurso ou agendamento foi alterado. Uma CMP certificada não certifica, por si, toda a conformidade jurídica do portal.
