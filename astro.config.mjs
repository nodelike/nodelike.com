import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import { basaltBrass } from "./src/lib/shiki-basalt-brass.mjs";
import { rehypeTables } from "./src/lib/rehype-tables.mjs";

// Report figures and social cards are drawn as pages (src/figures) and shipped as prints of
// them, so their routes exist only while developing.
const cards = ["nodelike", "report-01", "report-02", "report-03", "research", "upstream"];
const figures = {
    name: "figures",
    hooks: {
        "astro:config:setup": ({ command, injectRoute }) => {
            if (command !== "dev") return;
            injectRoute({ pattern: "/figures/quantcliff-qwen4-curve", entrypoint: "./src/figures/quantcliff-qwen4-curve.astro" });
            for (const card of cards) {
                injectRoute({ pattern: `/figures/cards/${card}`, entrypoint: `./src/figures/cards/${card}.astro` });
            }
        },
    },
};

export default defineConfig({
    site: "https://nodelike.com",
    integrations: [figures],
    output: "static",
    trailingSlash: "never",
    build: { format: "file" },
    markdown: {
        // smartypants off: keeps "--flags" and "1--2" literal, never converted to dashes.
        processor: unified({ smartypants: false, rehypePlugins: [rehypeTables] }),
        shikiConfig: { theme: basaltBrass, wrap: false },
    },
});
