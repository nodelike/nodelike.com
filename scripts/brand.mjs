// Deterministically builds the canonical Nodelike brand kit into public/brand/ from
// src/assets/emblem.svg, src/styles/global.css, and the site's Geist Variable font.
//
//   npm run brand
//
// Outputs:
//   public/brand/mark/                   Bare Neural Loop SVGs + transparent PNGs (64, 256, 1024)
//   public/brand/wordmark/               Outlined Geist 500 wordmark & lockup SVGs + 2048px PNGs
//   public/brand/icon/                   Square & rounded icons on night/stone + PNGs (256, 512, 1024)
//   public/brand/social/                 Circular-crop-safe avatars on night/stone (400, 1024)
//   public/brand/manifest.json           Machine-readable brand tokens, geometry, rules, and asset index
//   public/brand/nodelike-brand-kit.zip  Single deterministic archive of the full kit + README.txt
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";
import * as fontkit from "fontkit";
import sharp from "sharp";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public/brand");
const EMBLEM_PATH = join(ROOT, "src/assets/emblem.svg");
const CSS_PATH = join(ROOT, "src/styles/global.css");
const GEIST_PATH = join(
    ROOT,
    "node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2",
);
const BASE_URL = "https://nodelike.com/brand";

// ---------------------------------------------------------------------------
// 1. Parse canonical source geometry & tokens from src/
// ---------------------------------------------------------------------------
const emblemRaw = readFileSync(EMBLEM_PATH, "utf8");
const emblemViewBoxMatch = emblemRaw.match(/viewBox="([^"]+)"/);
const emblemPathMatch = emblemRaw.match(/<path[^>]*\bd="([^"]+)"/);
if (!emblemViewBoxMatch || !emblemPathMatch) {
    throw new Error(`brand: failed to extract viewBox or path from ${EMBLEM_PATH}`);
}
const EMBLEM_VIEWBOX = emblemViewBoxMatch[1];
const [VB_X, VB_Y, VB_W, VB_H] = EMBLEM_VIEWBOX.split(/\s+/).map(Number);
const EMBLEM_D = emblemPathMatch[1];

const cssRaw = readFileSync(CSS_PATH, "utf8");

function extractVar(scopeText, varName) {
    const escaped = varName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const m = scopeText.match(new RegExp(`${escaped}:\\s*([^;]+);`));
    if (!m) throw new Error(`brand: missing ${varName} in ${CSS_PATH}`);
    return m[1].trim();
}

function extractBlock(selector) {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const m = cssRaw.match(new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\}`));
    if (!m) throw new Error(`brand: missing block "${selector}" in ${CSS_PATH}`);
    return m[1];
}

const rootBlock = extractBlock(":root");
const basaltBlock = extractBlock('[data-tone="basalt"]');
const nightBlock = extractBlock('[data-tone="night"]');
const stoneBlock = extractBlock('[data-tone="stone"]');

const TOKENS = {
    basalt: extractVar(rootBlock, "--basalt"),
    night: extractVar(rootBlock, "--night"),
    stone: extractVar(rootBlock, "--stone"),
    brass: extractVar(rootBlock, "--brass"),
    codeBlock: extractVar(rootBlock, "--code-block"),
    chalkNight: extractVar(nightBlock, "--fg"),
    chalkBasalt: extractVar(basaltBlock, "--fg"),
    inkStone: extractVar(stoneBlock, "--fg"),
    brassBasalt: extractVar(basaltBlock, "--acc"),
    bronzeStone: extractVar(stoneBlock, "--acc"),
    dimBasalt: extractVar(basaltBlock, "--dim"),
    dimNight: extractVar(nightBlock, "--dim"),
    dimStone: extractVar(stoneBlock, "--dim"),
    serif: extractVar(rootBlock, "--serif"),
    sans: extractVar(rootBlock, "--sans"),
    mono: extractVar(rootBlock, "--mono"),
    deva: extractVar(rootBlock, "--deva"),
};

// Canonical ink & surface colors derived directly from global.css tokens.
const INK = {
    dark: TOKENS.inkStone, // #14161c (--basalt / stone --fg)
    light: TOKENS.chalkNight, // #eceef2 (night --fg)
    accent: TOKENS.brass, // #d4ae5a (--brass)
};

const SURFACE = {
    dark: TOKENS.night, // #0a0b0f (--night)
    light: TOKENS.stone, // #c5c9cf (--stone)
};

// ---------------------------------------------------------------------------
// 2. Vector builders (pure paths, zero external font dependencies)
// ---------------------------------------------------------------------------
const fmt = (n) => Number(n.toFixed(2)).toString();

function cleanSvgPath(rawPath) {
    // Round floating-point coordinates to 2 decimals for clean deterministic output.
    return rawPath.replace(/-?\d+\.\d+/g, (m) => fmt(Number(m)));
}

// Match src/components/Wordmark.astro:
//   font-family: Geist Variable, font-weight: 500, letter-spacing: 0.22em, uppercase
//   emblem height: 1.48em, gap: 0.62em
const geistFont = fontkit.openSync(GEIST_PATH).getVariation({ wght: 500 });
const FONT_SIZE = 100; // 1em = 100 SVG units
const SCALE = FONT_SIZE / geistFont.unitsPerEm;
const CAP_H = geistFont.capHeight * SCALE; // 71 units
const TRACKING = 0.22 * FONT_SIZE; // 22 units

function layoutWordmarkPaths(text, startX, baselineY) {
    const run = geistFont.layout(text);
    let cursorX = startX;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    const parts = [];

    for (let i = 0; i < run.glyphs.length; i++) {
        const glyph = run.glyphs[i];
        const pos = run.positions[i];
        const gx = cursorX + pos.xOffset * SCALE;
        const gy = baselineY - pos.yOffset * SCALE;
        const transformed = glyph.path.scale(SCALE, -SCALE).translate(gx, gy);
        const bb = transformed.bbox;
        if (bb.minX < minX) minX = bb.minX;
        if (bb.maxX > maxX) maxX = bb.maxX;
        if (bb.minY < minY) minY = bb.minY;
        if (bb.maxY > maxY) maxY = bb.maxY;
        parts.push(cleanSvgPath(transformed.toSVG()));
        cursorX += pos.xAdvance * SCALE;
        if (i < run.glyphs.length - 1) cursorX += TRACKING;
    }

    return {
        d: parts.join(""),
        minX,
        maxX,
        minY,
        maxY,
        advanceWidth: cursorX - startX,
    };
}

// Bare Neural Loop emblem SVG (exact cropped viewBox 19 2 62 96).
function buildEmblemSvg(fill) {
    return (
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${EMBLEM_VIEWBOX}">` +
        `<path fill="${fill}" d="${EMBLEM_D}"/>` +
        `</svg>\n`
    );
}

// Square transparent wrapper for emblem PNGs (80% height => 10% top/bottom margin, zero clipping).
function buildEmblemSquareSvg(fill, size) {
    const markH = size * 0.8;
    const scale = markH / VB_H;
    const markW = VB_W * scale;
    const ox = (size - markW) / 2 - VB_X * scale;
    const oy = (size - markH) / 2 - VB_Y * scale;
    return (
        `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
        `<g transform="translate(${fmt(ox)} ${fmt(oy)}) scale(${Number(scale.toFixed(6))})">` +
        `<path fill="${fill}" d="${EMBLEM_D}"/>` +
        `</g></svg>`
    );
}

// Standalone NODELIKE wordmark SVG (pure outlined Geist 500 paths).
const WORDMARK_PAD = 8;
const wordmarkRaw = layoutWordmarkPaths("NODELIKE", 0, CAP_H);
const WORDMARK_SHIFT_X = WORDMARK_PAD - wordmarkRaw.minX;
const WORDMARK_SHIFT_Y = WORDMARK_PAD - wordmarkRaw.minY;
const wordmarkLaid = layoutWordmarkPaths("NODELIKE", WORDMARK_SHIFT_X, CAP_H + WORDMARK_SHIFT_Y);
const WORDMARK_W = wordmarkLaid.maxX + WORDMARK_PAD;
const WORDMARK_H = wordmarkLaid.maxY + WORDMARK_PAD;

function buildWordmarkSvg(fill) {
    return (
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fmt(WORDMARK_W)} ${fmt(WORDMARK_H)}">` +
        `<path fill="${fill}" d="${wordmarkLaid.d}"/>` +
        `</svg>\n`
    );
}

// Horizontal lockup SVG: Neural Loop emblem (1.48em) + 0.62em gap + tracked uppercase NODELIKE.
const LOCKUP_PAD = 10;
const LOCKUP_EMBLEM_H = 1.48 * FONT_SIZE; // 148 units
const LOCKUP_EMBLEM_SCALE = LOCKUP_EMBLEM_H / VB_H;
const LOCKUP_EMBLEM_W = VB_W * LOCKUP_EMBLEM_SCALE;
const LOCKUP_GAP = 0.62 * FONT_SIZE; // 62 units
const LOCKUP_EMBLEM_OX = LOCKUP_PAD - VB_X * LOCKUP_EMBLEM_SCALE;
const LOCKUP_EMBLEM_OY = LOCKUP_PAD - VB_Y * LOCKUP_EMBLEM_SCALE;
// Vertically center cap height against emblem center.
const LOCKUP_TEXT_BASELINE = LOCKUP_PAD + LOCKUP_EMBLEM_H / 2 + CAP_H / 2;
const LOCKUP_TEXT_START_X = LOCKUP_PAD + LOCKUP_EMBLEM_W + LOCKUP_GAP - wordmarkRaw.minX;
const lockupText = layoutWordmarkPaths("NODELIKE", LOCKUP_TEXT_START_X, LOCKUP_TEXT_BASELINE);
const LOCKUP_W = lockupText.maxX + LOCKUP_PAD;
const LOCKUP_H = LOCKUP_EMBLEM_H + LOCKUP_PAD * 2;

function buildLockupSvg(fill) {
    return (
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fmt(LOCKUP_W)} ${fmt(LOCKUP_H)}">` +
        `<g transform="translate(${fmt(LOCKUP_EMBLEM_OX)} ${fmt(LOCKUP_EMBLEM_OY)}) scale(${Number(LOCKUP_EMBLEM_SCALE.toFixed(6))})">` +
        `<path fill="${fill}" d="${EMBLEM_D}"/>` +
        `</g>` +
        `<path fill="${fill}" d="${lockupText.d}"/>` +
        `</svg>\n`
    );
}

// App / favicon icons (1024x1024) and circular-crop-safe social avatars.
function buildFramedIconSvg({ bg, fg, rounded, markHeightRatio }) {
    const size = 1024;
    const corner = rounded ? ' rx="224" ry="224"' : "";
    const markH = size * markHeightRatio;
    const scale = markH / VB_H;
    const markW = VB_W * scale;
    const ox = (size - markW) / 2 - VB_X * scale;
    const oy = (size - markH) / 2 - VB_Y * scale;
    return (
        `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
        `<rect width="${size}" height="${size}"${corner} fill="${bg}"/>` +
        `<g transform="translate(${fmt(ox)} ${fmt(oy)}) scale(${Number(scale.toFixed(6))})">` +
        `<path fill="${fg}" d="${EMBLEM_D}"/>` +
        `</g>` +
        `</svg>\n`
    );
}

// ---------------------------------------------------------------------------
// 3. Rasterization via sharp + librsvg at exact target dimensions
// ---------------------------------------------------------------------------
async function renderSvgToPng(svgText, width, height) {
    const sizedSvg = svgText.replace(
        /<svg\b([^>]*)>/,
        (_, attrs) => {
            const stripped = attrs
                .replace(/\s+width="[^"]*"/g, "")
                .replace(/\s+height="[^"]*"/g, "");
            return `<svg${stripped} width="${width}" height="${height}">`;
        },
    );
    return sharp(Buffer.from(sizedSvg, "utf8"))
        .png({ compressionLevel: 9, adaptiveFiltering: true })
        .toBuffer();
}

// ---------------------------------------------------------------------------
// 4. Deterministic pure-Node ZIP builder (fixed DOS timestamp, sorted entries)
// ---------------------------------------------------------------------------
const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        table[i] = c >>> 0;
    }
    return table;
})();

function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}

function buildDeterministicZip(entries) {
    const sorted = [...entries].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    // Fixed DOS time/date: 1980-01-01 00:00:00 for reproducible hashes across builds.
    const dosTime = 0x0000;
    const dosDate = 0x0021;

    for (const entry of sorted) {
        const nameBuf = Buffer.from(entry.name, "utf8");
        const dataBuf = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data, "utf8");
        const crc = crc32(dataBuf);
        const compressed = deflateRawSync(dataBuf, { level: 9 });
        const useDeflate = compressed.length < dataBuf.length;
        const method = useDeflate ? 8 : 0;
        const payload = useDeflate ? compressed : dataBuf;

        const localHeader = Buffer.alloc(30);
        localHeader.writeUInt32LE(0x04034b50, 0);
        localHeader.writeUInt16LE(20, 4); // version needed
        localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
        localHeader.writeUInt16LE(method, 8);
        localHeader.writeUInt16LE(dosTime, 10);
        localHeader.writeUInt16LE(dosDate, 12);
        localHeader.writeUInt32LE(crc, 14);
        localHeader.writeUInt32LE(payload.length, 18);
        localHeader.writeUInt32LE(dataBuf.length, 22);
        localHeader.writeUInt16LE(nameBuf.length, 26);
        localHeader.writeUInt16LE(0, 28);

        localParts.push(localHeader, nameBuf, payload);

        const centralHeader = Buffer.alloc(46);
        centralHeader.writeUInt32LE(0x02014b50, 0);
        centralHeader.writeUInt16LE(20, 4); // version made by
        centralHeader.writeUInt16LE(20, 6); // version needed
        centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
        centralHeader.writeUInt16LE(method, 10);
        centralHeader.writeUInt16LE(dosTime, 12);
        centralHeader.writeUInt16LE(dosDate, 14);
        centralHeader.writeUInt32LE(crc, 16);
        centralHeader.writeUInt32LE(payload.length, 20);
        centralHeader.writeUInt32LE(dataBuf.length, 24);
        centralHeader.writeUInt16LE(nameBuf.length, 28);
        centralHeader.writeUInt16LE(0, 30);
        centralHeader.writeUInt16LE(0, 32);
        centralHeader.writeUInt16LE(0, 34);
        centralHeader.writeUInt16LE(0, 36);
        centralHeader.writeUInt32LE(0, 38);
        centralHeader.writeUInt32LE(offset, 42);

        centralParts.push(centralHeader, nameBuf);
        offset += localHeader.length + nameBuf.length + payload.length;
    }

    const centralBuf = Buffer.concat(centralParts);
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);
    eocd.writeUInt16LE(0, 4);
    eocd.writeUInt16LE(0, 6);
    eocd.writeUInt16LE(sorted.length, 8);
    eocd.writeUInt16LE(sorted.length, 10);
    eocd.writeUInt32LE(centralBuf.length, 12);
    eocd.writeUInt32LE(offset, 16);
    eocd.writeUInt16LE(0, 20);

    return Buffer.concat([...localParts, centralBuf, eocd]);
}

// ---------------------------------------------------------------------------
// 5. Generate all assets, manifest.json, README.txt, and ZIP
// ---------------------------------------------------------------------------
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const assets = [];
const zipEntries = [];

function sha256(buf) {
    return createHash("sha256").update(buf).digest("hex");
}

function writeAsset({ id, category, variant, format, width, height, relPath, content }) {
    const buf = Buffer.isBuffer(content) ? content : Buffer.from(content, "utf8");
    const absPath = join(OUT, relPath);
    mkdirSync(dirname(absPath), { recursive: true });
    writeFileSync(absPath, buf);
    zipEntries.push({ name: relPath, data: buf });
    assets.push({
        id,
        category,
        variant,
        format,
        width,
        height,
        path: `/brand/${relPath}`,
        url: `${BASE_URL}/${relPath}`,
        bytes: buf.length,
        sha256: sha256(buf),
    });
}

// --- A. Bare mark (mark/) ---
const markVariants = [
    ["current", "currentColor"],
    ["dark", INK.dark],
    ["light", INK.light],
    ["accent", INK.accent],
];

for (const [variant, fill] of markVariants) {
    const svg = buildEmblemSvg(fill);
    writeAsset({
        id: `emblem-${variant}-svg`,
        category: "mark",
        variant,
        format: "svg",
        width: VB_W,
        height: VB_H,
        relPath: `mark/emblem-${variant}.svg`,
        content: svg,
    });
}

for (const variant of ["dark", "light", "accent"]) {
    for (const size of [64, 256, 1024]) {
        const png = await renderSvgToPng(buildEmblemSquareSvg(INK[variant], size), size, size);
        writeAsset({
            id: `emblem-${variant}-${size}`,
            category: "mark",
            variant,
            format: "png",
            width: size,
            height: size,
            relPath: `mark/emblem-${variant}-${size}.png`,
            content: png,
        });
    }
}

// --- B. Wordmark & Lockup (wordmark/) ---
const wordmarkPngH = Math.round((2048 * WORDMARK_H) / WORDMARK_W);
const lockupPngH = Math.round((2048 * LOCKUP_H) / LOCKUP_W);

for (const variant of ["dark", "light"]) {
    const lockupSvg = buildLockupSvg(INK[variant]);
    writeAsset({
        id: `lockup-${variant}-svg`,
        category: "wordmark",
        variant: `lockup-${variant}`,
        format: "svg",
        width: Math.round(LOCKUP_W),
        height: Math.round(LOCKUP_H),
        relPath: `wordmark/lockup-${variant}.svg`,
        content: lockupSvg,
    });
    const lockupPng = await renderSvgToPng(lockupSvg, 2048, lockupPngH);
    writeAsset({
        id: `lockup-${variant}-2048`,
        category: "wordmark",
        variant: `lockup-${variant}`,
        format: "png",
        width: 2048,
        height: lockupPngH,
        relPath: `wordmark/lockup-${variant}-2048.png`,
        content: lockupPng,
    });

    const wordmarkSvg = buildWordmarkSvg(INK[variant]);
    writeAsset({
        id: `wordmark-${variant}-svg`,
        category: "wordmark",
        variant: `wordmark-${variant}`,
        format: "svg",
        width: Math.round(WORDMARK_W),
        height: Math.round(WORDMARK_H),
        relPath: `wordmark/wordmark-${variant}.svg`,
        content: wordmarkSvg,
    });
    const wordmarkPng = await renderSvgToPng(wordmarkSvg, 2048, wordmarkPngH);
    writeAsset({
        id: `wordmark-${variant}-2048`,
        category: "wordmark",
        variant: `wordmark-${variant}`,
        format: "png",
        width: 2048,
        height: wordmarkPngH,
        relPath: `wordmark/wordmark-${variant}-2048.png`,
        content: wordmarkPng,
    });
}

// --- C. App / favicon icons (icon/) ---
// Mark height 68% of canvas leaves generous 16% vertical breathing room matching apple-touch-icon.png.
const iconConfigs = [
    { variant: "dark", bg: SURFACE.dark, fg: INK.light, rounded: false },
    { variant: "light", bg: SURFACE.light, fg: INK.dark, rounded: false },
    { variant: "dark-rounded", bg: SURFACE.dark, fg: INK.light, rounded: true },
    { variant: "light-rounded", bg: SURFACE.light, fg: INK.dark, rounded: true },
];

for (const cfg of iconConfigs) {
    const svg = buildFramedIconSvg({
        bg: cfg.bg,
        fg: cfg.fg,
        rounded: cfg.rounded,
        markHeightRatio: 0.68,
    });
    writeAsset({
        id: `icon-${cfg.variant}-svg`,
        category: "icon",
        variant: cfg.variant,
        format: "svg",
        width: 1024,
        height: 1024,
        relPath: `icon/icon-${cfg.variant}.svg`,
        content: svg,
    });
    for (const size of [256, 512, 1024]) {
        const png = await renderSvgToPng(svg, size, size);
        writeAsset({
            id: `icon-${cfg.variant}-${size}`,
            category: "icon",
            variant: cfg.variant,
            format: "png",
            width: size,
            height: size,
            relPath: `icon/icon-${cfg.variant}-${size}.png`,
            content: png,
        });
    }
}

// --- D. Social avatars (social/) ---
// Mark height 58% of square keeps the sharp diagonal tips well inside circular crops (X, GitHub, HF, Discord).
const avatarConfigs = [
    { variant: "dark", bg: SURFACE.dark, fg: INK.light },
    { variant: "light", bg: SURFACE.light, fg: INK.dark },
];

for (const cfg of avatarConfigs) {
    const svg = buildFramedIconSvg({
        bg: cfg.bg,
        fg: cfg.fg,
        rounded: false,
        markHeightRatio: 0.58,
    });
    for (const size of [400, 1024]) {
        const png = await renderSvgToPng(svg, size, size);
        writeAsset({
            id: `avatar-${cfg.variant}-${size}`,
            category: "social",
            variant: cfg.variant,
            format: "png",
            width: size,
            height: size,
            relPath: `social/avatar-${cfg.variant}-${size}.png`,
            content: png,
        });
    }
}

// --- E. Machine-readable manifest.json ---
const manifest = {
    schemaVersion: "1.0.0",
    name: "Nodelike",
    legalName: "NODELIKE",
    tagline: "Independent AI systems studio and open local-AI inference lab.",
    baseUrl: BASE_URL,
    pageUrl: BASE_URL,
    zipUrl: `${BASE_URL}/nodelike-brand-kit.zip`,
    source: {
        emblem: "src/assets/emblem.svg",
        tokens: "src/styles/global.css",
        generator: "scripts/brand.mjs",
    },
    mark: {
        id: "03-neural-loop",
        name: "Neural Loop",
        description:
            "A single continuous outline folded into an N, with its return loop passing under the central diagonal. No masks, no gradients, and no internal IDs.",
        viewBox: EMBLEM_VIEWBOX,
        aspectRatio: `${VB_W}:${VB_H}`,
        strokeRatio: "7/96",
        lockupProportions: {
            emblemHeightEm: 1.48,
            gapEm: 0.62,
            wordmarkFont: "Geist Variable",
            wordmarkWeight: 500,
            wordmarkLetterSpacingEm: 0.22,
            wordmarkTextTransform: "uppercase",
        },
        clearSpace: "Minimum clear space equal to 0.5x the emblem width on all four sides.",
        minSizePx: {
            digitalMarkHeight: 16,
            digitalLockupHeight: 20,
        },
        restrictions: [
            "Never stretch, shear, rotate, or alter the aspect ratio of the Neural Loop mark.",
            "Never add drop shadows, glows, outlines, or gradients to the mark.",
            "Never recolor the mark outside the canonical dark (#14161c), light (#eceef2), or brass (#d4ae5a) inks.",
            "Never rearrange or change the spacing between the emblem and the NODELIKE wordmark in the lockup.",
        ],
    },
    colors: [
        {
            id: "basalt",
            name: "Basalt",
            cssVar: "--basalt",
            hex: TOKENS.basalt,
            role: "ground",
            usage: "Primary page ground and dark ink on stone/light surfaces.",
        },
        {
            id: "night",
            name: "Night",
            cssVar: "--night",
            hex: TOKENS.night,
            role: "ground",
            usage: "Deepest dark surface for photographic plates, hero, footer, and dark app/social icons.",
        },
        {
            id: "stone",
            name: "Stone",
            cssVar: "--stone",
            hex: TOKENS.stone,
            role: "ground",
            usage: "Canonical light cold-grey surface for light bands, icons, and light avatars.",
        },
        {
            id: "chalk",
            name: "Chalk",
            cssVar: '[data-tone="night"] --fg',
            hex: TOKENS.chalkNight,
            role: "ink",
            usage: "Primary light ink on night grounds and light brand marks.",
        },
        {
            id: "chalk-basalt",
            name: "Basalt Chalk",
            cssVar: '[data-tone="basalt"] --fg',
            hex: TOKENS.chalkBasalt,
            role: "ink",
            usage: "Primary editorial text ink on basalt grounds.",
        },
        {
            id: "brass",
            name: "Brass",
            cssVar: "--brass",
            hex: TOKENS.brass,
            role: "accent",
            usage: "Single canonical accent color on night grounds for rules, numerals, highlights, and accent marks.",
        },
        {
            id: "brass-basalt",
            name: "Basalt Brass",
            cssVar: '[data-tone="basalt"] --acc',
            hex: TOKENS.brassBasalt,
            role: "accent",
            usage: "Brass accent tuned for basalt grounds.",
        },
        {
            id: "bronze",
            name: "Dark Bronze",
            cssVar: '[data-tone="stone"] --acc',
            hex: TOKENS.bronzeStone,
            role: "accent",
            usage: "Deepened brass accent for 4.5:1+ WCAG AA contrast on stone/light surfaces.",
        },
        {
            id: "dim-basalt",
            name: "Slate Dim",
            cssVar: '[data-tone="basalt"] --dim',
            hex: TOKENS.dimBasalt,
            role: "muted",
            usage: "Secondary labels, metadata, and captions on basalt grounds.",
        },
        {
            id: "dim-night",
            name: "Night Dim",
            cssVar: '[data-tone="night"] --dim',
            hex: TOKENS.dimNight,
            role: "muted",
            usage: "Secondary labels and captions on night grounds.",
        },
        {
            id: "dim-stone",
            name: "Stone Dim",
            cssVar: '[data-tone="stone"] --dim',
            hex: TOKENS.dimStone,
            role: "muted",
            usage: "Secondary labels and captions on stone/light surfaces.",
        },
        {
            id: "code-block",
            name: "Code Slab",
            cssVar: "--code-block",
            hex: TOKENS.codeBlock,
            role: "surface",
            usage: "Lifted slab background for code blocks and technical snippets.",
        },
    ],
    typography: [
        {
            id: "serif",
            name: "Newsreader Variable",
            cssVar: "--serif",
            family: TOKENS.serif,
            package: "@fontsource-variable/newsreader",
            weights: "300..620 (optical size variable)",
            usage: "Display titles, section headings, editorial ledes, and long-form research prose.",
        },
        {
            id: "sans",
            name: "Geist Variable",
            cssVar: "--sans",
            family: TOKENS.sans,
            package: "@fontsource-variable/geist",
            weights: "450..550 (500 uppercase 0.22em tracking for wordmark)",
            usage: "Tracked NODELIKE wordmark, navigation, labels, data tables, and UI controls.",
        },
        {
            id: "mono",
            name: "Geist Mono Variable",
            cssVar: "--mono",
            family: TOKENS.mono,
            package: "@fontsource-variable/geist-mono",
            weights: "400..500 (tabular numerals, ligatures disabled)",
            usage: "Metrics, hex tokens, file paths, CLI commands, and code blocks.",
        },
        {
            id: "deva",
            name: "Tiro Devanagari Sanskrit",
            cssVar: "--deva",
            family: TOKENS.deva,
            package: "@fontsource/tiro-devanagari-sanskrit",
            weights: "400",
            usage: "Reserved for the Devanagari display lettering for Anumana.",
        },
    ],
    rules: [
        "Never use em dashes or en dashes in Nodelike copy, documentation, or marketing text. Use commas, periods, parentheses, or colons instead.",
        "Never translate or gloss Anumana as 'Sanskrit for inference' in copy or descriptions.",
        "Write 'Nodelike' in sentence case in prose. Reserve all-caps 'NODELIKE' for the tracked wordmark and legal entity name.",
        "Use the Neural Loop emblem from public/brand/mark/ as a single flat outline. Do not distort, rotate, outline, or apply gradients or drop shadows.",
        "Keep brass (#d4ae5a on night, #cfa955 on basalt, #6f4e04 on stone) as a single restrained accent for emphasis, rules, and key figures rather than body text.",
        "Maintain minimum clear space of at least 0.5x the emblem width around the mark and lockup.",
    ],
    assets,
};

const manifestJson = JSON.stringify(manifest, null, 2) + "\n";
writeFileSync(join(OUT, "manifest.json"), manifestJson);
zipEntries.push({ name: "manifest.json", data: Buffer.from(manifestJson, "utf8") });

// --- F. README.txt (inside ZIP) ---
const readmeTxt = [
    "NODELIKE BRAND KIT",
    "==================",
    "",
    "Canonical brand hub: https://nodelike.com/brand",
    "Machine-readable manifest: https://nodelike.com/brand/manifest.json",
    "",
    "Contents",
    "--------",
    "- mark/       Bare Neural Loop emblem SVGs (currentColor, dark, light, brass accent)",
    "              and transparent square PNGs at 64, 256, and 1024 px.",
    "- wordmark/   Outlined Geist 500 horizontal lockups and standalone NODELIKE wordmarks",
    "              as standalone SVGs (no external font required) and 2048 px wide PNGs.",
    "- icon/       Square and rounded-square app/favicon icons on Night (#0a0b0f) and",
    "              Stone (#c5c9cf) as SVGs and PNGs at 256, 512, and 1024 px.",
    "- social/     Circular-crop-safe avatars at 400 and 1024 px for X, GitHub, Hugging Face,",
    "              and Discord.",
    "- manifest.json  Structured JSON with exact colors, typography, geometry, rules, and",
    "                 SHA-256 hashes for every asset.",
    "",
    "Color Tokens (from nodelike.com)",
    "--------------------------------",
    `Basalt (primary ground / dark ink): ${TOKENS.basalt}`,
    `Night (deep surface / dark icon):   ${TOKENS.night}`,
    `Stone (light surface / light icon): ${TOKENS.stone}`,
    `Chalk (light ink on dark):          ${TOKENS.chalkNight}`,
    `Brass (accent on night):            ${TOKENS.brass}`,
    `Dark Bronze (accent on stone):      ${TOKENS.bronzeStone}`,
    "",
    "Usage Rules",
    "-----------",
    "1. Never distort, rotate, outline, or apply gradients or shadows to the Neural Loop mark.",
    "2. Keep minimum clear space of at least 0.5x the emblem width on all sides.",
    "3. Use Nodelike in prose; reserve all-caps NODELIKE for the wordmark and legal name.",
    "4. Never use em dashes or en dashes in Nodelike copy or documentation.",
    "5. Do not gloss Anumana as 'Sanskrit for inference'.",
    "",
    "Contact: contact@nodelike.com",
    "",
].join("\n");

zipEntries.push({ name: "README.txt", data: Buffer.from(readmeTxt, "utf8") });

// --- G. Deterministic ZIP archive ---
const zipBuf = buildDeterministicZip(zipEntries);
const zipPath = join(OUT, "nodelike-brand-kit.zip");
writeFileSync(zipPath, zipBuf);

console.log(
    `brand: generated ${assets.length} assets + manifest.json + nodelike-brand-kit.zip (${(zipBuf.length / 1024).toFixed(1)} KB) in public/brand/`,
);
