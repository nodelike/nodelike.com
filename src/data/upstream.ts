// Upstream ledger backed by the live build-time GitHub snapshot (scripts/sync-upstream.mjs)
// and refreshed at runtime via /api/upstream on Vercel.
import snapshot from "./upstream-snapshot.json";

export type PrStatus = "merged" | "approved" | "open";
export type PrKind = "Fix" | "Feature" | "Perf" | "Recipe";

export const statusLabel: Record<PrStatus, string> = {
    merged: "Merged",
    approved: "Approved",
    open: "Open",
};

export interface UpstreamPr {
    repo: string;
    number: number;
    engine: string;
    kind: PrKind;
    title: string;
    proof: string;
    status: PrStatus;
}

export interface UpstreamSnapshot {
    checkedAt: string;
    prs: UpstreamPr[];
}

export interface UpstreamPayload {
    checkedAt: string;
    total: number;
    merged: number;
    approved: number;
    open: number;
    projects: number;
    engines: string[];
    prs: UpstreamPr[];
}

const data = snapshot as UpstreamSnapshot;

export const ledgerCheckedAt: string = data.checkedAt;
export const upstream: UpstreamPr[] = data.prs;

export const prUrl = (pr: Pick<UpstreamPr, "repo" | "number">) =>
    `https://github.com/${pr.repo}/pull/${pr.number}`;
export const mergedCount = upstream.filter((p) => p.status === "merged").length;
export const approvedCount = upstream.filter((p) => p.status === "approved").length;
export const openCount = upstream.filter((p) => p.status !== "merged").length;
