import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { Link2 } from "lucide-react";
import { toast } from "sonner";
import { getPost } from "@/lib/public.functions";
import { registerPostView } from "@/lib/public.actions";
import { useAnalyticsConsent } from "@/lib/cookie-consent";
import { PostCard, TagBadge } from "@/components/site/PostCard";
import { BannerSlot } from "@/components/site/BannerSlot";
import { SocialIcon } from "@/components/site/SocialIcon";
import { absoluteUrl, formatDateTime, youtubeEmbed, isVideoFile, responsiveMediaUrl, WEEKLY_CRYPTO_TAG } from "@/lib/format";
import { previewImage } from "@/lib/social-preview";

const firstContentImage = (content: string) => {
  const source = /<img\b[^>]*\bsrc\s*=\s*(["'])(.*?)\1/i.exec(content)?.[2]?.trim();
  return source && !/^(data:|blob:)/i.test(source) ? source : null;
};

const absoluteImage = (source: string | null | undefined, updatedAt?: string | null) => {
  const image = source && !/^(data:|blob:)/i.test(source) ? source : "/investbtc-logo.png";
  const url = new URL(absoluteUrl(image));
  // R2 media is served through a stable same-origin URL, so a version key is
  // safe here. External/signed media is intentionally left untouched.
  if (image.startsWith("/api/media?") && updatedAt) url.searchParams.set("v", updatedAt);
  return url.toString();
};

const schemaDate = (value: string | null | undefined) => {
  if (!value) return undefined;
  if (/^\d{4}-\d{2}-\d{2}T/.test(value) && !Number.isNaN(new Date(value).getTime())) return new Date(value).toISOString();
  return /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : undefined;
};

const articleSources = (value: unknown) => {
  try {
    const parsed = JSON.parse(String(value ?? "[]"));
    return Array.isArray(parsed)
      ? parsed.filter((source): source is { name: string; url?: string } =>
          Boolean(source && typeof source.name === "string" && source.name.trim()),
        )
      : [];
  } catch {
    return [] as Array<{ name: string; url?: string }>;
  }
};

export const Route = createFileRoute("/noticias/$slug")({
  loader: async ({ params }) => {
    const r = await getPost({ data: { slug: params.slug } });
    if (!r.post && r.redirectTo) throw redirect({ to: "/noticias/$slug", params: { slug: r.redirectTo }, statusCode: 301 });
    if (!r.post) throw notFound();
    return r;
  },
  head: ({ loaderData }) => {
    const p = loaderData?.post;
    if (!p) return { meta: [{ title: "Notícia não encontrada — InvesteBTC" }, { name: "robots", content: "noindex" }] };
    const abc = p.editorial_portal === "abc24horas";
    const site = abc ? "ABC 24 Horas" : "InvesteBTC";
    const base = abc ? "https://abc24horas.investebtc.com.br" : "https://investebtc.com.br";
    const socialTitle = p.seo_title || p.title;
    const title = `${socialTitle} — ${site}`;
    const desc = p.seo_description || p.excerpt || p.subtitle || p.title;
    const canonical = `${base}/noticias/${encodeURIComponent(p.slug)}`;
    const sourceImage = p.cover_url || firstContentImage(p.content);
    const image = previewImage(sourceImage,abc,p.updated_at);
    const imageAlt = p.cover_caption || p.title;
    const sources = articleSources(p.sources_json);
    const meta: Array<Record<string, string>> = [
      { title },
      { name: "description", content: desc },
      { property: "og:title", content: socialTitle },
      { property: "og:description", content: desc },
      { property: "og:type", content: "article" },
      { property: "og:site_name", content: site },
      { property: "og:url", content: canonical },
      { property: "article:published_time", content: p.published_at ?? "" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: socialTitle },
      { name: "twitter:description", content: desc },
    ];
    meta.push(
      { property: "og:image", content: image },
      { property: "og:image:secure_url", content: image },
      { property: "og:image:alt", content: imageAlt },
      { name: "twitter:image", content: image },
      { name: "twitter:image:alt", content: imageAlt },
    );
    return {
      meta,
      links: [{ rel: "canonical", href: canonical }],
      scripts: [{
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org", "@type": "NewsArticle", headline: socialTitle.replace(/\s+/g, " ").trim(), description: desc,
          datePublished: schemaDate(p.published_at), dateModified: schemaDate(p.updated_at), image: [image], url: canonical,
          mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
          author: { "@type": p.author === "Redação InvesteBTC" ? "Organization" : "Person", name: p.author },
          publisher: { "@type": "Organization", name: site, url: base, logo: { "@type": "ImageObject", url: `${base}/${abc ? "abc24horas-logo-transparent.png" : "investbtc-logo.png"}` } },
          ...(sources.some((source) => source.url) ? { isBasedOn: sources.filter((source) => source.url).map((source) => ({ "@type": "CreativeWork", name: source.name, url: source.url })) } : {}),
        }),
      }],
    };
  },
  component: Article,
});

function Article() {
  const allowStats = useAnalyticsConsent();
  const { post, related, latest } = Route.useLoaderData();
  const p = post!;
  const category = p.category as { name: string; slug: string } | null;
  const city = p.city as { name: string; slug: string } | null;
  const sources = articleSources(p.sources_json);
  const abcArticle = p.editorial_portal === "abc24horas";
  const withSignatureLinks = (html: string) => html.replace(/<p>\s*<a\b[^>]*>\s*Instagram de[^<]*<\/a>\s*<\/p>/gi, "").replace(/<img\b([^>]*?)\bsrc="\/api\/assinatura\?autor=([^"&]+)([^"]*)"([^>]*)>/gi, (_match, before, authorId, query, after) => {
    const image = `<img${before}src="/api/assinatura?autor=${authorId}${query}"${after}>`;
    const link = `/api/assinatura?autor=${authorId}&abrir=instagram`;
    return `<a class="article-signature-link" href="${link}" target="_blank" rel="noopener" aria-label="Ver Instagram do autor">${image}</a>`;
  });

  useEffect(() => {
    if (!allowStats) return;
    const key = `view:${p.id}`;
    const last = Number(sessionStorage.getItem(key) || 0);
    if (Date.now() - last < 30 * 60_000) return;
    sessionStorage.setItem(key, String(Date.now()));
    registerPostView({ data: { postId: p.id } });
  }, [p.id,allowStats]);

  const share = async (net: string) => {
    const url = window.location.href;
    const t = encodeURIComponent(p.title);
    const u = encodeURIComponent(url);
    if (net === "ig") {
      try {
        if (!navigator.share || !p.cover_url) throw new Error("Compartilhamento de imagem indisponível");
        const imageResponse = await fetch(p.cover_url);
        if (!imageResponse.ok) throw new Error("Não foi possível obter a imagem");
        const imageBlob = await imageResponse.blob();
        const mimeType = imageBlob.type.startsWith("image/") ? imageBlob.type : "image/jpeg";
        const extension = mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg";
        const name = `${p.slug || "investebtc"}.${extension}`;
        const image = new File([imageBlob], name, { type: mimeType });
        const shareData = { files: [image], title: p.title, text: p.title };
        if (!navigator.canShare?.({ files: [image] })) throw new Error("Este aparelho não compartilha imagens");
        await navigator.share(shareData);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        if (navigator.share) {
          try { await navigator.share({ title: p.title, text: p.title, url }); return; } catch (fallbackError) {
            if (fallbackError instanceof DOMException && fallbackError.name === "AbortError") return;
          }
        }
        await navigator.clipboard?.writeText(url);
        toast.success("Link copiado! Cole no seu story ou direct do Instagram.");
      }
      return;
    }
    if (net === "copy") { navigator.clipboard.writeText(url); toast.success("Link copiado"); return; }
    const map: Record<string, string> = {
      wa: `https://api.whatsapp.com/send?text=${t}%20${u}`,
      fb: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
      x: `https://twitter.com/intent/tweet?text=${t}&url=${u}`,
    };
    window.open(map[net], "_blank", "noopener");
  };

  // Split body to place the in-article banner after the 3rd paragraph.
  const parts = withSignatureLinks(p.content).split("</p>");
  const cut = parts.length > 4 ? 3 : parts.length;
  const first = parts.slice(0, cut).join("</p>") + (cut < parts.length ? "</p>" : "");
  const second = parts.slice(cut).join("</p>");

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <BannerSlot position="topo" />
      <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
        <article className="min-w-0">
          <div className="flex items-center gap-2">
            <TagBadge tag={p.tag} />
            {category && <Link to="/categoria/$slug" params={{ slug: category.slug }} className="kicker hover:underline">{category.name}</Link>}
            {city && <><span className="text-muted-foreground">·</span>{abcArticle ? <Link to="/cidades/$slug" params={{slug:city.slug.replace(/^abc24-/, "")}} className="kicker hover:underline">{city.name}</Link> : <Link to="/mercado/$slug" params={{slug:city.slug}} className="kicker hover:underline">{city.name}</Link>}</>}
          </div>
          {p.tag === WEEKLY_CRYPTO_TAG && <Link to="/analises/cripto-semanal" className="mt-3 inline-block text-sm font-bold text-accent hover:underline">Ver todas as análises semanais de Bitcoin e Ethereum →</Link>}
          <h1 className="headline mt-3 text-3xl text-navy md:text-5xl">{p.title}</h1>
          {p.subtitle && <p className="mt-3 text-lg text-muted-foreground md:text-xl">{p.subtitle}</p>}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-y py-3 text-sm">
            <div>
              <strong className="text-navy">{p.author}</strong>
              <div className="text-xs text-muted-foreground">
                Publicado em {formatDateTime(p.published_at)}
                {p.updated_at && p.published_at && new Date(p.updated_at).getTime() - new Date(p.published_at).getTime() > 10 * 60_000 && <> · Atualizado em {formatDateTime(p.updated_at)}</>}
              </div>
            </div>
            <ShareBar onShare={share} />
          </div>
          {(youtubeEmbed(p.cover_video_url) || isVideoFile(p.cover_video_url) || p.cover_url) && (
            <figure className="mt-6">
              {youtubeEmbed(p.cover_video_url)
                ? <div className="aspect-video w-full"><iframe src={youtubeEmbed(p.cover_video_url)!} title={p.title} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /></div>
                : isVideoFile(p.cover_video_url)
                  ? <video src={p.cover_video_url!} controls playsInline preload="metadata" poster={p.cover_url ?? undefined} className="w-full" />
                  : <img src={responsiveMediaUrl(p.cover_url, 1200)} srcSet={[640, 960, 1200, 1600].map((width) => `${responsiveMediaUrl(p.cover_url, width)} ${width}w`).join(", ")} sizes="(min-width: 1280px) 860px, 100vw" width="1200" height="675" fetchPriority="high" alt={p.cover_caption || p.title} className="w-full" />}
              {(p.cover_caption || p.cover_credit) && (
                <figcaption className="mt-2 text-sm text-muted-foreground">{p.cover_caption}{p.cover_credit && <span className="ml-1 text-xs uppercase">· Foto: {p.cover_credit}</span>}</figcaption>
              )}
            </figure>
          )}
          <div className="article-body mt-8" dangerouslySetInnerHTML={{ __html: first }} />
          {second && <><BannerSlot position="materia-meio" /><div className="article-body" dangerouslySetInnerHTML={{ __html: second }} /></>}
          {sources.length > 0 && <section className="mt-8 border-t pt-4"><h2 className="font-display text-lg font-bold text-navy">Fontes</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{sources.map((source, index) => <li key={`${source.name}-${index}`}>{source.url ? <a href={source.url} target="_blank" rel="noopener nofollow" className="text-primary underline underline-offset-2">{source.name}</a> : source.name}</li>)}</ul></section>}
          <div className="mt-8 flex items-center gap-3 border-t pt-4 text-sm"><span className="font-display font-bold text-navy">Compartilhe:</span><ShareBar onShare={share} /></div>
          <BannerSlot position="materia-final" />
          {related.length > 0 && (
            <section className="mt-10">
              <h2 className="section-title">{category ? `Mais em ${category.name}` : "Leia também"}</h2>
              <div className="mt-5 grid gap-6 sm:grid-cols-3">{related.slice(0, 6).map((r) => <PostCard key={r.id} post={r} />)}</div>
            </section>
          )}
        </article>
        <aside className="space-y-7">
          <div className="lg:sticky lg:top-4">
            <BannerSlot position="lateral" />
            {related.length > 0 && <section className="mt-6"><h2 className="section-title">{category ? `Mais em ${category.name}` : "Relacionadas"}</h2>{related.slice(0, 5).map((r) => <PostCard key={r.id} post={r} variant="compact" />)}</section>}
            {latest.length > 0 && <section className="mt-7"><h2 className="section-title">Últimas notícias</h2>{latest.slice(0, 5).map((r) => <PostCard key={r.id} post={r} variant="compact" />)}</section>}
          </div>
        </aside>
      </div>
    </div>
  );
}

function ShareBar({ onShare }: { onShare: (n: string) => void }) {
  const btn = "flex h-9 w-9 items-center justify-center rounded-sm text-navy-foreground";
  return (
    <div className="flex gap-2">
      <button aria-label="Compartilhar no WhatsApp" title="WhatsApp" onClick={() => onShare("wa")} className={`${btn} bg-[#25d366]`}><SocialIcon platform="whatsapp" className="h-4 w-4" /></button>
      <button aria-label="Compartilhar no Facebook" title="Facebook" onClick={() => onShare("fb")} className={`${btn} bg-[#1877f2]`}><SocialIcon platform="facebook" className="h-4 w-4" /></button>
      <button aria-label="Compartilhar no Instagram" title="Instagram" onClick={() => onShare("ig")} className={`${btn} bg-gradient-to-br from-[#833ab4] via-[#fd1d1d] to-[#fcb045]`}><SocialIcon platform="instagram" className="h-4 w-4" /></button>
      <button aria-label="Compartilhar no X" title="X" onClick={() => onShare("x")} className={`${btn} bg-black`}><SocialIcon platform="x" className="h-4 w-4" /></button>
      <button aria-label="Copiar link" title="Copiar link" onClick={() => onShare("copy")} className={`${btn} bg-muted text-navy`}><Link2 className="h-4 w-4" /></button>
    </div>
  );
}

