import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { trackIds } from "./data/tracks";

const finding = z.object({
    metric: z.string(),
    label: z.string(),
    detail: z.string(),
    tone: z.enum(["cliff", "pass", "warn", "accent"]).default("accent"),
});

const highlight = z.object({ metric: z.string(), label: z.string() });

const link = z.object({ label: z.string(), href: z.url() });

const reports = defineCollection({
    loader: glob({ pattern: "**/*.md", base: "./src/content/reports" }),
    schema: ({ image }) =>
        z.object({
            number: z.number().int().positive(),
            /** The lane the report belongs to, by its key in src/data/tracks.ts. */
            track: z.enum(trackIds),
            title: z.string(),
            shortTitle: z.string(),
            description: z.string(),
            summary: z.string(),
            /** A sentence or two in plain words under the title. A report without one opens on its summary. */
            deck: z.string().optional(),
            /** The figures a reader should leave with, set as a strip under the deck. An even count sits best. */
            highlights: z.array(highlight).max(4).default([]),
            publishedAt: z.coerce.date(),
            model: z.string(),
            tasksRun: z.string(),
            engines: z.array(z.string()),
            hardware: z.array(z.string()),
            benchmark: z.string(),
            /** The figure the report opens on, by its name in src/components/charts. Charts are drawn, never pictured. */
            figure: z.string().optional(),
            /** A photograph to open on instead, for a report with no chart to lead it. */
            hero: image().optional(),
            heroAlt: z.string().optional(),
            ogImage: z.string(),
            ogImageAlt: z.string(),
            ogImageWidth: z.number().default(2400),
            ogImageHeight: z.number().default(1350),
            /** What the link says where it is shared, when that should be plainer than the page's own title and description. */
            ogTitle: z.string().optional(),
            ogDescription: z.string().optional(),
            findings: z.array(finding).min(1),
            links: z.array(link).default([]),
            tags: z.array(z.string()).default([]),
            draft: z.boolean().default(false),
        }),
});

export const collections = { reports };
