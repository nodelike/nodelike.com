// Build-time upstream PR sync.
// Fetches live PR status from GitHub and writes src/data/upstream-snapshot.json.
// If GitHub is unreachable or rate-limited, keeps the existing snapshot so builds never fail offline.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fetchLiveUpstream } from "../src/lib/upstream-sync.mjs";

const SNAPSHOT_PATH = resolve(new URL("../src/data/upstream-snapshot.json", import.meta.url).pathname);

function resolveToken() {
    const envToken = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";
    if (envToken.trim()) return envToken.trim();
    try {
        return execFileSync("gh", ["auth", "token"], {
            encoding: "utf8",
            timeout: 5000,
            stdio: ["ignore", "pipe", "ignore"],
        }).trim();
    } catch {
        return "";
    }
}

function readExistingSnapshot() {
    if (!existsSync(SNAPSHOT_PATH)) return null;
    try {
        return JSON.parse(readFileSync(SNAPSHOT_PATH, "utf8"));
    } catch {
        return null;
    }
}

async function main() {
    const existing = readExistingSnapshot();
    const token = resolveToken();

    try {
        const { snapshot, summary, transport } = await fetchLiveUpstream({
            token,
            fallbackSnapshot: existing,
        });

        writeFileSync(SNAPSHOT_PATH, `${JSON.stringify(snapshot, null, 4)}\n`, "utf8");
        console.log(
            `sync-upstream: ${summary.total} PRs across ${summary.projects} projects (${summary.merged} merged, ${summary.approved} approved, ${summary.open} open) via ${transport}`,
        );
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (existing) {
            console.warn(`sync-upstream: warning: ${message}; keeping existing src/data/upstream-snapshot.json`);
            return;
        }
        console.error(`sync-upstream: fatal: ${message} and no existing snapshot found`);
        process.exit(1);
    }
}

await main();
