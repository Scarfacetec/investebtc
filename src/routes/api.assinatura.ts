import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "@/lib/cloudflare.server";

export const Route = createFileRoute("/api/assinatura")({ server: { handlers: { GET: async ({ request }) => {
  const id = new URL(request.url).searchParams.get("autor"); if (!id) return new Response("Not found", { status: 404 });
  const user = await bindings().DB.prepare("SELECT display_name,job_title,instagram_url,avatar_url FROM users WHERE id=?").bind(id).first<{ display_name: string | null; job_title: string | null; instagram_url: string | null; avatar_url: string | null }>();
  if (!user) return new Response("Not found", { status: 404 });
  if (new URL(request.url).searchParams.get("abrir") === "instagram") {
    if (!user.instagram_url) return new Response("Instagram não cadastrado", { status: 404 });
    return Response.redirect(user.instagram_url, 302);
  }
  const esc = (v: string | null) => (v || "InvesteBTC").replace(/[&<>\"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const avatarData = async () => {
    if (!user.avatar_url) return null;
    try {
      const avatarUrl = new URL(user.avatar_url, request.url);
      let contentType = "image/webp"; let buffer: ArrayBuffer;
      if (avatarUrl.pathname === "/api/media") {
        const key = avatarUrl.searchParams.get("key"); if (!key) return null;
        const image = await bindings().MEDIA.get(key); if (!image) return null;
        contentType = image.httpMetadata?.contentType || contentType;
        buffer = await new Response(image.body).arrayBuffer();
      } else {
        const image = await fetch(avatarUrl); if (!image.ok) return null;
        contentType = image.headers.get("content-type")?.split(";")[0] || contentType;
        buffer = await image.arrayBuffer();
      }
      if (buffer.byteLength > 2 * 1024 * 1024) return null;
      const bytes = new Uint8Array(buffer); let binary = "";
      for (let offset = 0; offset < bytes.length; offset += 8192) binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
      return `data:${contentType};base64,${btoa(binary)}`;
    } catch { return null; }
  };
  const avatar = await avatarData();
  let handle = "Instagram"; try { if (user.instagram_url) handle = `@${new URL(user.instagram_url).pathname.split("/").filter(Boolean)[0] || "Instagram"}`; } catch { /* stored URL is validated on entry */ }
  const photo = avatar ? `<image href="${esc(avatar)}" x="18" y="18" width="84" height="84" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatar)"/>` : `<text x="60" y="70" text-anchor="middle" font-family="Arial" font-size="34" font-weight="700" fill="#fff">${esc(user.display_name).slice(0,1).toUpperCase()}</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="120" viewBox="0 0 520 120"><defs><clipPath id="avatar"><circle cx="60" cy="60" r="42"/></clipPath></defs><rect width="520" height="120" rx="14" fill="#06182f"/><rect width="6" height="120" rx="3" fill="#1ed760"/><circle cx="60" cy="60" r="42" fill="#102a49"/>${photo}<text x="124" y="50" font-family="Arial" font-size="22" font-weight="700" fill="#fff">${esc(user.display_name)}</text><text x="124" y="76" font-family="Arial" font-size="15" fill="#b8c7d9">${esc(user.job_title || "Editor InvesteBTC")}</text><text x="124" y="99" font-family="Arial" font-size="14" font-weight="700" fill="#1ed760">${esc(handle)}</text></svg>`;
  return new Response(svg, { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=3600" } });
} } } });
