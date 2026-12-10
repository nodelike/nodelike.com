// Prints the still plates from the same shader the live hero runs.
//
//   npm run plates
//
// then open the address it prints in any WebGL2 browser (add ?only=plate-stair
// to print one). Each plate is drawn once at full size and saved over its JPEG
// in src/assets/plates. The page says when all of them are down; stop the
// script after that.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const PORT = Number(process.env.PORT ?? 4878);
const SHADER = new URL("../src/art/observatory.js", import.meta.url);
const OUT = new URL("../src/assets/plates/", import.meta.url);

// One light for every plate: low and brass, an hour or so before the meridian,
// on wet basalt under a few stars. Spelled out in full, so a change to the
// shader's defaults (which the live hero uses) never moves a printed plate.
const light = { sky: 0, hour: -50, decl: -12, exposure: 1.5, gamma: 1.12, key: 2.9, fill: 1.25, wet: 1, brass: "#e9c97e" };
// Night, for the plates that stand on black: the shadows fall away to nothing.
const night = { ...light, shadow: "#07080b", stone: "#4a4f5d", burn: 0.55, stars: 1 };
// Dusk, for the plates that hang on the page: the shadows are the page's own basalt, so the picture has no edge.
const dusk = { ...light, shadow: "#14161c", stone: "#535865", burn: 0.3, stars: 0.6 };

const PLATES = [
    {
        name: "hero-wide",
        size: [3520, 1600],
        view: { ...night, aa: 2, refAspect: 2.2, ro: [0, 1.35, -27], ta: [0, 5.6, 0], fl: 1.5, shift: [0, -0.02] },
    },
    {
        name: "hero-tall",
        size: [1800, 2400],
        view: { ...night, aa: 2, refAspect: 1.6, ro: [0, 1.35, -28], ta: [0, 5.6, 0], fl: 0.9, shift: [0, 0.1] },
    },
    {
        name: "plate-gnomon",
        size: [2880, 1440],
        view: { ...night, hour: -30, aa: 3, refAspect: 2.0, ro: [-40, 1.5, 0.5], ta: [0, 4.0, 0.5], fl: 1.9, shift: [0, 0.1] },
    },
    {
        name: "plate-stair",
        size: [2000, 2500],
        view: { ...dusk, aa: 3, refAspect: 0.8, ro: [0, 1.35, -24], ta: [0, 5.2, 0], fl: 2.6, shift: [0, 0] },
    },
    {
        name: "plate-instrument",
        size: [2400, 1500],
        view: { ...dusk, aa: 3, refAspect: 1.6, ro: [-17, 3.2, -21], ta: [0, 4.2, 1], fl: 1.7, shift: [0, 0] },
    },
];

const PAGE = `<!doctype html>
<meta charset="utf-8" />
<title>Nodelike plates</title>
<style>
    body { margin: 2rem; background: #0a0b0f; color: #eceef2; font: 14px/1.7 ui-monospace, Menlo, monospace; }
</style>
<pre id="log">Printing…</pre>
<script type="module">
    import { createObservatory } from "/observatory.js";
    const log = (line) => { document.getElementById("log").textContent += "\\n" + line; };
    const only = new URLSearchParams(location.search).get("only");
    const plates = (await (await fetch("/plates.json")).json()).filter((p) => !only || only.split(",").includes(p.name));
    for (const { name, size: [w, h], view } of plates) {
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const plate = createObservatory(canvas, { keepBuffer: true });
        if (!plate) { log(name + ": this browser has no WebGL2"); break; }
        plate.render(view);
        plate.gl.finish();
        const png = await new Promise((done) => canvas.toBlob(done, "image/png"));
        plate.destroy();
        const saved = await (await fetch("/save/" + name, { method: "PUT", body: png })).json();
        log(name + "  " + w + " x " + h + "  " + (saved.error ?? Math.round(saved.bytes / 1024) + " KB"));
    }
    log("Done.");
    window.DONE = true;
</script>
`;

const send = (res, status, type, body) => {
    res.writeHead(status, { "content-type": type, "cache-control": "no-store" });
    res.end(body);
};

createServer(async (req, res) => {
    try {
        const { pathname } = new URL(req.url ?? "/", "http://localhost");
        if (req.method === "GET" && pathname === "/") return send(res, 200, "text/html; charset=utf-8", PAGE);
        if (req.method === "GET" && pathname === "/observatory.js") {
            return send(res, 200, "text/javascript; charset=utf-8", await readFile(SHADER));
        }
        if (req.method === "GET" && pathname === "/plates.json") {
            return send(res, 200, "application/json", JSON.stringify(PLATES));
        }
        const plate = PLATES.find((p) => pathname === `/save/${p.name}`);
        if (req.method === "PUT" && plate) {
            const chunks = [];
            for await (const chunk of req) chunks.push(chunk);
            const file = fileURLToPath(new URL(`${plate.name}.jpg`, OUT));
            const { size } = await sharp(Buffer.concat(chunks))
                .jpeg({ quality: 95, chromaSubsampling: "4:4:4", mozjpeg: true })
                .toFile(file);
            console.log(`${plate.name}.jpg  ${Math.round(size / 1024)} KB`);
            return send(res, 200, "application/json", JSON.stringify({ bytes: size }));
        }
        send(res, 404, "text/plain", "Not found");
    } catch (error) {
        send(res, 500, "application/json", JSON.stringify({ error: String(error?.message ?? error) }));
    }
}).listen(PORT, "127.0.0.1", () => {
    console.log(`Open http://127.0.0.1:${PORT} to print ${PLATES.length} plates into src/assets/plates`);
});
