// Progressive-enhancement client updater for / and /upstream.
// Fetches /api/upstream and updates DOM in place only when live data differs.
import { capitalize, formatDate, formatList, numberWord, parseIsoDate, pluralize } from "./format";
import { prUrl, statusLabel, type PrStatus, type UpstreamPayload, type UpstreamPr } from "../data/upstream";

const ORDER: PrStatus[] = ["merged", "approved", "open"];

const REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

function isValidPr(item: unknown): item is UpstreamPr {
    if (!item || typeof item !== "object") return false;
    const p = item as Record<string, unknown>;
    return (
        typeof p.repo === "string" &&
        REPO_RE.test(p.repo) &&
        typeof p.number === "number" &&
        Number.isInteger(p.number) &&
        p.number > 0 &&
        typeof p.engine === "string" &&
        typeof p.title === "string" &&
        typeof p.proof === "string" &&
        (p.status === "merged" || p.status === "approved" || p.status === "open") &&
        (p.kind === "Fix" || p.kind === "Feature" || p.kind === "Perf" || p.kind === "Recipe")
    );
}

function isValidPayload(data: unknown): data is UpstreamPayload {
    if (!data || typeof data !== "object") return false;
    const d = data as Record<string, unknown>;
    return (
        typeof d.checkedAt === "string" &&
        typeof d.total === "number" &&
        typeof d.merged === "number" &&
        typeof d.approved === "number" &&
        typeof d.open === "number" &&
        typeof d.projects === "number" &&
        Array.isArray(d.engines) &&
        Array.isArray(d.prs) &&
        d.prs.every(isValidPr)
    );
}

export function ledgerSignature(checkedAt: string, prs: UpstreamPr[]): string {
    return `${checkedAt}|${prs.map((p) => `${p.repo}#${p.number}:${p.status}:${p.kind}:${p.title}:${p.proof}`).join(";")}`;
}

async function fetchUpstreamApi(): Promise<UpstreamPayload | null> {
    try {
        const res = await fetch("/api/upstream", {
            headers: { Accept: "application/json" },
        });
        if (!res.ok) return null;
        const data: unknown = await res.json();
        return isValidPayload(data) ? data : null;
    } catch {
        return null;
    }
}

function setTextIfChanged(el: Element | null, next: string): void {
    if (!el) return;
    if ((el.textContent || "").replace(/\s+/g, " ").trim() !== next) {
        el.textContent = next;
    }
}

export async function hydrateHomeUpstream(): Promise<void> {
    const data = await fetchUpstreamApi();
    if (!data || data.total === 0) return;

    const prPhrase = `${capitalize(numberWord(data.total))} ${pluralize(data.total, "pull request", "pull requests")}`;
    const projPhrase = `${numberWord(data.projects)} open inference ${pluralize(data.projects, "project", "projects")}`;
    const headingText = `${prPhrase} across ${projPhrase}.`;
    const tallyText = `${capitalize(numberWord(data.merged))} merged, ${numberWord(data.approved)} approved, ${numberWord(data.open)} open.`;
    const enginesText = `Fixes, features, and recipes sent back to the engines we measure: ${formatList(data.engines)}. Each one carries its own proof.`;

    setTextIfChanged(document.querySelector('[data-upstream="toc-kind"]'), prPhrase);
    setTextIfChanged(document.querySelector('[data-upstream="heading"]'), headingText);
    setTextIfChanged(document.querySelector('[data-upstream="tally"]'), tallyText);
    setTextIfChanged(document.querySelector('[data-upstream="engines"]'), enginesText);
}

function createScopedEl<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    cidAttr: string | null,
    className?: string,
    text?: string,
): HTMLElementTagNameMap[K] {
    const el = document.createElement(tag);
    if (cidAttr) el.setAttribute(cidAttr, "");
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
}

export async function hydrateLedgerUpstream(): Promise<void> {
    const ledgerEl = document.querySelector<HTMLElement>("[data-upstream-ledger]");
    if (!ledgerEl) return;

    const data = await fetchUpstreamApi();
    if (!data || data.total === 0) return;

    const nextSig = ledgerSignature(data.checkedAt, data.prs);
    if (ledgerEl.dataset.upstreamSig === nextSig) return;

    const checked = formatDate(parseIsoDate(data.checkedAt));
    const prPhrase = `${capitalize(numberWord(data.total))} ${pluralize(data.total, "pull request", "pull requests")}`;
    const projPhrase = `${numberWord(data.projects)} open inference ${pluralize(data.projects, "project", "projects")}`;
    const ledeText = `${prPhrase} across ${projPhrase}. ${capitalize(numberWord(data.merged))} merged, ${numberWord(data.approved)} approved, ${numberWord(data.open)} open.`;

    setTextIfChanged(document.querySelector(".opening .page-head .label"), `Ledger checked against GitHub on ${checked}`);
    setTextIfChanged(document.querySelector(".opening .page-head .lede"), ledeText);

    const wrap = ledgerEl.querySelector<HTMLElement>(".wrap");
    if (!wrap) return;

    const cidAttr = Array.from(wrap.attributes).find((attr) => attr.name.startsWith("data-astro-cid-"))?.name ?? null;
    const frag = document.createDocumentFragment();

    for (const status of ORDER) {
        const rows = data.prs.filter((pr) => pr.status === status);
        if (rows.length === 0) continue;

        const section = createScopedEl("section", cidAttr, "group");
        section.setAttribute("aria-labelledby", `group-${status}`);

        const h2 = createScopedEl("h2", cidAttr, "chapter");
        h2.id = `group-${status}`;
        h2.appendChild(createScopedEl("span", cidAttr, `state ${status}`, statusLabel[status]));
        const rule = createScopedEl("span", cidAttr, "chapter-rule");
        rule.setAttribute("aria-hidden", "true");
        h2.appendChild(rule);
        h2.appendChild(createScopedEl("span", cidAttr, undefined, String(rows.length)));
        section.appendChild(h2);

        const ol = createScopedEl("ol", cidAttr);
        for (const pr of rows) {
            const href = prUrl(pr);
            const li = createScopedEl("li", cidAttr);

            const where = createScopedEl("div", cidAttr, "where");
            where.appendChild(createScopedEl("p", cidAttr, "engine", pr.engine));
            const refLink = createScopedEl("a", cidAttr, "ref", `${pr.repo}#${pr.number}`);
            refLink.setAttribute("href", href);
            where.appendChild(refLink);

            const what = createScopedEl("div", cidAttr, "what");
            const h3 = createScopedEl("h3", cidAttr);
            const titleLink = createScopedEl("a", cidAttr, undefined, pr.title);
            titleLink.setAttribute("href", href);
            h3.appendChild(titleLink);
            what.appendChild(h3);
            if (pr.proof) {
                what.appendChild(createScopedEl("p", cidAttr, "proof", pr.proof));
            }

            const kind = createScopedEl("p", cidAttr, "kind label", pr.kind);

            li.appendChild(where);
            li.appendChild(what);
            li.appendChild(kind);
            ol.appendChild(li);
        }

        section.appendChild(ol);
        frag.appendChild(section);
    }

    wrap.replaceChildren(frag);
    ledgerEl.dataset.upstreamSig = nextSig;
}
