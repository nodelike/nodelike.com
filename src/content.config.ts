import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const finding = z.object({
    metric: z.string(),
    label: z.string(),
    detail: z.string(),
    tone: z.enum(["cliff", "pass", "warn", "accent"]).default("accent"),
});

const link = z.object({ label: z.string(), href: z.url() });

const reports = defineCollection({
    loader: glob({ pattern: "**/*.md", base: "./src/content/reports" }),
    schema: ({ image }) =>
        z.object({
            number: z.number().int().positive(),
            title: z.string(),
            shortTitle: z.string(),
            description: z.string(),
            summary: z.string(),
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
            findings: z.array(finding).min(1),
            links: z.array(link).default([]),
            tags: z.array(z.string()).default([]),
            draft: z.boolean().default(false),
        }),
});

export const collections = { reports };
