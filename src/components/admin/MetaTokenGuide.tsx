import React, {type ReactNode} from "react";
import {Download} from "lucide-react";

function OfficialLink({href, children}: {href: string; children: ReactNode}) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2">{children}</a>;
}
function Query({children}: {children: string}) {
  return <code className="my-2 block break-all rounded bg-muted p-3 font-mono text-xs">{children}</code>;
}
const steps = "mt-3 list-decimal space-y-3 pl-6";

export function MetaTokenGuide() {
  return <section aria-labelledby="meta-token-guide" className="mt-8 space-y-6 rounded border bg-background p-5 text-sm leading-relaxed md:p-6">
    <header>
      <h2 id="meta-token-guide" className="text-xl font-bold">Passo a passo do zero: conectar Facebook e Instagram</h2>
      <a href="/downloads/guia-tokens-facebook-instagram.pdf" download="guia-tokens-facebook-instagram.pdf" data-pdf-exclude="true"
        className="mt-3 inline-flex items-center gap-2 rounded bg-accent px-4 py-2 font-semibold text-accent-foreground hover:opacity-90">
        <Download className="h-4 w-4" aria-hidden="true" />Baixar passo a passo em PDF
      </a>
      <p className="mt-1 text-xs text-muted-foreground">Documentação oficial da Meta conferida em 03/12/2026. Os rótulos podem aparecer em português ou inglês, conforme a conta.</p>
      <p className="mt-3">Se você só usa Facebook e WhatsApp e nunca criou uma integração, comece pela etapa 1 e siga na ordem. Separe um computador com navegador, o celular para as confirmações de acesso e um e-mail que você consiga abrir. Você fará cadastros e autorizações na Meta; não precisa programar para os testes e o cadastro dos tokens neste painel.</p>
      <p className="mt-2">Para publicar apenas no Facebook, o Instagram é opcional. Para publicar também no Instagram, será necessário criar ou preparar uma conta dele na etapa 2. O WhatsApp pode continuar sendo seu contato habitual; este procedimento configura as publicações no Facebook e Instagram.</p>
      <div className="mt-3 rounded border-l-4 border-accent bg-muted p-3">
        <strong>Use o fluxo compatível com este portal: Instagram API com Facebook Login.</strong>
        <p className="mt-1">Nesta integração, o Instagram precisa ser profissional e estar vinculado a uma Página. O fluxo separado “Instagram Login”, que usa <code>graph.instagram.com</code> e outras permissões, não deve ser misturado com este passo a passo. <OfficialLink href="https://developers.facebook.com/documentation/instagram-platform/content-publishing">Compare os fluxos na documentação oficial.</OfficialLink></p>
      </div>
    </header>

    <div>
      <h3 className="text-base font-bold">Antes dos cliques: entenda os nomes</h3>
      <dl className="mt-3 space-y-2">
        <div><dt className="font-semibold">Perfil pessoal</dt><dd>É a sua conta do Facebook, usada para entrar e administrar os recursos da empresa.</dd></div>
        <div><dt className="font-semibold">Página do Facebook</dt><dd>É a presença da marca ou do portal. As notícias enviadas pelo site serão publicadas como essa Página. Ter um perfil em modo profissional não substitui automaticamente uma Página.</dd></div>
        <div><dt className="font-semibold">Portfólio empresarial</dt><dd>É a organização das Páginas, contas do Instagram, aplicativos e pessoas que podem administrá-los nas ferramentas de negócios da Meta.</dd></div>
        <div><dt className="font-semibold">Aplicativo da Meta, ou app</dt><dd>É o cadastro que autoriza a integração do site com a Meta. Ele é criado no navegador; não é um aplicativo que você precisa instalar no celular.</dd></div>
        <div><dt className="font-semibold">ID e token</dt><dd>O ID é o número que identifica uma conta. O token é uma chave de acesso emitida pela Meta. A senha do seu Facebook continua sendo digitada somente na Meta.</dd></div>
      </dl>
    </div>

    <div>
      <h3 className="text-base font-bold">1. Crie ou localize a Página do Facebook</h3>
      <ol className={steps}>
        <li>Entre no Facebook com o seu perfil pessoal. No menu, abra <strong>Páginas</strong>. Se a Página da marca já aparecer, abra-a e continue para a próxima etapa; não crie uma duplicata.</li>
        <li>Se ainda não houver Página, use <strong>Criar Página</strong>. No computador, você também pode abrir <OfficialLink href="https://www.facebook.com/pages/create/">a tela de criação de Páginas</OfficialLink>.</li>
        <li>Digite o nome da marca, escolha a categoria que descreve sua atividade, complete os campos solicitados e confirme a criação. Depois adicione a foto ou o logotipo e os contatos reais.</li>
        <li>Volte a Páginas e confirme que consegue administrar a Página criada. Anote seu nome: ele será usado para escolher a conta certa nas próximas etapas.</li>
      </ol>
      <p className="mt-2"><strong>Resultado esperado:</strong> você tem uma Página da marca e acesso para publicar nela.</p>
      <p className="mt-3 text-xs text-muted-foreground">Fonte: <OfficialLink href="https://business-auth.facebook.com/business/learn/lessons/how-create-facebook-business-page">Meta: criar uma Página do Facebook</OfficialLink>.</p>
    </div>

    <div>
      <h3 className="text-base font-bold">2. Prepare o Instagram, se também quiser publicar nele</h3>
      <ol className={steps}>
        <li>Se não tem Instagram, abra o aplicativo oficial ou <OfficialLink href="https://www.instagram.com/">o site do Instagram</OfficialLink>, escolha criar uma conta e conclua o cadastro e as confirmações solicitadas. Se já tem a conta que será usada pela marca, entre nela.</li>
        <li>No perfil do Instagram, abra o menu de três linhas e <strong>Configurações e atividade → Tipo de conta e ferramentas → Mudar para conta profissional</strong>. Os nomes podem variar; procure a opção de conta profissional.</li>
        <li>Escolha uma categoria e o tipo <strong>Empresa</strong> ou <strong>Criador</strong>, conforme sua atividade, e finalize os dados de contato.</li>
        <li>No perfil profissional, abra <strong>Editar perfil</strong>. Nas informações comerciais, procure <strong>Página</strong> e a opção de conectar uma Página existente. Entre no Facebook quando solicitado e selecione a Página da etapa 1. Confirme a vinculação.</li>
        <li>Confira o nome da Página conectada antes de continuar. Ter as contas na mesma Central de Contas não basta para confirmar a vinculação à Página exigida por este fluxo.</li>
      </ol>
      <p className="mt-2"><strong>Resultado esperado:</strong> uma conta profissional do Instagram vinculada à Página da marca. Se vai usar somente Facebook, siga adiante sem preencher o cartão de Instagram.</p>
      <p className="mt-3 text-xs text-muted-foreground">Fontes: <OfficialLink href="https://www.facebook.com/business/learn/lessons/setting-up-instagram-business-account">Meta: criar uma conta profissional</OfficialLink>, <OfficialLink href="https://help.instagram.com/570895513091465">vincular a Página ao Instagram</OfficialLink> e <OfficialLink href="https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-facebook-login/get-started">requisitos dessa integração</OfficialLink>.</p>
    </div>

    <div>
      <h3 className="text-base font-bold">3. Faça o cadastro gratuito como desenvolvedor da Meta</h3>
      <ol className={steps}>
        <li>No computador, mantenha aberto o Facebook com o perfil pessoal que administra a Página.</li>
        <li>Abra <OfficialLink href="https://developers.facebook.com/">Meta for Developers</OfficialLink> e clique em <strong>Começar / Get Started</strong>. Se esse botão não aparecer, abra <OfficialLink href="https://developers.facebook.com/async/registration">o cadastro de desenvolvedor</OfficialLink>.</li>
        <li>Leia e aceite os termos apresentados. Informe o telefone e o e-mail solicitados; receba e digite os códigos de confirmação pelos canais disponibilizados pela Meta.</li>
        <li>Quando for solicitado, selecione a ocupação que melhor descreve sua atividade e conclua o cadastro.</li>
        <li>Abra <OfficialLink href="https://developers.facebook.com/apps/">Meus aplicativos / My Apps</OfficialLink>. É normal essa lista estar vazia na primeira vez.</li>
      </ol>
      <p className="mt-2"><strong>Resultado esperado:</strong> você consegue acessar Meus aplicativos. O nome “desenvolvedor” é o cadastro de acesso às ferramentas; não significa que você precise escrever código para seguir estas etapas.</p>
      <p className="mt-3 text-xs text-muted-foreground">Fonte: <OfficialLink href="https://developers.facebook.com/documentation/development/register">cadastro oficial de desenvolvedor</OfficialLink>.</p>
    </div>

    <div>
      <h3 className="text-base font-bold">4. Crie ou selecione o portfólio empresarial quando solicitado</h3>
      <ol className={steps}>
        <li>Se a empresa já tem um portfólio na Meta, selecione o existente nas telas que o solicitarem. Peça acesso ao administrador se ele não aparecer para você.</li>
        <li>Se precisa criar o primeiro, abra <OfficialLink href="https://business.facebook.com/">Meta Business Suite</OfficialLink> no computador e entre com seu perfil. Use a opção de criar conta/portfólio empresarial, quando apresentada.</li>
        <li>Preencha o nome da empresa ou marca, seu nome e sobrenome e o e-mail de contato. Confirme a criação e abra o e-mail enviado pela Meta para concluir a confirmação.</li>
        <li>Volte à criação do aplicativo e selecione esse portfólio. Quando a Meta permitir continuar sem vinculá-lo, essa associação pode ser feita posteriormente; siga a exigência exibida para seu aplicativo.</li>
      </ol>
      <p className="mt-2">Criar o portfólio e verificar a empresa são etapas diferentes. Caso a Meta exija documentos para um recurso ou acesso avançado, conclua a verificação solicitada.</p>
      <p className="mt-3 text-xs text-muted-foreground">Fontes: <OfficialLink href="https://business-auth.facebook.com/business/learn/lessons/introduction-meta-business-suite">Meta: criar um portfólio empresarial</OfficialLink> e <OfficialLink href="https://developers.facebook.com/documentation/development/create-an-app">opções de empresa na criação do app</OfficialLink>.</p>
    </div>

    <div>
      <h3 className="text-base font-bold">5. Crie o aplicativo: os cliques dentro da Meta</h3>
      <p className="mt-2">Se a integração já usa um aplicativo da empresa, peça acesso e abra esse aplicativo; para renovar tokens não é necessário criar outro. Para a primeira configuração, siga os passos:</p>
      <ol className={steps}>
        <li>Em Meus aplicativos, clique em <strong>Criar aplicativo / Create app</strong>, ou abra <OfficialLink href="https://developers.facebook.com/apps/creation/">a criação de aplicativos</OfficialLink>.</li>
        <li>Em detalhes, dê um nome fácil de reconhecer, como <strong>Portal - Publicações</strong>, informe um e-mail de contato que você acompanha e clique em Avançar.</li>
        <li>Na tela de casos de uso, escolha <strong>Manage everything on your Page</strong>, quando disponível: é a opção de gerenciar a Página. Avance pelas telas de empresa e requisitos, revise e finalize em <strong>Go to dashboard / Ir para o painel</strong>.</li>
        <li><strong>Se aparecer o fluxo por tipo de aplicativo:</strong> escolha <strong>Other / Outro → Business / Empresa</strong>, avance, informe os dados e finalize em Criar aplicativo. Esse é o caminho alternativo documentado pela Meta para produtos e permissões empresariais.</li>
        <li>No painel do app por casos de uso, abra o caso da Página e use <strong>Personalizar</strong> para conferir suas permissões. No fluxo por tipo, use <strong>Adicionar produto / Add Product → Configurar / Set up</strong> e confira também Análise do app / Permissões e recursos.</li>
        <li>Para adicionar Instagram, procure o caso de uso do Instagram e <strong>Personalizar</strong> ou, no fluxo por produtos, <strong>Adicionar produto → Instagram → Configurar</strong>. Dentro da configuração, escolha <strong>Instagram API com Facebook Login</strong> quando essa opção for oferecida.</li>
        <li>Confira o item <strong>Facebook Login para Empresas / Facebook Login for Business</strong> no menu do app. Ele pode ter sido adicionado automaticamente; no fluxo por produtos, use Adicionar produto e Configurar se precisar adicioná-lo. As configurações de login não substituem a concessão das permissões da etapa 7.</li>
        <li>Se a tela do Instagram oferecer somente <strong>Instagram Login</strong>, não siga gerando um token para esse outro fluxo. Volte à escolha do produto/caso de uso e confira o caminho com Facebook Login na documentação vinculada. Ele é o compatível com esta integração.</li>
        <li>Se uma opção estiver desabilitada, os casos podem ser incompatíveis. Use apenas os compatíveis oferecidos pela Meta. Se as permissões da etapa 7 não aparecerem, revise o tipo/caso de uso do app: criar o app vazio, sozinho, não libera essas permissões.</li>
      </ol>
      <p className="mt-2"><strong>Resultado esperado:</strong> um aplicativo visível em Meus aplicativos, com o painel de configuração aberto. Guarde o nome dele para selecioná-lo no gerador de tokens.</p>
      <p className="mt-3 text-xs text-muted-foreground">Fontes: <OfficialLink href="https://developers.facebook.com/documentation/development/create-an-app">criação por casos de uso</OfficialLink>, <OfficialLink href="https://developers.facebook.com/documentation/development/create-an-app/other-app-types">fluxo Other → Business e adição de produtos</OfficialLink> e <OfficialLink href="https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-facebook-login/get-started">configuração do Instagram com Facebook Login</OfficialLink>.</p>
    </div>

    <div>
      <h3 className="text-base font-bold">6. Complete os dados básicos e confira as permissões do app</h3>
      <ol className={steps}>
        <li>Dentro do aplicativo, abra <strong>Configurações do app → Básico / App settings → Basic</strong>. Complete nome, e-mail, ícone e categoria conforme solicitado.</li>
        <li>No domínio, informe o domínio real do site. Neste portal: <code>investebtc.com.br</code>. No campo de política de privacidade, use a URL pública da política que se aplica à integração; neste site, ela está em:
          <Query>https://investebtc.com.br/pagina/privacidade</Query>
          Para os termos, a página do portal é <code>https://investebtc.com.br/pagina/termos</code>. Revise o conteúdo e a aplicação dessas políticas antes de submetê-las à Meta.</li>
        <li>Em exclusão de dados, informe uma página pública com instruções reais para solicitar a exclusão. A Meta permite usar a seção pertinente da política de privacidade. Se selecionar a opção de instruções, use uma página de instruções; um callback automático exige uma implementação própria.</li>
        <li>Salve. O <strong>ID do aplicativo</strong> identifica esse cadastro, e o <strong>segredo do aplicativo / App Secret</strong> é confidencial. Nenhum dos dois substitui o ID da Página ou o token pedidos nos cartões deste painel.</li>
        <li>Volte ao caso de uso/produto e confira as permissões listadas na etapa 7. As permissões precisam ser concedidas na autorização, e não apenas aparecer cadastradas no aplicativo.</li>
      </ol>
      <p className="mt-2">O uso fora das funções de teste depende dos acessos e requisitos aprovados pela Meta. Quando precisar colocar o app em uso público, complete os itens apresentados no painel, incluindo revisão/verificação quando exigidas. Ativar “Ao vivo” sozinho não concede permissões nem garante a publicação.</p>
      <p className="mt-2">Este site recebe tokens manualmente; não há aqui um botão de login Meta com redirecionamento automático. Não invente um endereço de retorno OAuth para esse recurso.</p>
      <p className="mt-3 text-xs text-muted-foreground">Fontes: <OfficialLink href="https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/basic-settings">campos básicos, privacidade e exclusão de dados</OfficialLink> e <OfficialLink href="https://developers.facebook.com/documentation/development/permissions">permissões e revisão</OfficialLink>.</p>
    </div>

    <div>
      <h3 className="text-base font-bold">7. Gere um token de usuário no Graph API Explorer</h3>
      <p className="mt-2">O Explorer é a ferramenta da Meta para fazer consultas e obter as chaves de acesso. Os trechos abaixo são copiados no campo de consulta dessa ferramenta, não no código do site.</p>
      <ol className={steps}>
        <li>Abra o <OfficialLink href="https://developers.facebook.com/tools/explorer/">Graph API Explorer</OfficialLink>. No seletor “Meta App”/“Aplicativo”, escolha o aplicativo correto.</li>
        <li>No seletor “User or Page”/“Usuário ou Página”, escolha obter um <strong>token de acesso do usuário</strong>. Ele será usado nesta etapa para localizar as Páginas e gerar o token delas.</li>
        <li>Em “Permissions”/“Permissões”, solicite os acessos da tabela abaixo. Para configurar somente Facebook, bastam os itens da coluna Facebook; para configurar as duas redes, inclua também os dois itens do Instagram.</li>
      </ol>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <caption className="mb-2 text-left text-sm font-semibold">Permissões para o fluxo de publicação deste portal</caption>
          <thead><tr className="border-b"><th className="p-2">Permissão</th><th className="p-2">Rede</th><th className="p-2">Finalidade</th></tr></thead>
          <tbody>
            <tr className="border-b"><td className="p-2"><code>pages_show_list</code></td><td className="p-2">Facebook</td><td className="p-2">Listar as Páginas às quais você tem acesso.</td></tr>
            <tr className="border-b"><td className="p-2"><code>pages_read_engagement</code></td><td className="p-2">Facebook</td><td className="p-2">Consultar os dados necessários da Página.</td></tr>
            <tr className="border-b"><td className="p-2"><code>pages_manage_posts</code></td><td className="p-2">Facebook</td><td className="p-2">Publicar as notícias como a Página.</td></tr>
            <tr className="border-b"><td className="p-2"><code>instagram_basic</code></td><td className="p-2">Instagram</td><td className="p-2">Acessar a conta profissional vinculada.</td></tr>
            <tr><td className="p-2"><code>instagram_content_publish</code></td><td className="p-2">Instagram</td><td className="p-2">Publicar mídia na conta profissional.</td></tr>
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Fontes: <OfficialLink href="https://developers.facebook.com/docs/graph-api/reference/page/feed/">publicação no feed da Página</OfficialLink> e <OfficialLink href="https://developers.facebook.com/documentation/instagram-platform/content-publishing">requisitos de publicação no Instagram</OfficialLink>. Certos acessos atribuídos pelo Gerenciador de Negócios podem exigir permissões adicionais, como <code>ads_management</code> e <code>ads_read</code>; confira a tabela da Meta para o seu caso, sem solicitar acessos desnecessários.</p>
      <ol start={4} className={steps}>
        <li>Clique em “Generate Access Token”/“Gerar token de acesso”. Na janela de autorização, confirme a pessoa, a Página e o Instagram corretos, quando solicitados, e conceda os acessos necessários.</li>
        <li>Ao voltar ao Explorer, confira as permissões concedidas pelo ícone de informações do token. Se adicionar permissões depois, gere e autorize um novo token.</li>
      </ol>
      <p className="mt-3 text-xs text-muted-foreground">Referência: <OfficialLink href="https://developers.facebook.com/docs/graph-api/guides/explorer">guia oficial do Graph API Explorer</OfficialLink>.</p>
    </div>

    <div>
      <h3 className="text-base font-bold">8. Obtenha o ID e o token da Página do Facebook</h3>
      <ol className={steps}>
        <li>No Explorer, mantenha o <strong>token de usuário</strong> no campo de autenticação e selecione o método <strong>GET</strong>. No campo da consulta, execute:
          <Query>me/accounts?fields=id,name,access_token,tasks</Query>
          Use “Submit”/“Enviar”. Isso é uma consulta, não uma postagem.</li>
        <li>Na resposta, procure dentro de <code>data</code> o objeto cujo <code>name</code> corresponde à Página desejada. Se houver várias Páginas, escolha pelo nome e confira o ID.</li>
        <li>Copie o <code>id</code> desse objeto para <strong>“ID da Página do Facebook”</strong>, no painel.</li>
        <li>Copie o <code>access_token</code> desse <strong>mesmo objeto</strong> para <strong>“Token de acesso”</strong> do Facebook. Copie apenas o valor, sem aspas. Este é o token da Página; não use o token de usuário mostrado no alto do Explorer nesse campo.</li>
        <li>Marque “Habilitar envio para esta rede”, clique em “Testar acesso” e confira o nome retornado. Estando correto, clique em “Salvar conexão”. Antes de manter o uso contínuo, confira também a validade na etapa 10.</li>
      </ol>
      <p className="mt-3 text-xs text-muted-foreground">Referência: <OfficialLink href="https://developers.facebook.com/documentation/pages-api/getting-started">obter o ID e o token de uma Página</OfficialLink>.</p>
    </div>

    <div>
      <h3 className="text-base font-bold">9. Encontre o ID do Instagram e configure a conexão</h3>
      <ol className={steps}>
        <li>No Explorer, use novamente o <strong>token de usuário</strong> do mesmo aplicativo, autorizado com as permissões do Instagram. Se o seletor estiver como Página, volte ao token de usuário para esta consulta.</li>
        <li>Substitua <code>ID_DA_PAGINA</code> pelo número obtido na etapa 8 e execute esta consulta GET:
          <Query>ID_DA_PAGINA?fields=instagram_business_account</Query>
        </li>
        <li>Procure <code>instagram_business_account</code> na resposta e copie o <strong><code>id</code> que está dentro desse objeto</strong>. Esse número vai em “ID da conta profissional do Instagram”. Não use o <code>id</code> externo da Página, o @usuário ou o ID do aplicativo.</li>
        <li>No campo “Token de acesso” do Instagram, cole o <strong>token da Página vinculada</strong> obtido na etapa 8, gerado com as permissões necessárias para Instagram. Para este fluxo, o mesmo token de Página pode atender às duas redes, desde que tenha os acessos exigidos.</li>
        <li>Habilite o envio, clique em “Testar acesso”, confira o nome de usuário do Instagram retornado e clique em “Salvar conexão”. O teste consulta a conta; não confirma por si só todas as permissões para publicar.</li>
      </ol>
      <p className="mt-3 text-xs text-muted-foreground">Referências: <OfficialLink href="https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-facebook-login/get-started">obter o Instagram vinculado à Página</OfficialLink> e <OfficialLink href="https://developers.facebook.com/documentation/instagram-platform/content-publishing">tipo de token e permissões de publicação</OfficialLink>.</p>
    </div>

    <div>
      <h3 className="text-base font-bold">10. Confira a validade e prepare o uso contínuo</h3>
      <ol className={steps}>
        <li>Abra o <OfficialLink href="https://developers.facebook.com/tools/debug/accesstoken/">Depurador de tokens de acesso da Meta</OfficialLink>. Cole o token nessa ferramenta oficial, use “Depurar” e confira aplicativo, tipo de token, permissões e validade.</li>
        <li>O token inicial de usuário ou Página pode durar somente algumas horas. Um token de usuário de longa duração costuma durar cerca de 60 dias. Isso não significa que todo token de Página expire nesse mesmo prazo.</li>
        <li>Para obter um token de Página de longa duração, primeiro obtenha um <strong>token de usuário de longa duração</strong> pelo fluxo oficial da Meta. A troca documentada usa o segredo do aplicativo e deve ocorrer no servidor, não em uma URL de navegador nem no campo de token deste painel. Consulte o administrador do aplicativo se precisar dessa etapa.</li>
        <li>Com o token de usuário de longa duração no Explorer, repita <code>me/accounts?fields=id,name,access_token,tasks</code>. Copie o novo token da Página para os cartões apropriados e teste antes de salvar.</li>
        <li>Tokens de Página derivados desse fluxo podem não ter data fixa de expiração, mas ainda podem ser revogados ou invalidados. Se aparecer erro de expiração, gere nova autorização na Meta, substitua o token aqui e teste novamente.</li>
      </ol>
      <p className="mt-3 text-xs text-muted-foreground">Fontes: <OfficialLink href="https://developers.facebook.com/documentation/facebook-login/guides/access-tokens/get-long-lived">tokens de longa duração</OfficialLink> e <OfficialLink href="https://developers.facebook.com/documentation/facebook-login/guides/access-tokens">tipos de tokens e validade</OfficialLink>. Este painel armazena os tokens, mas não executa automaticamente a troca de duração ou uma nova autorização na Meta.</p>
    </div>

    <div>
      <h3 className="text-base font-bold">11. Faça o primeiro envio e resolva dúvidas comuns</h3>
      <ol className={steps}>
        <li>Volte aos cartões do painel deste site. Confirme o ID de cada rede, clique em Testar acesso, confira o nome retornado e salve cada conexão habilitada.</li>
        <li>Abra <strong>Notícias</strong> no menu do painel e edite uma matéria que realmente deseja enviar. Em <strong>Publicar também nas redes sociais</strong>, selecione Facebook e/ou Instagram.</li>
        <li>Para Instagram, confira a imagem e abra a prévia da legenda. Publique a notícia ou defina um agendamento.</li>
        <li>Acompanhe o status no editor: na fila significa que o envio ainda aguarda processamento; publicado confirma a conclusão; erro exige ler a mensagem. A fila é verificada a cada cinco minutos, e um agendamento só é enviado a partir do horário escolhido.</li>
        <li>Se o envio aguarda configuração após uma correção, use Enviar novamente. Para um item ainda em fila, há Processar fila agora. Confira o status antes de pedir uma republicação de algo já publicado.</li>
      </ol>
      <dl className="mt-3 space-y-3">
        <div><dt className="font-semibold">O aplicativo não aparece no Explorer</dt><dd>Confira se entrou com a pessoa que tem função de administrador, desenvolvedor ou testador no aplicativo. Se ele pertence a um portfólio empresarial, confira também as atribuições de ativos com o administrador da empresa.</dd></div>
        <div><dt className="font-semibold">A Meta diz que a pessoa já pertence à empresa dona do app</dt><dd>Abra as configurações do portfólio empresarial e peça ao administrador para atribuir à pessoa o acesso ao aplicativo, à Página e ao Instagram nos ativos da empresa. Não tente resolver criando vários aplicativos ou perfis pessoais.</dd></div>
        <div><dt className="font-semibold">A consulta retorna <code>data: []</code></dt><dd>Confira a pessoa conectada, o acesso à Página, <code>pages_show_list</code> e as Páginas autorizadas no login. A Página precisa estar entre os ativos liberados ao aplicativo.</dd></div>
        <div><dt className="font-semibold">Não aparece <code>instagram_business_account</code></dt><dd>Confira se consultou a Página correta, se o Instagram é profissional, se está vinculado a ela e se <code>instagram_basic</code> foi concedida.</dd></div>
        <div><dt className="font-semibold">Token de outra conta ou erro 190</dt><dd>Confirme o ID e o token do mesmo ativo no Depurador. Para Facebook, use o token da Página, não o token pessoal nem o token do aplicativo. Gere nova autorização quando o token estiver expirado ou inválido.</dd></div>
        <div><dt className="font-semibold">Erro de permissão ou acesso negado</dt><dd>Confira os acessos efetivamente concedidos e o nível de acesso do aplicativo. Uso com pessoas fora das funções de teste pode exigir revisão e acesso avançado. Apenas ativar o modo ao vivo não concede permissões. <OfficialLink href="https://developers.facebook.com/documentation/development/permissions">Consulte as exigências de permissões e revisão.</OfficialLink></dd></div>
      </dl>
      <p className="mt-4">Depois de salvar uma conexão válida, abra a notícia, selecione as redes e publique. Se um envio anterior aguarda configuração, use “Enviar novamente” nessa notícia e acompanhe o status. Guarde os tokens como credenciais: cole-os somente nas ferramentas oficiais da Meta e nos campos protegidos deste painel.</p>
    </div>
  </section>;
}
