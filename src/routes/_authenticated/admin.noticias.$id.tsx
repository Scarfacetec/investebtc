import { youtubeEmbed, isVideoFile } from "@/lib/format";
import { PortalSelect, useAdminPortal } from "@/components/admin/PortalSelect";
import { VideoField } from "@/components/admin/VideoField";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Eye } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { RichEditor } from "@/components/admin/RichEditor";
import { ImageField } from "@/components/admin/ImageField";
import { InstagramCaptionPreview } from "@/components/admin/InstagramCaptionPreview";
import { prepareInstagramImage, watermarkExistingCover } from "@/lib/upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { fromLocalInput, keywordSlug, TAGS, toLocalInput, formatDateTime, WEEKLY_CRYPTO_TAG } from "@/lib/format";
import {
  getAdminContentMeta,
  getAdminPostDetail,
  getAdminTitleMatches,
  getAdminPostSocialPublications,
  getMyAuthorProfile,
  republishAdminPostSocialPublication,
  processAdminPostSocialQueue,
  getSignatureAuthors,
  saveAdminPost,
} from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/noticias/$id")({ component: Editor });

type Form = {
  title: string;
  subtitle: string;
  slug: string;
  excerpt: string;
  content: string;
  cover_url: string | null;
  instagram_image_url: string | null;
  cover_video_url: string;
  cover_credit: string;
  cover_caption: string;
  author: string;
  category_id: string;
  city_id: string;
  tag: string;
  sources: Array<{ name: string; url: string }>;
  seo_title: string;
  seo_description: string;
  featured: boolean;
  published_at: string;
  status: string;
  social_platforms: Array<"facebook" | "instagram" | "x">;
};
const empty: Form = {
  title: "",
  subtitle: "",
  slug: "",
  excerpt: "",
  content: "",
  cover_url: null,
  instagram_image_url: null,
  cover_video_url: "",
  cover_credit: "",
  cover_caption: "",
  author: "Redação InvesteBTC",
  category_id: "",
  city_id: "",
  tag: "",
  sources: [],
  seo_title: "",
  seo_description: "",
  featured: false,
  published_at: "",
  status: "draft",
  social_platforms: [],
};

function Editor() {
  const { id } = Route.useParams();
  const {user}=Route.useRouteContext();
  const {portal,setPortal}=useAdminPortal(user);
  const isNew = id === "nova";
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [f, setF] = useState<Form>(empty);
  const [slugTouched, setSlugTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [featuredPos, setFeaturedPos] = useState<number | null>(null);
  const [signatureAuthorId, setSignatureAuthorId] = useState("");
  const [retryingPlatform, setRetryingPlatform] = useState<"facebook" | "instagram" | "x" | null>(null);

  const { data: meta } = useQuery({
    queryKey: ["admin-meta",portal],
    queryFn: () => getAdminContentMeta({data:{portal}}),
  });
  const abcEditor = portal === "abc24horas";
  const { data: post } = useQuery({
    queryKey: ["admin-post", id],
    enabled: !isNew,
    queryFn: () => getAdminPostDetail({ data: { id } }),
  });
  useEffect(()=>{if (post?.portal && post.portal!==portal) setPortal(post.portal as "abc24horas"|"investebtc");},[post?.portal]);
  const { data: duplicateTitles = [] } = useQuery({
    queryKey: ["admin-title-matches", id, f.title.trim().toLowerCase()],
    enabled: f.title.trim().length >= 5,
    queryFn: () => getAdminTitleMatches({ data: { title: f.title, excludeId: isNew ? undefined : id } }),
    staleTime: 30_000,
  });
  const { data: socialPublications = [] } = useQuery({
    queryKey: ["admin-post-social", id],
    enabled: !isNew,
    queryFn: () => getAdminPostSocialPublications({ data: { id } }),
    staleTime: 30_000,
    refetchInterval: query => query.state.data?.some(item => item.status === "queued") ? 15_000 : false,
    refetchIntervalInBackground: false,
  });
  useEffect(() => {
    if (!socialPublications.length) return;
    setF((current) =>
      current.social_platforms.length
        ? current
        : { ...current, social_platforms: socialPublications.map((item) => item.platform) },
    );
  }, [socialPublications]);
  const { data: myAuthor } = useQuery({
    queryKey: ["my-author-profile"],
    queryFn: () => getMyAuthorProfile(),
  });
  const { data: signatureAuthors = [] } = useQuery({
    queryKey: ["signature-authors"],
    queryFn: () => getSignatureAuthors(),
  });
  useEffect(() => {
    if (!signatureAuthorId && myAuthor?.id) setSignatureAuthorId(myAuthor.id);
  }, [myAuthor, signatureAuthorId]);
  useEffect(() => {
    if (!post) return;
    setSlugTouched(true);
    setFeaturedPos(post.featured_position);
    setF({
      title: post.title,
      subtitle: post.subtitle ?? "",
      slug: post.slug,
      excerpt: post.excerpt ?? "",
      content: post.content,
      cover_url: post.cover_url,
      instagram_image_url: post.instagram_image_url ?? null,
      cover_video_url: post.cover_video_url ?? "",
      cover_credit: post.cover_credit ?? "",
      cover_caption: post.cover_caption ?? "",
      author: post.author,
      category_id: post.category_id ?? "",
      city_id: post.city_id ?? "",
      tag: post.tag ?? "",
      sources: (() => {
        try {
          const parsed = JSON.parse(String(post.sources_json ?? "[]"));
          return Array.isArray(parsed)
            ? parsed
                .filter((item) => item && typeof item.name === "string")
                .map((item) => ({
                  name: item.name,
                  url: typeof item.url === "string" ? item.url : "",
                }))
            : [];
        } catch {
          return [];
        }
      })(),
      seo_title: post.seo_title ?? "",
      seo_description: post.seo_description ?? "",
      featured: post.featured_position != null,
      published_at: toLocalInput(post.published_at),
      status: post.status,
      social_platforms: [],
    });
  }, [post]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const insertSignature = () => {
    const author = signatureAuthors.find((item) => item.id === signatureAuthorId) ?? myAuthor;
    if (!author?.id || !author.instagram_url)
      return toast.error(
        "Este autor precisa ter um Instagram cadastrado antes de inserir a assinatura.",
      );
    const card = `<p><img src="/api/assinatura?autor=${author.id}" alt="${author.display_name || "Autor"}" /></p><p><a href="${author.instagram_url}" target="_blank" rel="noopener">Instagram de ${author.display_name || "autor"}</a></p>`;
    set("content", `${f.content}${card}`);
    toast.success("Assinatura inserida no fim da publicação.");
  };
  const retrySocial = async (platform: "facebook" | "instagram" | "x", queuedOnly = false) => {
    if (isNew) return;
    setRetryingPlatform(platform);
    try {
      if (queuedOnly) {
        await processAdminPostSocialQueue({data: {id}});
      } else {
        const instagramImageUrl = platform === "instagram"
          ? await prepareInstagramImage(post?.instagram_image_url || post?.cover_url || null)
          : undefined;
        await republishAdminPostSocialPublication({ data: { id, platform, instagramImageUrl } });
      }
      toast.success(`Novo envio para ${platform === "x" ? "X" : platform[0].toUpperCase() + platform.slice(1)} solicitado.`);
      await qc.invalidateQueries({ queryKey: ["admin-post-social", id] });
      await qc.invalidateQueries({ queryKey: ["admin-posts"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível reenviar.");
    } finally {
      setRetryingPlatform(null);
    }
  };

  const save = async (mode: "draft" | "publish" | "schedule") => {
    if (f.title.trim().length < 5) return toast.error("Informe um título.");
    const slug = keywordSlug(f.slug || f.title);
    if (!slug) return toast.error("Slug inválido.");
    let published_at: string | null = fromLocalInput(f.published_at);
    let status: "draft" | "published" | "scheduled" = "draft";
    if (mode === "publish") {
      status = "published";
      if (!published_at || new Date(published_at) > new Date())
        published_at = new Date().toISOString();
    }
    if (mode === "schedule") {
      if (!published_at || new Date(published_at) <= new Date())
        return toast.error("Escolha uma data futura para agendar.");
      status = "scheduled";
    }
    if (mode === "draft") status = "draft";
    if (f.sources.some((source) => !source.name.trim()))
      return toast.error("Informe o nome de cada fonte ou remova o campo vazio.");
    if (status !== "draft" && !f.sources.some((source) => source.name.trim()))
      return toast.error("Cadastre ao menos uma fonte antes de publicar ou agendar.");
    setBusy(true);
    let r: { id: string } | undefined;
    let error: unknown;
    try {
      const coverUrl = mode === "draft" ? f.cover_url : await watermarkExistingCover(f.cover_url, abcEditor ? "abc24horas" : "investebtc");
      let instagramImageUrl =
        mode === "draft"
          ? f.instagram_image_url
          : await watermarkExistingCover(f.instagram_image_url, abcEditor ? "abc24horas" : "investebtc");
      if (mode !== "draft" && f.social_platforms.includes("instagram"))
        instagramImageUrl = await prepareInstagramImage(instagramImageUrl || coverUrl);
      if (coverUrl !== f.cover_url) set("cover_url", coverUrl);
      if (instagramImageUrl !== f.instagram_image_url)
        set("instagram_image_url", instagramImageUrl);
      r = await saveAdminPost({
        data: {
          id: isNew ? undefined : id,
          title: f.title.trim(),
          subtitle: f.subtitle || null,
          slug,
          excerpt: f.excerpt || null,
          content: f.content,
          coverUrl,
          instagramImageUrl,
          coverVideoUrl: f.cover_video_url.trim() || null,
          coverCredit: f.cover_credit || null,
          coverCaption: f.cover_caption || null,
          author: f.author || "Redação InvesteBTC",
          categoryId: f.category_id || null,
          cityId: f.city_id || null,
          tag: f.tag || null,
          sources: f.sources.map((source) => ({
            name: source.name.trim(),
            url: source.url.trim(),
          })),
          seoTitle: f.seo_title || null,
          seoDescription: f.seo_description || null,
          featured: f.featured,
          featuredPosition: featuredPos,
          status,
          publishedAt: published_at,
          socialPlatforms: f.social_platforms,
          portal,
        },
      });
    } catch (cause) {
      error = cause;
    }
    setBusy(false);
    if (error || !r)
      return toast.error(error instanceof Error ? error.message : "Não foi possível salvar.");
    toast.success(
      mode === "draft"
        ? "Rascunho salvo"
        : mode === "publish"
          ? "Notícia publicada"
          : `Agendada para ${formatDateTime(published_at)}`,
    );
    qc.invalidateQueries();
    if (isNew) navigate({ to: "/admin/noticias/$id", params: { id: r.id }, replace: true });
  };

  const sel = "h-9 w-full rounded-sm border border-input bg-background px-2 text-sm";
  const contentWords = f.content
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const qualityWarnings = [
    !f.cover_url ? "Inclua uma imagem de capa." : null,
    !f.category_id ? "Defina uma categoria para fortalecer a navegação interna." : null,
    !f.excerpt.trim() ? "Adicione um resumo para as listagens e prévias." : null,
    !f.seo_description.trim() ? "Adicione uma descrição SEO exclusiva." : null,
    !f.sources.some((source) => source.name.trim()) ? "Cadastre ao menos uma fonte antes de publicar." : null,
    contentWords > 0 && contentWords < 250 ? `O texto tem ${contentWords} palavras; desenvolva melhor a matéria.` : null,
    /!{2,}|\b(chocante|imperd[ií]vel|voc[eê] n[aã]o vai acreditar)\b/i.test(f.title) ? "Revise o título: evite linguagem excessivamente promocional." : null,
    duplicateTitles.length ? "Existe outra publicação com este mesmo título." : null,
  ].filter((item): item is string => Boolean(item));
  return (
    <div>
      <PageHeader title={isNew ? "Nova notícia" : "Editar notícia"}>
        <Button asChild variant="ghost">
          <Link to="/admin/noticias">
            <ArrowLeft />
            Voltar
          </Link>
        </Button>
        <Button variant="outline" onClick={() => setPreview(true)}>
          <Eye />
          Prévia
        </Button>
        <Button variant="outline" disabled={busy} onClick={() => save("draft")}>
          Salvar rascunho
        </Button>
        <Button variant="navy" disabled={busy} onClick={() => save("schedule")}>
          Agendar
        </Button>
        <Button variant="accent" disabled={busy} onClick={() => save("publish")}>
          Publicar
        </Button>
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Input
            placeholder="Título da notícia"
            value={f.title}
            className="headline h-auto bg-background py-3 text-2xl"
            onChange={(e) => {
              set("title", e.target.value);
              if (!slugTouched) set("slug", keywordSlug(e.target.value));
            }}
          />
          <Textarea
            placeholder="Linha fina / subtítulo"
            rows={2}
            value={f.subtitle}
            onChange={(e) => set("subtitle", e.target.value)}
            className="bg-background"
          />
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
              <Label>Conteúdo da publicação</Label>
              <div className="flex items-center gap-2">
                {signatureAuthors.length > 1 && (
                  <select
                    className="h-8 max-w-52 rounded-sm border bg-background px-2 text-xs"
                    value={signatureAuthorId}
                    onChange={(e) => setSignatureAuthorId(e.target.value)}
                  >
                    {signatureAuthors.map((author) => (
                      <option key={author.id} value={author.id}>
                        {author.display_name || author.email}
                      </option>
                    ))}
                  </select>
                )}
                <Button type="button" size="sm" variant="outline" onClick={insertSignature}>
                  {signatureAuthors.length > 1 ? "Inserir assinatura" : "Inserir minha assinatura"}
                </Button>
              </div>
            </div>
            <RichEditor value={f.content} onChange={(v) => set("content", v)} portal={abcEditor ? "abc24horas" : "investebtc"} />
          </div>
          <div className="rounded-sm bg-background p-4 shadow-sm">
            <h3 className="mb-3 font-display font-bold text-navy">SEO</h3>
            <div className="space-y-3">
              <div>
                <Label>Endereço (slug)</Label>
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  /noticias/
                  <Input
                    value={f.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      set("slug", e.target.value);
                    }}
                  />
                </div>
                {!isNew && post?.status !== "draft" && post?.slug !== keywordSlug(f.slug) && (
                  <p className="mt-1 text-xs text-accent">
                    O endereço antigo será redirecionado automaticamente para o novo (301).
                  </p>
                )}
              </div>
              <div>
                <Label>Título para o Google</Label>
                <Input
                  value={f.seo_title}
                  maxLength={70}
                  onChange={(e) => set("seo_title", e.target.value)}
                  placeholder={f.title}
                />
              </div>
              <div>
                <Label>Descrição para o Google</Label>
                <Textarea
                  rows={2}
                  maxLength={160}
                  value={f.seo_description}
                  onChange={(e) => set("seo_description", e.target.value)}
                />
              </div>
              <div>
                <Label>Resumo (aparece nas listagens)</Label>
                <Textarea
                  rows={2}
                  maxLength={300}
                  value={f.excerpt}
                  onChange={(e) => set("excerpt", e.target.value)}
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <Label>Fontes da notícia</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => set("sources", [...f.sources, { name: "", url: "" }])}
                  >
                    + Adicionar fonte
                  </Button>
                </div>
                <p className="mb-2 text-xs text-muted-foreground">
                  Obrigatória para publicar ou agendar. Informe o nome e, se houver, o link original.
                </p>
                <div className="space-y-2">
                  {f.sources.map((source, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        value={source.name}
                        placeholder="Nome da fonte"
                        onChange={(e) =>
                          set(
                            "sources",
                            f.sources.map((item, i) =>
                              i === index ? { ...item, name: e.target.value } : item,
                            ),
                          )
                        }
                      />
                      <Input
                        value={source.url}
                        type="url"
                        placeholder="https://... (opcional)"
                        onChange={(e) =>
                          set(
                            "sources",
                            f.sources.map((item, i) =>
                              i === index ? { ...item, url: e.target.value } : item,
                            ),
                          )
                        }
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        onClick={() =>
                          set(
                            "sources",
                            f.sources.filter((_, i) => i !== index),
                          )
                        }
                      >
                        Remover
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
        <aside className="space-y-4">
          <section className="rounded-sm bg-background p-4 shadow-sm">
            <h3 className="font-display font-bold text-navy">Qualidade editorial</h3>
            <p className="mt-1 text-xs text-muted-foreground">Conteúdo: {contentWords} palavras</p>
            {qualityWarnings.length ? <ul className="mt-3 space-y-2 text-sm text-muted-foreground">{qualityWarnings.map((warning) => <li key={warning} className="border-l-2 border-accent pl-2">{warning}</li>)}</ul> : <p className="mt-3 text-sm text-primary">Pronto para revisão e publicação.</p>}
            {duplicateTitles.map((match) => <Link key={match.id} to="/admin/noticias/$id" params={{ id: match.id }} className="mt-2 block text-xs font-semibold text-accent hover:underline">Ver publicação com título igual →</Link>)}
          </section>
          <div className="space-y-3 rounded-sm bg-background p-4 shadow-sm">
            <div>
              <Label>Data de publicação (horário de Brasília)</Label>
              <Input
                type="datetime-local"
                value={f.published_at}
                onChange={(e) => set("published_at", e.target.value)}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Para agendar, escolha uma data futura e clique em “Agendar”.
              </p>
            </div>
            <div>
              {user.role === "admin" && isNew && <PortalSelect value={portal} onChange={p=>{setPortal(p);set("category_id","");set("city_id","");}} />}
              <Label>Categoria</Label>
              <select
                className={sel}
                value={f.category_id}
                onChange={(e) => { set("category_id", e.target.value); set("city_id", ""); }}
              >
                <option value="">—</option>
                {meta?.cats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>{abcEditor ? "Cidade" : "Mercado ou ativo"}</Label>
              <select
                className={sel}
                value={f.city_id}
                onChange={(e) => set("city_id", e.target.value)}
              >
                <option value="">—</option>
                {meta?.cities.filter(c => c.portal === (abcEditor ? "abc24horas" : "investebtc")).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Autor</Label>
              <Input value={f.author} onChange={(e) => set("author", e.target.value)} />
            </div>
            <div>
              <Label>Etiqueta</Label>
              <select className={sel} value={f.tag} onChange={(e) => set("tag", e.target.value)}>
                <option value="">Nenhuma</option>
                {TAGS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="mt-2"
                onClick={() => {
                  set("tag", WEEKLY_CRYPTO_TAG);
                  const analysis = meta?.cats.find(
                    (category) =>
                      String(category.name)
                        .normalize("NFD")
                        .replace(/[\u0300-\u036f]/g, "")
                        .toLowerCase() === "analises",
                  );
                  if (analysis) set("category_id", String(analysis.id));
                }}
              >
                Marcar como análise semanal
              </Button>
              <p className="mt-1 text-xs text-muted-foreground">
                Inclui a matéria na série pública de Bitcoin e Ethereum.
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={f.featured}
                onChange={(e) => set("featured", e.target.checked)}
              />
              Mostrar nos destaques da home
            </label>
            <div className="border-t pt-3">
              <Label>Publicar também nas redes sociais</Label>
              <p className="mt-1 text-xs text-muted-foreground">
                Ao publicar agora, envia a imagem e o texto para as redes selecionadas. No Instagram,
                a legenda é resumida e recebe hashtags automaticamente. Agendamentos entram na fila
                a partir do horário definido, com processamento a cada cinco minutos.
              </p>
              <div className="mt-2 space-y-1.5">
                {(["facebook", "instagram", "x"] as const).map((platform) => (
                  <label key={platform} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={f.social_platforms.includes(platform)}
                      onChange={(e) =>
                        set(
                          "social_platforms",
                          e.target.checked
                            ? [...f.social_platforms, platform]
                            : f.social_platforms.filter((value) => value !== platform),
                        )
                      }
                    />
                    {platform === "x" ? "X" : platform[0].toUpperCase() + platform.slice(1)}
                  </label>
                ))}
              </div>
              {f.social_platforms.includes("instagram") && <InstagramCaptionPreview post={{
                title: f.title, excerpt: f.excerpt, content: f.content,
                slug: keywordSlug(f.slug || f.title),
                category_name: String(meta?.cats.find(category => category.id === f.category_id)?.name ?? "") || null,
                tag: f.tag,
              }} />}
              {socialPublications.length > 0 && (
                <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
                  {socialPublications.map((item) => (
                    <li key={item.platform} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <strong>
                        {item.platform === "x"
                          ? "X"
                          : item.platform[0].toUpperCase() + item.platform.slice(1)}
                        :
                      </strong>{" "}
                      {item.status === "published"
                        ? item.error_message ? `publicado — ${item.error_message}` : "publicado"
                        : item.status === "queued"
                          ? "na fila"
                          : item.status === "configuration_required"
                            ? "aguarda configuração"
                            : `erro — ${item.error_message ?? "tente novamente"}`}
                      {item.status === "queued" && (
                        <Button type="button" variant="ghost" size="sm" className="h-6 px-1 text-xs text-accent"
                          disabled={retryingPlatform !== null} onClick={() => retrySocial(item.platform, true)}>
                          {retryingPlatform === item.platform ? "Processando…" : "Processar fila agora"}
                        </Button>
                      )}
                      {(item.status === "published" || item.status === "failed" || item.status === "configuration_required") && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 px-1 text-xs text-accent"
                          disabled={retryingPlatform === item.platform}
                          onClick={() => retrySocial(item.platform)}
                        >
                          {retryingPlatform === item.platform ? "Enviando…" : "Enviar novamente"}
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <div className="space-y-3 rounded-sm bg-background p-4 shadow-sm">
            <Label>Vídeo de capa (opcional)</Label>
            <Input
              placeholder="Link do YouTube"
              value={f.cover_video_url}
              onChange={(e) => set("cover_video_url", e.target.value)}
            />
            {f.cover_video_url &&
              !youtubeEmbed(f.cover_video_url) &&
              !isVideoFile(f.cover_video_url) && (
                <p className="text-xs text-destructive">Link do YouTube não reconhecido.</p>
              )}
            <p className="text-center text-xs text-muted-foreground">ou</p>
            <VideoField
              value={isVideoFile(f.cover_video_url) ? f.cover_video_url : null}
              onChange={(v) => set("cover_video_url", v ?? "")}
              folder="covers"
            />
            <p className="text-xs text-muted-foreground">
              Envie um vídeo do computador (MP4, WEBM ou MOV, até 50 MB) ou cole um link do YouTube.
              Se houver vídeo, ele aparece no lugar da imagem dentro da matéria. A imagem continua
              sendo usada nas listas e na capa do site.
            </p>
            <Label>Imagem de capa</Label>
            <ImageField value={f.cover_url} onChange={(v) => set("cover_url", v)} folder="covers" portal={abcEditor ? "abc24horas" : "investebtc"} />
            <div className="border-t pt-3">
              <Label>Imagem alternativa para Instagram (opcional)</Label>
              <ImageField
                value={f.instagram_image_url}
                onChange={(v) => set("instagram_image_url", v)}
                folder="instagram"
                portal={abcEditor ? "abc24horas" : "investebtc"}
                label="Enviar imagem para Instagram"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Usada somente ao publicar no Instagram. Se ficar vazia, será usada a imagem de capa.
                {abcEditor ? "A logo do ABC 24 Horas é aplicada no topo, centralizada." : "A marca do Investe BTC é aplicada automaticamente."}
              </p>
            </div>
            <div>
              <Label>Legenda</Label>
              <Input
                value={f.cover_caption}
                onChange={(e) => set("cover_caption", e.target.value)}
              />
            </div>
            <div>
              <Label>Crédito da foto</Label>
              <Input value={f.cover_credit} onChange={(e) => set("cover_credit", e.target.value)} />
            </div>
          </div>
        </aside>
      </div>
      <Dialog open={preview} onOpenChange={setPreview}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogTitle className="sr-only">Prévia</DialogTitle>
          {f.tag && (
            <span className="bg-accent px-1.5 py-0.5 text-xs font-black text-accent-foreground">
              {f.tag}
            </span>
          )}
          <h1 className="headline text-3xl text-navy">{f.title || "Sem título"}</h1>
          {f.subtitle && <p className="text-lg text-muted-foreground">{f.subtitle}</p>}
          <p className="text-sm">
            <strong>{f.author}</strong>
          </p>
          {f.cover_url && <img src={f.cover_url} alt="" className="w-full" />}
          {f.cover_caption && <p className="text-sm text-muted-foreground">{f.cover_caption}</p>}
          <div className="article-body" dangerouslySetInnerHTML={{ __html: f.content }} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
