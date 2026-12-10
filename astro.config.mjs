import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import { basaltBrass } from "./src/lib/shiki-basalt-brass.mjs";
import { rehypeTables } from "./src/lib/rehype-tables.mjs";

// Report figures are drawn as pages (src/figures) and shipped as prints of them,
// so their routes exist only while developing.
const figures = {
    name: "figures",
    hooks: {
        "astro:config:setup": ({ command, injectRoute }) => {
            if (command !== "dev") return;
            injectRoute({ pattern: "/figures/quantcliff-qwen4-curve", entrypoint: "./src/figures/quantcliff-qwen4-curve.astro" });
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
