import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { site } from "../data/site";
import { isoDate, reportHref } from "../lib/format";

export const GET: APIRoute = async () => {
    const reports = await getCollection("reports", ({ data }) => !data.draft);
    const pages: { path: string; lastmod?: string }[] = [
        { path: "/" },
        { path: "/research" },
        { path: "/upstream" },
        { path: "/brand" },
        ...reports.map((entry) => ({ path: reportHref(entry.id), lastmod: isoDate(entry.data.publishedAt) })),
        { path: "/privacy" },
        { path: "/terms" },
    ];
    const urls = pages
        .map(({ path, lastmod }) => {
            const loc = new URL(path, site.url).href;
            return `  <url><loc>${loc}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`;
        })
        .join("\n");
    const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
    return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
