// Prints the social cards. Each card is drawn as a page under /figures/cards, served only by
// `npm run dev` (see src/figures/cards and astro.config.mjs). Capture each page at 1200 x 630
// and 2x, save the captures in one folder under the card's name (nodelike.png, report-01.png,
// report-02.png, report-03.png, research.png, upstream.png), and hand that folder to this script:
//
//   npm run cards -- path/to/captures
//
// Every capture found is brought down to 1200 x 630 and saved as public/images/og-<print>.jpg.
// The chroma is kept at full resolution so that brass type on basalt stays sharp.
//
// A print is named after its card. A card that was drawn again from nothing takes a new name
// (report-02 is on its second drawing), so that no chat app which keeps a preview by its address
// can go on showing the old one. Name the new file in the page's ogImage too.
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import sharp from "sharp";

const CARDS = { nodelike: "nodelike", "report-01": "report-01", "report-02": "report-02-v2", "report-03": "report-03", research: "research", upstream: "upstream" };
const WIDTH = 1200;
const HEIGHT = 630;
const QUALITY = 90;

const folder = process.argv[2];
if (!folder) {
    console.error("usage: npm run cards -- <folder of 2x captures>");
    process.exit(1);
}

let printed = 0;
for (const [card, name] of Object.entries(CARDS)) {
    const capture = resolve(folder, `${card}.png`);
    if (!existsSync(capture)) {
        console.warn(`cards: no capture for ${card}, left as it is`);
        continue;
    }
    const { width, height } = await sharp(capture).metadata();
    if (width !== WIDTH * 2 || height !== HEIGHT * 2) {
        console.error(`cards: ${capture} is ${width} x ${height}, expected ${WIDTH * 2} x ${HEIGHT * 2}`);
        process.exit(1);
    }
    const print = `public/images/og-${name}.jpg`;
    const { size } = await sharp(capture)
        .resize(WIDTH, HEIGHT, { kernel: "lanczos3" })
        .jpeg({ quality: QUALITY, chromaSubsampling: "4:4:4", mozjpeg: true })
        .toFile(print);
    console.log(`cards: ${print}  ${WIDTH} x ${HEIGHT}  ${(size / 1024).toFixed(1)} KB`);
    printed += 1;
}
if (printed === 0) process.exit(1);
