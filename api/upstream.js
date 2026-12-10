// Vercel Serverless Function: live upstream PR ledger with edge caching and snapshot fallback.
import { readFileSync } from "node:fs";
import { fetchLiveUpstream, summarizeUpstream } from "../src/lib/upstream-sync.mjs";

const BUNDLED_SNAPSHOT = JSON.parse(
    readFileSync(new URL("../src/data/upstream-snapshot.json", import.meta.url), "utf8"),
);

export default async function handler(req, res) {
    const method = (req?.method || "GET").toUpperCase();
    if (method !== "GET" && method !== "HEAD") {
        res.statusCode = 405;
        res.setHeader("Allow", "GET, HEAD");
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ error: "Method not allowed" }));
        return;
    }

    let payload;
    let source = "live";
    let cacheControl = "public, s-maxage=1800, stale-while-revalidate=86400";

    try {
        const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";
        const { summary } = await fetchLiveUpstream({
            token,
            fallbackSnapshot: BUNDLED_SNAPSHOT,
        });
        payload = summary;
    } catch {
        payload = summarizeUpstream(BUNDLED_SNAPSHOT);
        source = "snapshot";
        cacheControl = "public, s-maxage=300, stale-while-revalidate=3600";
    }

    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", cacheControl);
    res.setHeader("X-Upstream-Source", source);

    if (method === "HEAD") {
        res.end();
        return;
    }
    res.end(JSON.stringify(payload));
}
