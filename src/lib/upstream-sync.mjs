// Shared live GitHub upstream ledger fetcher, normalizer, and summarizer.
// Used by both the build-time sync script and the Vercel /api/upstream function.
import { COAUTHORED_MERGES, UPSTREAM_NOTES } from "../data/upstream-notes.mjs";

export const AUTHOR = "nodelike";

// Ordered allowlist of tracked open inference and systems repositories.
// Only repos with at least one open or merged PR count toward projects and engines.
export const TRACKED_REPOS = [
    ["NVIDIA/hyperflare-inference", "Hyperflare"],
    ["turboderp-org/exllamav3", "ExLlamaV3"],
    ["vllm-project/vllm", "vLLM"],
    ["flashinfer-ai/flashinfer", "FlashInfer"],
    ["sgl-project/sglang", "SGLang"],
    ["ml-explore/mlx-lm", "mlx-lm"],
    ["ggml-org/llama.cpp", "llama.cpp"],
    ["jundot/omlx", "oMLX"],
    ["sybil-solutions/local-ai-registry", "local-ai-registry"],
    ["local-inference-lab/flashinfer", "FlashInfer (LIL)"],
    ["local-inference-lab/hyperflare-recipes", "Hyperflare Recipes"],
    ["vllm-project/vllm-omni", "vLLM-Omni"],
    ["kvcache-ai/ktransformers", "KTransformers"],
    ["NVIDIA/TensorRT-LLM", "TensorRT-LLM"],
    ["huggingface/transformers", "Transformers"],
];

const REPO_META = new Map(
    TRACKED_REPOS.map(([repo, engine], index) => [repo.toLowerCase(), { repo, engine, index }]),
);

const NOTES_BY_KEY = new Map(
    Object.entries(UPSTREAM_NOTES).map(([key, note]) => [key.toLowerCase(), note]),
);

const STATUS_RANK = { merged: 0, approved: 1, open: 2 };
const USER_AGENT = "nodelike-site/upstream-sync";

/** Replace em and en dashes with clean ASCII punctuation and collapse extra spaces. */
export function sanitizeText(value) {
    if (!value) return "";
    return String(value)
        .replace(/(\d)\s*[\u2013\u2014]\s*(\d)/g, "$1-$2")
        .replace(/\s*[\u2013\u2014]\s*/g, ", ")
        .replace(/\s+/g, " ")
        .trim();
}

/** Infer a clean ledger kind for PRs not listed in upstream-notes.mjs. */
export function inferKind(title, repo = "") {
    if (String(repo).toLowerCase() === "sybil-solutions/local-ai-registry") {
        return "Recipe";
    }
    const text = String(title || "").trim();
    if (/^(?:\[[^\]]*\bperf\b[^\]]*\]|\bperf(?:\([^)]*\))?\s*:)/i.test(text)) {
        return "Perf";
    }
    if (/^(?:\[[^\]]*\b(?:bug)?fix\b[^\]]*\]|\b(?:bug)?fix(?:\([^)]*\))?\s*:)/i.test(text)) {
        return "Fix";
    }
    if (/^(?:\[[^\]]*\brecipe\b[^\]]*\]|\brecipe(?:\([^)]*\))?\s*:)/i.test(text) || /\brecipe\b/i.test(text)) {
        return "Recipe";
    }
    if (/^(?:\[[^\]]*\b(?:feat(?:ure)?|add|support)\b[^\]]*\]|\b(?:feat(?:ure)?|add|support)(?:\([^)]*\))?(?:\s*:|\s+))/i.test(text)) {
        return "Feature";
    }
    return "Fix";
}

function buildSearchQuery() {
    const repoQualifiers = TRACKED_REPOS.map(([repo]) => `repo:${repo}`).join(" ");
    return `is:pr author:${AUTHOR} ${repoQualifiers}`;
}

async function fetchJson(url, options, timeoutMs, fetchImpl) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetchImpl(url, { ...options, signal: controller.signal });
        const text = await res.text();
        let data = null;
        try {
            data = text ? JSON.parse(text) : null;
        } catch {
            data = null;
        }
        return { ok: res.ok, status: res.status, headers: res.headers, data, text };
    } finally {
        clearTimeout(timer);
    }
}

function isApprovedFromOpinionatedReviews(reviews) {
    if (!Array.isArray(reviews) || reviews.length === 0) return false;
    let hasApproval = false;
    for (const review of reviews) {
        const state = review?.state;
        if (state === "CHANGES_REQUESTED") return false;
        if (state === "APPROVED") hasApproval = true;
    }
    return hasApproval;
}

function isApprovedFromRestReviews(reviews) {
    if (!Array.isArray(reviews) || reviews.length === 0) return false;
    const latestByUser = new Map();
    for (const review of reviews) {
        const state = review?.state;
        if (state !== "APPROVED" && state !== "CHANGES_REQUESTED" && state !== "DISMISSED") {
            continue;
        }
        const reviewer = review?.user?.login;
        if (!reviewer) continue;
        latestByUser.set(reviewer.toLowerCase(), state);
    }
    const states = [...latestByUser.values()];
    return states.includes("APPROVED") && !states.includes("CHANGES_REQUESTED");
}

const GRAPHQL_QUERY = `
query UpstreamLedger($q: String!, $after: String) {
  search(query: $q, type: ISSUE, first: 100, after: $after) {
    pageInfo {
      hasNextPage
      endCursor
    }
    nodes {
      ... on PullRequest {
        repository { nameWithOwner }
        number
        title
        state
        isDraft
        merged
        mergedAt
        createdAt
        reviewDecision
        latestOpinionatedReviews(first: 20) {
          nodes {
            state
            author { login }
          }
        }
      }
    }
  }
}
`;

async function fetchViaGraphQL(token, timeoutMs, fetchImpl) {
    const q = buildSearchQuery();
    const rawPrs = [];
    let after = null;

    for (let page = 0; page < 5; page += 1) {
        const res = await fetchJson(
            "https://api.github.com/graphql",
            {
                method: "POST",
                headers: {
                    Accept: "application/vnd.github+json",
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                    "User-Agent": USER_AGENT,
                },
                body: JSON.stringify({ query: GRAPHQL_QUERY, variables: { q, after } }),
            },
            timeoutMs,
            fetchImpl,
        );

        if (!res.ok) {
            const err = new Error(`GitHub GraphQL HTTP ${res.status}`);
            err.status = res.status;
            throw err;
        }
        if (Array.isArray(res.data?.errors) && res.data.errors.length > 0) {
            const msg = res.data.errors.map((e) => e.message).join("; ");
            const err = new Error(`GitHub GraphQL error: ${msg}`);
            err.status = 502;
            throw err;
        }

        const search = res.data?.data?.search;
        const nodes = Array.isArray(search?.nodes) ? search.nodes : [];
        for (const node of nodes) {
            if (!node || !node.repository?.nameWithOwner) continue;
            if (node.isDraft) continue;
            const isMerged = Boolean(node.merged || node.mergedAt);
            const isOpen = node.state === "OPEN";
            if (!isMerged && !isOpen) continue;

            let status = "open";
            if (isMerged) {
                status = "merged";
            } else if (
                node.reviewDecision === "APPROVED" ||
                (node.reviewDecision !== "CHANGES_REQUESTED" &&
                    isApprovedFromOpinionatedReviews(node.latestOpinionatedReviews?.nodes))
            ) {
                status = "approved";
            }

            rawPrs.push({
                repo: node.repository.nameWithOwner,
                number: node.number,
                title: node.title,
                status,
                mergedAt: node.mergedAt || null,
                createdAt: node.createdAt || null,
            });
        }

        if (!search?.pageInfo?.hasNextPage || !search?.pageInfo?.endCursor) {
            break;
        }
        after = search.pageInfo.endCursor;
    }

    return rawPrs;
}

async function mapWithConcurrency(items, limit, worker) {
    const results = new Array(items.length);
    let cursor = 0;

    async function run() {
        while (cursor < items.length) {
            const idx = cursor;
            cursor += 1;
            results[idx] = await worker(items[idx], idx);
        }
    }

    const workers = Array.from({ length: Math.min(limit, items.length) }, () => run());
    await Promise.all(workers);
    return results;
}

async function fetchViaRest(token, timeoutMs, fetchImpl, fallbackStatusByKey) {
    const q = buildSearchQuery();
    const headers = {
        Accept: "application/vnd.github+json",
        "User-Agent": USER_AGENT,
        "X-GitHub-Api-Version": "2022-11-28",
    };
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const candidates = [];
    for (let page = 1; page <= 5; page += 1) {
        const url = `https://api.github.com/search/issues?q=${encodeURIComponent(q)}&per_page=100&page=${page}`;
        const res = await fetchJson(url, { method: "GET", headers }, timeoutMs, fetchImpl);
        if (!res.ok) {
            const err = new Error(`GitHub REST search HTTP ${res.status}`);
            err.status = res.status;
            throw err;
        }

        const items = Array.isArray(res.data?.items) ? res.data.items : [];
        for (const item of items) {
            if (!item || !item.pull_request || item.draft) continue;
            const repoUrl = String(item.repository_url || "");
            const repo = repoUrl.replace(/^https:\/\/api\.github\.com\/repos\//i, "");
            const meta = REPO_META.get(repo.toLowerCase());
            if (!meta) continue;

            const mergedAt = item.pull_request?.merged_at || null;
            const isMerged = Boolean(mergedAt);
            const isOpen = item.state === "open";
            if (!isMerged && !isOpen) continue;

            candidates.push({
                repo: meta.repo,
                number: item.number,
                title: item.title,
                isMerged,
                mergedAt,
                createdAt: item.created_at || null,
            });
        }

        if (items.length < 100 || candidates.length >= (res.data?.total_count || 0)) {
            break;
        }
    }

    const openCandidates = candidates.filter((c) => !c.isMerged);
    const approvalMap = new Map();

    await mapWithConcurrency(openCandidates, 4, async (pr) => {
        const key = `${pr.repo}#${pr.number}`.toLowerCase();
        const url = `https://api.github.com/repos/${pr.repo}/pulls/${pr.number}/reviews?per_page=100`;
        try {
            const res = await fetchJson(url, { method: "GET", headers }, timeoutMs, fetchImpl);
            if (res.ok && Array.isArray(res.data)) {
                approvalMap.set(key, isApprovedFromRestReviews(res.data));
            } else if (fallbackStatusByKey.get(key) === "approved") {
                approvalMap.set(key, true);
            }
        } catch {
            if (fallbackStatusByKey.get(key) === "approved") {
                approvalMap.set(key, true);
            }
        }
    });

    return candidates.map((c) => {
        const key = `${c.repo}#${c.number}`.toLowerCase();
        const status = c.isMerged ? "merged" : approvalMap.get(key) ? "approved" : "open";
        return {
            repo: c.repo,
            number: c.number,
            title: c.title,
            status,
            mergedAt: c.mergedAt,
            createdAt: c.createdAt,
        };
    });
}

/** Normalize, filter to allowlist, apply curated notes, sanitize dashes, and sort deterministically. */
export function normalizePrs(rawPrs) {
    const deduped = new Map();

    for (const raw of rawPrs) {
        const meta = REPO_META.get(String(raw?.repo || "").toLowerCase());
        if (!meta) continue;
        const number = Number(raw.number);
        if (!Number.isInteger(number) || number <= 0) continue;

        const key = `${meta.repo}#${number}`.toLowerCase();
        const note = NOTES_BY_KEY.get(key);
        const status = raw.status === "merged" || raw.status === "approved" ? raw.status : "open";
        const kind = note?.kind || inferKind(raw.title, meta.repo);
        const title = sanitizeText(note?.title || raw.title || `Pull request #${number}`);
        const proof = sanitizeText(note?.proof || "");

        deduped.set(key, {
            pr: {
                repo: meta.repo,
                number,
                engine: meta.engine,
                kind,
                title,
                proof,
                status,
            },
            repoIndex: meta.index,
            mergedAt: raw.mergedAt || "",
            createdAt: raw.createdAt || "",
        });
    }

    const items = [...deduped.values()];
    items.sort((a, b) => {
        const statusDiff = STATUS_RANK[a.pr.status] - STATUS_RANK[b.pr.status];
        if (statusDiff !== 0) return statusDiff;
        if (a.pr.status === "merged" && a.mergedAt !== b.mergedAt) {
            return b.mergedAt.localeCompare(a.mergedAt);
        }
        if (a.repoIndex !== b.repoIndex) return a.repoIndex - b.repoIndex;
        return b.pr.number - a.pr.number;
    });

    return items.map((item) => item.pr);
}

/** Compute live summary payload shape returned by /api/upstream and templates. */
export function summarizeUpstream(snapshot) {
    const prs = Array.isArray(snapshot?.prs) ? snapshot.prs : [];
    const checkedAt = String(snapshot?.checkedAt || new Date().toISOString().slice(0, 10));
    const merged = prs.filter((p) => p.status === "merged").length;
    const approved = prs.filter((p) => p.status === "approved").length;
    const open = prs.filter((p) => p.status === "open").length;
    const projects = new Set(prs.map((p) => p.repo)).size;
    const engines = [...new Set(prs.map((p) => p.engine))];

    return {
        checkedAt,
        total: prs.length,
        merged,
        approved,
        open,
        projects,
        engines,
        prs,
    };
}

/** Fetch live upstream PRs from GitHub (GraphQL when token present, REST fallback otherwise). */
export async function fetchLiveUpstream({
    token = "",
    fetchImpl = fetch,
    timeoutMs = 12000,
    fallbackSnapshot = null,
} = {}) {
    const fallbackStatusByKey = new Map();
    if (Array.isArray(fallbackSnapshot?.prs)) {
        for (const pr of fallbackSnapshot.prs) {
            fallbackStatusByKey.set(`${pr.repo}#${pr.number}`.toLowerCase(), pr.status);
        }
    }

    let rawPrs;
    let transport = "rest";
    const cleanToken = String(token || "").trim();

    if (cleanToken) {
        try {
            rawPrs = await fetchViaGraphQL(cleanToken, timeoutMs, fetchImpl);
            transport = "graphql";
        } catch (err) {
            if (err?.status === 401) {
                rawPrs = await fetchViaRest("", timeoutMs, fetchImpl, fallbackStatusByKey);
                transport = "rest";
            } else {
                throw err;
            }
        }
    } else {
        rawPrs = await fetchViaRest("", timeoutMs, fetchImpl, fallbackStatusByKey);
        transport = "rest";
    }

    const prs = normalizePrs([...rawPrs, ...COAUTHORED_MERGES]);
    const checkedAt = new Date().toISOString().slice(0, 10);
    return {
        snapshot: { checkedAt, prs },
        summary: summarizeUpstream({ checkedAt, prs }),
        transport,
    };
}
