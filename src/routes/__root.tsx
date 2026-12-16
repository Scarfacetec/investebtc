import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useRef, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { AbcFooter, AbcHeader } from "@/components/site/AbcShell";
import { Toaster } from "@/components/ui/sonner";
import { absoluteUrl } from "@/lib/format";
import { getPortalIdentity } from "@/lib/public.functions";
import { previewBrand } from "@/lib/social-preview";
import { PublicInteractions } from "@/components/site/PublicInteractions";
import { ConsentManager } from "@/components/site/ConsentManager";

function NotFoundComponent() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="headline text-7xl text-navy">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">A página que você procura não existe ou foi removida.</p>
        <Link to="/" className="mt-6 inline-flex rounded-sm bg-accent px-4 py-2 text-sm font-bold text-accent-foreground">Voltar ao início</Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">Esta página não carregou</h1>
        <p className="mt-2 text-sm text-muted-foreground">Algo deu errado. Tente novamente.</p>
        <button onClick={() => { router.invalidate(); reset(); }} className="mt-6 rounded-sm bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Tentar novamente</button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: () => getPortalIdentity(),
  head: ({ loaderData }) => ({
    meta: [
      { charSet: "utf-8" },
      { name: "google-adsense-account", content: "ca-pub-7192404808117122" },
      { name: "google-site-verification", content: "tTqsFgw2bXtQ-J4Ayux4ihD7MkM-lwi5V8n7o9Q5X0g" },
      { name: "robots", content: "max-image-preview:large,max-snippet:-1,max-video-preview:-1" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: loaderData === "abc24horas" ? "ABC 24 Horas — Notícias do Grande ABC" : "InvesteBTC — Criptomoedas, mercados e investimentos" },
      { name: "description", content: loaderData === "abc24horas" ? "Notícias do Grande ABC, Ribeirão Pires, Rio Grande da Serra e região." : "Informação para decisões que movem o seu patrimônio. Criptomoedas, mercados, economia e tecnologia." },
      { property: "og:site_name", content: loaderData === "abc24horas" ? "ABC 24 Horas" : "Investe BTC" },
      { property: "og:locale", content: "pt_BR" },
      { name: "twitter:card", content: "summary_large_image" },
      { property:"og:image",content:previewBrand(loaderData === "abc24horas").image },
      { property:"og:image:secure_url",content:previewBrand(loaderData === "abc24horas").image },
      { property:"og:image:alt",content:previewBrand(loaderData === "abc24horas").name },
      { name:"twitter:image",content:previewBrand(loaderData === "abc24horas").image },
      { name:"twitter:image:alt",content:previewBrand(loaderData === "abc24horas").name },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: loaderData === "abc24horas" ? "image/svg+xml" : "image/png", href: loaderData === "abc24horas" ? "/abc24-favicon.svg" : "/favicon-investebtc.png" },
      { rel: "apple-touch-icon", sizes: "96x96", href: "/favicon-investebtc.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Archivo:wght@500;700;800;900&family=Public+Sans:wght@400;500;600;700&family=Source+Serif+4:ital,wght@0,400;0,600;1,400&display=swap" },
    ],
    scripts: loaderData === "abc24horas" ? [
      {
        children:
          "if(!location.pathname.startsWith('/admin')&&!location.pathname.startsWith('/auth')){var gaId=location.hostname==='abc24horas.investebtc.com.br'?'G-B2J3XMG9ZG':'G-7RZNCMRGNK';window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};window.gtag('js',new Date());var gaConfig=location.search.includes('ga_debug=1')?{debug_mode:true}:{};window.gtag('config',gaId,gaConfig);var gaScript=document.createElement('script');gaScript.async=true;gaScript.src='https://www.googletagmanager.com/gtag/js?id='+gaId;document.head.appendChild(gaScript);addEventListener('load',function(){setTimeout(function(){var adScript=document.createElement('script');adScript.async=true;adScript.crossOrigin='anonymous';adScript.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7192404808117122';document.head.appendChild(adScript)},1500)},{once:true})}",
      },
    ] : [],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head><HeadContent /></head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const bare = path.startsWith("/admin") || path.startsWith("/auth");
  const abc = Route.useLoaderData() === "abc24horas";

  return (
    <QueryClientProvider client={queryClient}>
      {abc ? <GoogleAnalytics enabled={!bare} path={path} /> : <ConsentManager enabled={!bare} path={path} />}
      {bare ? <Outlet /> : (
        <div className={abc ? "abc-portal flex min-h-screen flex-col" : "investe-portal flex min-h-screen flex-col"}>
          {abc ? <AbcHeader /> : <Header />}
          <main className="flex-1"><Outlet /></main>
          {abc ? <AbcFooter /> : <Footer />}
        </div>
      )}
      {!abc && !bare && <PublicInteractions />}
      <Toaster richColors position="top-center" />
    </QueryClientProvider>
  );
}

const GA_MEASUREMENT_ID = "G-7RZNCMRGNK";

function GoogleAnalytics({ enabled, path }: { enabled: boolean; path: string }) {
  const initialPath = useRef(path);
  useEffect(() => {
    // The initial page view is sent by the server-rendered bootstrap above.
    // Only subsequent SPA navigation needs an explicit event.
    if (!enabled || path === initialPath.current) return;
    const analytics = window as typeof window & {
      gtag?: (...args: unknown[]) => void;
    };
    analytics.gtag?.("event", "page_view", {
      page_location: window.location.href,
      page_path: `${path}${window.location.search}`,
      send_to: window.location.hostname === "abc24horas.investebtc.com.br" ? "G-B2J3XMG9ZG" : GA_MEASUREMENT_ID,
    });
  }, [enabled, path]);

  return null;
}


