const TZ = "America/Sao_Paulo";

export function formatDateTime(iso?: string | null) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(new Date(iso)).replace(",", " às");
}

export function formatLongDate(d = new Date()) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
}

export function slugify(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90);
}

/** URL editorial: mantém apenas termos relevantes e remove palavras de ligação. */
export function keywordSlug(s: string) {
  const ignored = new Set(["a", "ao", "aos", "as", "da", "das", "de", "do", "dos", "e", "em", "na", "nas", "no", "nos", "o", "os", "ou", "para", "por", "que", "se", "sobre", "um", "uma", "hoje", "com", "como", "apos", "até", "entre", "mais"]);
  const words = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return words.filter((word) => !ignored.has(word) && word.length > 1).join("-").slice(0, 90) || slugify(s);
}

/** Endereço público e canônico utilizado por buscadores e prévias sociais. */
export const SITE_URL = "https://investebtc.com.br";
export const absoluteUrl = (path = "/") => path.startsWith("http") ? path : `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

/**
 * Requests a responsive rendition only for the portal's own R2 media route.
 * External and signed image URLs are deliberately left untouched.
 */
export function responsiveMediaUrl(source: string | null | undefined, width: number) {
  if (!source || !Number.isFinite(width)) return source ?? "";
  const url = new URL(source, SITE_URL);
  if (url.origin !== SITE_URL || url.pathname !== "/api/media") return source;
  url.searchParams.set("w", String(Math.max(160, Math.min(1920, Math.round(width)))));
  return source.startsWith("http") ? url.toString() : `${url.pathname}${url.search}`;
}

/** Converts a datetime-local input value (São Paulo time) to ISO and back. */
export function toLocalInput(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const p = new Intl.DateTimeFormat("sv-SE", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(d);
  return p.replace(" ", "T");
}
export function fromLocalInput(v: string) {
  if (!v) return null;
  return new Date(v + ":00-03:00").toISOString();
}

export const SITE = {
  name: "InvesteBTC",
  slogan: "Informação para decisões que movem o seu patrimônio.",
  instagram: "https://www.instagram.com/investebtcnews/",
  instagramHandle: "@investebtcnews",
  whatsapp: "https://wa.me/5511958524242",
  whatsappLabel: "(11) 95852-4242",
};

export function whatsappUrl(message: string) { return `${SITE.whatsapp}?text=${encodeURIComponent(message)}`; }

export const BANNER_POSITIONS = [
  { value: "topo", label: "Topo do portal" },
  { value: "abaixo-manchetes", label: "Abaixo das manchetes" },
  { value: "entre-noticias", label: "Entre as notícias" },
  { value: "lateral", label: "Barra lateral" },
  { value: "materia-meio", label: "Dentro da matéria" },
  { value: "materia-final", label: "Final da matéria" },
  { value: "rodape", label: "Rodapé" },
] as const;

export const WEEKLY_CRYPTO_TAG = "ANÁLISE SEMANAL CRIPTO";
export const TAGS = ["URGENTE", "AO VIVO", "DESTAQUE", "EXCLUSIVO", WEEKLY_CRYPTO_TAG];

export function statusLabel(status: string, published_at: string | null) {
  if (status === "draft") return { l: "Rascunho", v: "secondary" as const };
  if (published_at && new Date(published_at) > new Date()) return { l: "Agendada", v: "outline" as const };
  return { l: "Publicada", v: "default" as const };
}


/** Turns a YouTube link into an embeddable URL (null if not recognized). */
export function youtubeEmbed(url?: string | null) {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}

/** True when the URL points to an uploaded video file (mp4/webm/mov), not a YouTube link. */
export function isVideoFile(url?: string | null) {
  if (!url) return false;
  return /\.(mp4|webm|mov)(\?|#|$)/i.test(url);
}
