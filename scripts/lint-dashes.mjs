// Rule #77: fail the build if an em dash or en dash reaches source or built output.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const DASHES = ["\u2014", "\u2013"];
const roots = ["src", "public", "dist", "scripts", "api", ".github", "README.md", "astro.config.mjs", "vercel.json", "package.json"];
const textExt = /\.(astro|md|mdx|ts|mjs|js|json|css|html|xml|txt|svg|yml|yaml)$/;
// Bundled scripts are compiled from src (scanned above) plus third-party packages such as
// posthog-js, whose console messages are not ours to rewrite. Built HTML and CSS still count.
const vendored = /^dist[\\/]_astro[\\/].*\.js$/;
const hits = [];

function scan(path) {
    let st;
    try { st = statSync(path); } catch { return; }
    if (st.isDirectory()) {
        for (const name of readdirSync(path)) scan(join(path, name));
        return;
    }
    if (!textExt.test(path) || vendored.test(path)) return;
    const lines = readFileSync(path, "utf8").split("\n");
    lines.forEach((line, i) => { if (DASHES.some((d) => line.includes(d))) hits.push(`${path}:${i + 1}`); });
}

roots.forEach(scan);
if (hits.length) {
    console.error(`em/en dash found in ${hits.length} place(s):\n` + hits.join("\n"));
    process.exit(1);
}
console.log("lint-dashes: 0 em or en dashes across src, public, scripts, dist");
