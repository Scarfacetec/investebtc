import { readFile } from "node:fs/promises";
import sharp from "sharp";

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error("Use: node scripts/watermark-existing-news-image.mjs <input> <output>");

const source = sharp(input);
const metadata = await source.metadata();
if (!metadata.width || !metadata.height) throw new Error("Imagem sem dimensões válidas.");

const logo = await readFile(new URL("../public/investbtc-logo.png", import.meta.url));
const logoWidth = Math.min(Math.round(metadata.width * 0.24), 520);
const logoMeta = await sharp(logo).metadata();
const logoHeight = Math.round(logoWidth * ((logoMeta.height ?? 1) / (logoMeta.width ?? 1)));
const padding = Math.max(14, Math.round(Math.min(metadata.width, metadata.height) * 0.025));

await source
  .composite([{ input: await sharp(logo).resize({ width: logoWidth }).png().toBuffer(), left: metadata.width - logoWidth - padding, top: padding }])
  .webp({ quality: 82 })
  .toFile(output);

console.log(JSON.stringify({ width: metadata.width, height: metadata.height, logoWidth, logoHeight, output }));
