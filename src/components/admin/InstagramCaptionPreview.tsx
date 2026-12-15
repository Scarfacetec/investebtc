import { useMemo } from "react";
import { instagramCaption, type InstagramCaptionSource } from "@/lib/instagram-caption";

export function InstagramCaptionPreview({post}: {post: InstagramCaptionSource}) {
  const {title, excerpt, content, slug, category_name, tag} = post;
  const caption = useMemo(() => instagramCaption({title, excerpt, content, slug, category_name, tag}), [title, excerpt, content, slug, category_name, tag]);
  return <details className="mt-3 rounded border p-3 text-sm">
    <summary className="cursor-pointer font-medium">Prévia da legenda do Instagram</summary>
    <p className="my-2 text-xs text-muted-foreground">Título, resumo e cinco hashtags relacionados à matéria. Formatação automática por regras, sem IA.</p>
    <textarea aria-label="Legenda automática do Instagram" readOnly value={caption} rows={8} className="w-full resize-y rounded border bg-background p-2 text-xs leading-relaxed" />
    <p className="mt-1 text-right text-xs text-muted-foreground">{caption.length}/2200 caracteres</p>
  </details>;
}
