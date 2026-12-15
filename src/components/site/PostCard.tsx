import { Link } from "@tanstack/react-router";
import type { CardPost } from "@/lib/public.functions";
import { formatDateTime } from "@/lib/format";
import { responsiveMediaUrl } from "@/lib/format";
import { cn } from "@/lib/utils";

export function TagBadge({ tag }: { tag?: string | null }) {
  if (!tag) return null;
  return <span className="inline-block bg-accent px-1.5 py-0.5 font-display text-[0.65rem] font-black uppercase tracking-wider text-accent-foreground">{tag}</span>;
}

const cardSrcSet = (src: string) => [320, 480, 640, 768, 960, 1200, 1600].map((width) => `${responsiveMediaUrl(src, width)} ${width}w`).join(", ");

export function Thumb({ src, alt, className, sizes = "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw", priority = false }: { src?: string | null; alt: string; className?: string; sizes?: string; priority?: boolean }) {
  if (!src) return <div className={cn("flex items-center justify-center bg-navy font-display text-xs font-black uppercase tracking-widest text-navy-foreground/40", className)}>InvesteBTC</div>;
  const canResize = src.startsWith("/api/media?") || src.startsWith("https://investebtc.com.br/api/media?");
  return <img src={canResize ? responsiveMediaUrl(src, 960) : src} srcSet={canResize ? cardSrcSet(src) : undefined} sizes={canResize ? sizes : undefined} alt={alt} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} decoding="async" className={cn("object-cover", className)} />;
}

export function Kicker({ post }: { post: CardPost }) {
  const label = post.city?.name ?? post.category?.name;
  return (
    <div className="flex items-center gap-2">
      <TagBadge tag={post.tag} />
      {label && <span className="kicker">{label}</span>}
    </div>
  );
}

export function PostCard({ post, variant = "default" }: { post: CardPost; variant?: "default" | "row" | "compact" }) {
  const link = { to: "/noticias/$slug" as const, params: { slug: post.slug } };
  if (variant === "row") {
    return (
      <article className="group grid grid-cols-[120px_1fr] gap-4 border-b py-4 sm:grid-cols-[220px_1fr]">
        <Link {...link} className="block aspect-[4/3] overflow-hidden"><Thumb src={post.cover_url} alt={post.title} className="h-full w-full transition-transform duration-500 group-hover:scale-105" /></Link>
        <div className="min-w-0">
          <Kicker post={post} />
          <Link {...link}><h3 className="headline mt-1 text-lg text-navy group-hover:text-primary sm:text-xl">{post.title}</h3></Link>
          {post.excerpt && <p className="mt-1 hidden text-sm text-muted-foreground sm:line-clamp-2">{post.excerpt}</p>}
          <time className="mt-2 block text-xs text-muted-foreground">{formatDateTime(post.published_at)}</time>
        </div>
      </article>
    );
  }
  if (variant === "compact") {
    return (
      <article className="group border-b py-3 last:border-0">
        <Kicker post={post} />
        <Link {...link}><h3 className="headline mt-1 text-base text-navy group-hover:text-primary">{post.title}</h3></Link>
      </article>
    );
  }
  return (
    <article className="group">
      <Link {...link} className="block aspect-[16/10] overflow-hidden"><Thumb src={post.cover_url} alt={post.title} className="h-full w-full transition-transform duration-500 group-hover:scale-105" /></Link>
      <div className="mt-3"><Kicker post={post} /></div>
      <Link {...link}><h3 className="headline mt-1 text-lg text-navy group-hover:text-primary">{post.title}</h3></Link>
      <time className="mt-1 block text-xs text-muted-foreground">{formatDateTime(post.published_at)}</time>
    </article>
  );
}
