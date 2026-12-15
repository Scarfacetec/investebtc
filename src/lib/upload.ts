const RASTER_IMAGES = ["image/jpeg", "image/png", "image/webp"];
const SVG = "image/svg+xml";
const MAX = 5 * 1024 * 1024;
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const VIDEO_MAX = 50 * 1024 * 1024;
const EDITORIAL_FOLDERS = new Set(["covers", "content", "instagram"]);
export type EditorialPortal = "investebtc" | "abc24horas";
const logoBitmaps = new Map<EditorialPortal, Promise<ImageBitmap>>();

function getEditorialLogo(portal: EditorialPortal) {
  if (!logoBitmaps.has(portal)) logoBitmaps.set(portal, fetch(portal === "abc24horas" ? "/abc24horas-logo-transparent.png" : "/investbtc-logo.png")
    .then((response) => {
      if (!response.ok) throw new Error("Não foi possível carregar a marca d’água.");
      return response.blob();
    })
    .then((image) => createImageBitmap(image)));
  return logoBitmaps.get(portal)!;
}

async function applyEditorialWatermark(context: CanvasRenderingContext2D, width: number, height: number, portal: EditorialPortal) {
  try {
    const logo = await getEditorialLogo(portal);
    const logoWidth = Math.min(width * 0.24, 520);
    const logoHeight = logoWidth * (logo.height / logo.width);
    const padding = Math.max(14, Math.round(Math.min(width, height) * 0.025));
    context.save();
    context.globalAlpha = 0.86;
    context.drawImage(logo, portal === "abc24horas" ? (width - logoWidth) / 2 : width - logoWidth - padding, padding, logoWidth, logoHeight);
    context.restore();
  } catch (error) {
    if (portal === "abc24horas") throw new Error("Não foi possível aplicar a logo do ABC 24 Horas. Tente enviar a imagem novamente.", {cause:error});
    // A failed watermark asset must not prevent the newsroom from uploading an image.
  }
}

async function upload(file: File, folder: string, accepted: string[], max: number) {
  if (!accepted.includes(file.type)) throw new Error("Formato de arquivo inválido.");
  if (file.size > max) throw new Error(`Arquivo muito grande (máx. ${Math.round(max / 1024 / 1024)} MB).`);
  const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
  const key = `${folder}/${crypto.randomUUID()}.${ext}`;
  const response = await fetch(`/api/media?key=${encodeURIComponent(key)}`, { method: "PUT", headers: { "content-type": file.type, "content-length": String(file.size) }, body: file });
  if (!response.ok) throw new Error("Não foi possível enviar o arquivo.");
  return (await response.json() as { url: string }).url;
}
async function optimizeImage(file: File, folder: string, portal: EditorialPortal) {
  if (file.type === SVG) {
    if (folder !== "parceiros") throw new Error("SVG é aceito somente para logotipos de parceiros.");
    return file;
  }
  // GIFs preserve animation in non-editorial areas. News images are always
  // branded, which requires a raster frame we can draw onto.
  if (file.type === "image/gif") {
    if (EDITORIAL_FOLDERS.has(folder)) throw new Error("Use JPG, PNG ou WebP em imagens de notícia para aplicar a marca d’água.");
    return file;
  }
  if (!RASTER_IMAGES.includes(file.type)) throw new Error("Formato de imagem inválido.");
  const bitmap = await createImageBitmap(file);
  const limit = folder === "covers" || folder === "banners" ? 1920 : 900;
  const scale = Math.min(1, limit / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) { bitmap.close(); throw new Error("Não foi possível preparar a imagem."); }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  if (EDITORIAL_FOLDERS.has(folder)) await applyEditorialWatermark(context, canvas.width, canvas.height, portal);
  const webp = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
  if (!webp) throw new Error("Não foi possível otimizar a imagem.");
  return new File([webp], `${file.name.replace(/\.[^.]+$/, "")}.webp`, { type: "image/webp" });
}
export const uploadImage = async (file: File, folder = "posts", portal: EditorialPortal = "investebtc") => {
  const optimized = await optimizeImage(file, folder, portal);
  const destination = EDITORIAL_FOLDERS.has(folder) && portal === "abc24horas" ? `${folder}/watermarked/abc24-top-v1` : folder;
  return upload(optimized, destination, optimized.type === SVG ? [SVG] : ["image/webp", "image/gif"], MAX);
};

/** Applies the same branding to an editorial cover that was uploaded before
 * the automatic watermark rule existed (for example, from an old draft). */
export async function watermarkExistingCover(url: string | null, portal: EditorialPortal = "investebtc") {
  // Legacy uploads may already contain the old brand burned into their pixels.
  // Never add a second logo; ABC images must be uploaded from the original.
  if (portal === "abc24horas") return url;
  if (
    !url ||
    (!url.startsWith("/api/media?key=covers%2F") && !url.startsWith("/api/media?key=instagram%2F")) ||
    url.includes("covers%2Fwatermarked%2F") ||
    url.includes("instagram%2Fjpeg%2F") ||
    url.includes("instagram%2Fwatermarked%2F")
  )
    return url;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Não foi possível preparar a imagem de capa para a marca d’água.");
  const image = await response.blob();
  if (!image.type.startsWith("image/")) throw new Error("A imagem de capa não possui um formato compatível.");
  const originalName = decodeURIComponent(url.split("key=")[1] ?? "capa").split("/").pop() || "capa.webp";
  return uploadImage(new File([image], originalName, { type: image.type }), "covers");
}
export const uploadVideo = (file: File, folder = "videos") => upload(file, folder, VIDEO_TYPES, VIDEO_MAX);

/** Instagram requires JPEG. Keep the web cover unchanged and preserve its
 * existing watermark rather than branding the image a second time. */
export async function prepareInstagramImage(url: string | null): Promise<string> {
  if (!url) throw new Error("Escolha uma imagem para publicar no Instagram.");
  if (url.startsWith("/api/media?key=instagram%2Fjpeg%2F") && url.endsWith(".jpg")) return url;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Não foi possível carregar a imagem para o Instagram.");
  const blob = await response.blob();
  if (!RASTER_IMAGES.includes(blob.type)) throw new Error("Use JPG, PNG ou WebP para preparar a imagem do Instagram.");
  const bitmap = await createImageBitmap(blob);
  const ratio = Math.max(0.8, Math.min(1.91, bitmap.width / bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  // Round up so the widest frame never exceeds Instagram's 1.91:1 limit.
  canvas.height = Math.ceil(canvas.width / ratio);
  const context = canvas.getContext("2d");
  if (!context) { bitmap.close(); throw new Error("Não foi possível preparar a imagem do Instagram."); }
  context.fillStyle = "#071525";
  context.fillRect(0, 0, canvas.width, canvas.height);
  const scale = Math.min(canvas.width / bitmap.width, canvas.height / bitmap.height);
  const width = Math.round(bitmap.width * scale), height = Math.round(bitmap.height * scale);
  context.drawImage(bitmap, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
  bitmap.close();
  const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  if (!jpeg || jpeg.type !== "image/jpeg") throw new Error("Não foi possível gerar o JPEG do Instagram.");
  return upload(new File([jpeg], "instagram.jpg", {type: "image/jpeg"}), "instagram/jpeg", ["image/jpeg"], MAX);
}
