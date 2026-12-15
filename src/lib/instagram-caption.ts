export type InstagramCaptionSource = {
  title: string;
  excerpt: string | null;
  content: string;
  slug: string;
  category_name: string | null;
  tag: string | null;
};

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const decodeHtml = (value: string) => value
  .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"')
  .replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
  .replace(/&#(x[\da-f]+|\d+);/gi, (match, code: string) => {
    const point = code[0].toLowerCase() === "x" ? parseInt(code.slice(1), 16) : Number(code);
    return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : match;
  });

export const plainArticleText = (value: string) => decodeHtml(value
  .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
  .replace(/<\/?(?:p|div|h[1-6]|li|blockquote|br)\b[^>]*>/gi, "\n")
  .replace(/<[^>]+>/g, " "))
  .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n")
  .replace(/[ \t]{2,}/g, " ").trim();

function cleanText(value: string) {
  return plainArticleText(value)
    .replace(/https?:\/\/[^\s]+/gi, "")
    .replace(/(^|\s)#[\p{L}\p{N}_]+/gu, "$1")
    .split(/\n+/).map(line => line.trim())
    .filter(line => line && !/^(?:ver\s+)?instagram\s+(?:de\s|do autor|da autora)/i.test(line)
      && !/^(?:leia (?:a )?mat[eé]ria completa|mat[eé]ria completa|fonte)\s*:?\s*$/i.test(line))
    .join("\n\n").trim();
}

const signals: Array<[RegExp, string]> = [
  [/\bbitcoin\b|\bbtc\b/, "Bitcoin"], [/\bethereum\b|\beth\b/, "Ethereum"],
  [/criptomoeda|criptoativo|altcoin/, "Criptomoedas"], [/blockchain/, "Blockchain"],
  [/\bxrp\b|\bripple\b/, "XRP"], [/\bsolana\b/, "Solana"], [/\bdogecoin\b|\bdoge\b/, "Dogecoin"],
  [/stablecoin|\busdt\b|\busdc\b/, "Stablecoins"], [/\betfs?\b/, "ETF"],
  [/\btrump\b/, "Trump"], [/\blula\b/, "Lula"], [/\bb3\b/, "B3"],
  [/\bnvidia\b|\bnvda\b/, "Nvidia"], [/\bpetrobras\b|\bpetr[34]\b/, "Petrobras"],
  [/\bouro\b/, "Ouro"],
  [/banco do brasil/, "BancoDoBrasil"], [/\bcaixa\b/, "CaixaEconomica"], [/\bnubank\b/, "Nubank"],
  [/cart(?:ao|oes) (?:de )?credito/, "CartaoDeCredito"], [/dinheiro esquecido|valores a receber/, "DinheiroEsquecido"],
  [/banco central|\bbacen\b/, "BancoCentral"], [/\bpix\b/, "Pix"], [/credito|emprestimo|financiamento/, "Credito"],
  [/financas pessoais|orcamento|endivid|divida|economizar/, "FinancasPessoais"],
  [/\bdolar\b|cambio/, "Dolar"], [/ibovespa|bovespa/, "Ibovespa"],
  [/acoes|bolsa de valores|mercado acion/, "MercadoDeAcoes"],
  [/tesouro direto/, "TesouroDireto"], [/renda fixa|tesouro direto|\bcdb\b/, "RendaFixa"],
  [/juros|selic|copom|\bfed\b|\bfomc\b/, "Juros"], [/inflacao|\bipca\b/, "Inflacao"],
  [/imposto de renda|\birpf\b/, "ImpostoDeRenda"], [/\binss\b|aposentador|previdencia/, "Previdencia"],
  [/golpe|fraude|hack|ciberseguranca|autocustodia/, "SegurancaDigital"],
  [/inteligencia artificial|\bia\b/, "InteligenciaArtificial"], [/tecnologia/, "Tecnologia"],
  [/petroleo|commodit/, "Commodities"], [/emprego|vaga de trabalho|contratacao/, "Empregos"],
  [/economia|economico/, "Economia"], [/investimento|investidor/, "Investimentos"],
];

const topicEmojis: Record<string, string> = {
  Bitcoin: "🪙", Ethereum: "🪙", Criptomoedas: "🪙", XRP: "🪙", Solana: "🪙", Dogecoin: "🪙", Stablecoins: "🪙", Ouro: "🪙",
  BancoDoBrasil: "🏦", CaixaEconomica: "🏦", Nubank: "🏦", BancoCentral: "🏦",
  CartaoDeCredito: "💳", Credito: "💳", DinheiroEsquecido: "💰", FinancasPessoais: "💰", Dolar: "💵",
  ETF: "📊", Ibovespa: "📊", B3: "📊", MercadoDeAcoes: "📊", RendaFixa: "📊", TesouroDireto: "📊", Investimentos: "📊", Juros: "📊", Inflacao: "📊", Economia: "📊",
  SegurancaDigital: "🔒", InteligenciaArtificial: "🤖", Tecnologia: "💻", Nvidia: "💻",
  Empregos: "💼", ImpostoDeRenda: "🧾", Previdencia: "🧾", Lula: "🏛️", Trump: "🏛️",
};

function taxonomyHashtag(value: string | null) {
  if (!value || /^(urgente|ao vivo|destaque|exclusivo|real|geral|noticias)$/i.test(value.trim())) return null;
  const words = normalize(value).split(/[^a-z0-9]+/).filter(Boolean);
  const tag = words.map(word => word[0].toUpperCase() + word.slice(1)).join("").slice(0, 40);
  return tag.length >= 3 ? tag : null;
}

/** Topic scores favor the title and summary over incidental body mentions.
 * This is a fixed dictionary and taxonomy lookup: no AI or external requests. */
export function instagramHashtags(post: InstagramCaptionSource) {
  const sources: Array<[string, number]> = [
    [post.title, 12], [post.excerpt ?? "", 6],
    [post.category_name ?? "", 4], [post.tag ?? "", 4],
    [cleanText(post.content).slice(0, 12_000), 1],
  ].map(([text, weight]): [string, number] => [normalize(String(text)), Number(weight)]);
  const candidates = new Map<string, {tag: string; score: number; order: number}>();
  const add = (tag: string, score: number, order: number) => {
    const key = tag.toLowerCase();
    if (key === "investebtc") return;
    const previous = candidates.get(key);
    if (!previous || previous.score < score) candidates.set(key, {tag, score, order});
  };
  signals.forEach(([pattern, tag], order) => {
    const score = sources.reduce((total, [text, weight]) => total + (pattern.test(text) ? weight : 0), 0);
    if (score) add(tag, score, order);
  });
  for (const value of [post.category_name, post.tag]) {
    const tag = taxonomyHashtag(value);
    if (tag) add(tag, 4, signals.length);
  }
  // Neutral fallbacks do not invent a crypto/investment topic for unrelated news.
  ["Noticias", "Atualidades", "Informacao", "PortalDeNoticias"].forEach((tag, order) => add(tag, 0, signals.length + order + 1));
  return [...[...candidates.values()].sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, 4).map(item => `#${item.tag}`), "#InvesteBTC"];
}

const sentences = (value: string) => value.split(/\n+|(?<=[.!?…])\s+(?=[\p{Lu}\d“"])/u).map(s => s.trim()).filter(Boolean);

function shorten(value: string, limit: number) {
  if (limit <= 0) return "";
  if (value.length <= limit) return value;
  if (limit === 1) return "…";
  const prefix = value.slice(0, limit - 1).replace(/[\uD800-\uDBFF]$/, "");
  const ends = [...prefix.matchAll(/[.!?…](?=\s|$)/g)];
  const boundary = ends.at(-1)?.index;
  if (boundary !== undefined && boundary >= limit * 0.5) return prefix.slice(0, boundary + 1);
  const space = prefix.lastIndexOf(" ");
  return `${(space > 0 ? prefix.slice(0, space) : prefix).trimEnd()}…`;
}

export function instagramCaption(post: InstagramCaptionSource) {
  const hashtags = instagramHashtags(post);
  const footer = `👉 Leia a matéria completa no site. Link na bio.\n\n${hashtags.join(" ")}`;
  const originalTitle = plainArticleText(post.title).replace(/\s+/g, " ");
  const decoratedTitle = originalTitle && !/\p{Extended_Pictographic}/u.test(originalTitle)
    ? `${topicEmojis[hashtags[0].slice(1)] ?? "📰"} ${originalTitle}` : originalTitle;
  const title = shorten(decoratedTitle, Math.max(0, Math.min(300, 2200 - footer.length - 2)));
  const source = cleanText(post.excerpt ?? "") || cleanText(post.content);
  const paragraphs: string[] = [];
  const seen = new Set([normalize(originalTitle)]);
  for (const sentence of sentences(source.slice(0, 12_000))) {
    const key = normalize(sentence);
    if (seen.has(key)) continue;
    seen.add(key);
    const last = paragraphs.at(-1);
    if (last && last.length + sentence.length < 260) paragraphs[paragraphs.length - 1] += ` ${sentence}`;
    else if (paragraphs.length < 3) paragraphs.push(sentence);
    else break;
  }
  const body = shorten(paragraphs.join("\n\n"), Math.max(0, Math.min(900, 2200 - title.length - footer.length - 4)));
  return [title, body, footer].filter(Boolean).join("\n\n");
}
