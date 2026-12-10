import type { PostHog } from "posthog-js";

// Shared with sikemux.com: one EU PostHog project, told apart by $host and the site property.
const KEY: string | undefined = import.meta.env.PUBLIC_POSTHOG_KEY;
const HOST: string = import.meta.env.PUBLIC_POSTHOG_HOST || "/m";
const SITE_HOST = "nodelike.com";

const TAGS_KEY = "nodelike-tags";
const TAG_NAMES = ["ref", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];

let client: Promise<PostHog> | null = null;

// Kept for the tab, so a click on a later page still says where the visitor came from.
function arrivalTags(): Record<string, string> {
    const params = new URLSearchParams(location.search);
    const fromLink = Object.fromEntries(TAG_NAMES.flatMap((name) => (params.has(name) ? [[name, params.get(name)!]] : [])));
    try {
        if (Object.keys(fromLink).length) sessionStorage.setItem(TAGS_KEY, JSON.stringify(fromLink));
        return JSON.parse(sessionStorage.getItem(TAGS_KEY) ?? "{}");
    } catch {
        return fromLink;
    }
}

// Only the production site reports: local dev, previews, and builds without a key stay silent.
function analytics(): Promise<PostHog> | null {
    if (!KEY || !import.meta.env.PROD || location.hostname !== SITE_HOST) return null;
    client ??= import("posthog-js").then(({ default: posthog }) => {
        const tags = arrivalTags();
        posthog.init(KEY, {
            api_host: HOST,
            ui_host: "https://eu.posthog.com",
            defaults: "2026-05-30",
            cookieless_mode: "always",
            person_profiles: "identified_only",
            capture_pageview: true,
            capture_pageleave: true,
            autocapture: false,
            disable_session_recording: true,
            capture_performance: false,
            advanced_disable_flags: true,
            loaded: (loaded) => {
                loaded.register({ site: "nodelike", ...tags });
            },
        });
        return posthog;
    });
    return client;
}

export function startAnalytics() {
    void analytics();
}

// Sent at once by beacon: an outbound click navigates away before a batched queue would flush.
export function capture(event: string, properties: Record<string, unknown> = {}) {
    void analytics()?.then((posthog) => posthog.capture(event, properties, { transport: "sendBeacon", send_instantly: true }));
}
