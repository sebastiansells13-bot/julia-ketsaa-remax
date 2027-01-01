#!/usr/bin/env node
// Post-build image optimization for CI. Runs after `npm run build` has
// already copied original images into docs/img — converts JPG/PNG that are
// actually referenced in the built HTML to WebP (longest edge capped at
// MAX_EDGE px) and rewrites the references, `src` and `srcset` alike.
//
// Skipped, so they're never double-converted:
// - any JPG/PNG that already has a .webp sibling (e.g. the hand-made hero
//   variants in img/hero/ — realty-hero.jpg + realty-hero.webp). Those
//   references are left alone too, so a <picture>'s JPG fallback stays JPG.
// - any image whose WebP would come out larger than the original.
// A srcset's `w` descriptors aren't adjusted for the MAX_EDGE cap, so an
// image that ships its own width variants should ship .webp siblings too.
//
// Kept deliberately simple (images only) compared to a full media pipeline
// with video transcoding — add that only once a client site actually needs it.
import { readdir, readFile, writeFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OUTPUT_DIR = "docs";
// Only site images (src/_includes/img → docs/img). Library assets elsewhere
// in docs/ (Leaflet's marker PNGs under assets/) are referenced from CSS/JS,
// not HTML, so a WebP copy of them would never be used.
const IMG_DIR = path.join(OUTPUT_DIR, "img");
const IMG_EXT = /\.(jpe?g|png)$/i;
// Big enough for a full-width photo on a laptop; anything larger (a 4000px
// phone photo uploaded through the CMS) is wasted bytes on every visit.
const MAX_EDGE = 1600;
// Icon files need to stay real PNGs: iOS only accepts PNG for
// apple-touch-icon, and PNG favicons should match their declared
// type="image/png" — so nothing under favicons/ is converted.
const SKIP_DIR = `${path.sep}favicons${path.sep}`;
// Tags whose images must keep their original format: icon links (iOS
// apple-touch-icon is PNG-only) and social preview images (several link
// preview crawlers don't render WebP). Their originals are still published.
const KEEP_ORIGINAL_TAG =
  /^<(?:link\b[^>]*\brel="[^"]*icon[^"]*"|meta\b[^>]*\b(?:property|name)="(?:og:image(?::url|:secure_url)?|twitter:image)")/i;

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else files.push(full);
  }
  return files;
}

const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;

async function main() {
  const outputStat = await stat(OUTPUT_DIR).catch(() => null);
  if (!outputStat) {
    console.log(`[optimize-media] ${OUTPUT_DIR}/ not found — run \`npm run build\` first. Skipping.`);
    return;
  }

  const allFiles = await walk(OUTPUT_DIR);
  const htmlFiles = allFiles.filter((f) => f.endsWith(".html"));
  const imageFiles = allFiles.filter(
    (f) => f.startsWith(`${IMG_DIR}${path.sep}`) && IMG_EXT.test(f) && !f.includes(SKIP_DIR)
  );

  if (imageFiles.length === 0) {
    console.log("[optimize-media] No JPG/PNG images found. Nothing to do.");
    return;
  }

  // Site-relative paths ("img/hero/a.jpg") of images that now have a WebP copy.
  const converted = new Set();
  let skippedExisting = 0;
  let skippedLarger = 0;
  for (const imgPath of imageFiles) {
    const webpPath = imgPath.replace(IMG_EXT, ".webp");
    if (existsSync(webpPath)) {
      skippedExisting++;
      continue;
    }
    try {
      const originalSize = (await stat(imgPath)).size;
      const webp = await sharp(imgPath)
        .rotate() // apply EXIF orientation — WebP output drops the EXIF tag
        .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
      if (webp.length >= originalSize) {
        skippedLarger++;
        console.log(`[optimize-media] Kept ${imgPath}: WebP would be ${kb(webp.length)} vs ${kb(originalSize)}.`);
        continue;
      }
      await writeFile(webpPath, webp);
      converted.add(path.relative(OUTPUT_DIR, imgPath).split(path.sep).join("/"));
    } catch (err) {
      console.warn(`[optimize-media] Skipped ${imgPath}: ${err.message}`);
    }
  }

  const isConvertedRef = (ref) => {
    if (/^(?:[a-z]+:)?\/\//i.test(ref)) return false;
    const local = ref.split(/[?#]/)[0].replace(/^\.?\//, "");
    return [...converted].some((rel) => local === rel || local.endsWith(`/${rel}`));
  };
  const toWebp = (ref) => ref.replace(/\.(jpe?g|png)(?=$|[?#])/i, ".webp");

  // Rewrite a .jpg/.png reference to .webp only when it's a local path to an
  // image converted above, and it isn't inside an icon or social-preview tag.
  const rewriteRef = (match, quote, ref) => (isConvertedRef(ref) ? `${quote}${toWebp(ref)}${quote}` : match);

  // srcset="a.jpg 640w, b.jpg 1024w" — rewrite each candidate URL on its own.
  const rewriteSrcset = (match, quote, list) => {
    const rewritten = list
      .split(",")
      .map((candidate) => {
        const [, lead, url, rest] = candidate.match(/^(\s*)(\S+)(.*)$/s) || [];
        return url && isConvertedRef(url) ? `${lead}${toWebp(url)}${rest}` : candidate;
      })
      .join(",");
    return `srcset=${quote}${rewritten}${quote}`;
  };

  for (const htmlPath of htmlFiles) {
    const before = await readFile(htmlPath, "utf8");
    const html = before.replace(/<[^>]+>/g, (tag) =>
      KEEP_ORIGINAL_TAG.test(tag)
        ? tag
        : tag
            .replace(/\bsrcset=(["'])([^"'<>]*)\1/gi, rewriteSrcset)
            .replace(/(["'])([^"'<>]+?\.(?:jpe?g|png)(?:[?#][^"'<>]*)?)\1/gi, rewriteRef)
    );
    if (html !== before) {
      await writeFile(htmlPath, html, "utf8");
    }
  }

  console.log(
    `[optimize-media] Converted ${converted.size}/${imageFiles.length} image(s) to WebP` +
      ` (max ${MAX_EDGE}px; ${skippedExisting} already had a WebP, ${skippedLarger} kept as smaller originals).`
  );
}

main().catch((err) => {
  console.error("[optimize-media] Failed:", err);
  process.exit(1);
});
