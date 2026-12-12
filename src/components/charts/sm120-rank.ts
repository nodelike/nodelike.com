// Fig. 4 of Report No. 3: a grid of rank by token count for one format, one model and one of
// three readings. Thirty-six states of twenty-eight cells are too many to lay on the page at
// once, so the grid and the reading under it are drawn by this one function, at build time for
// the opening state and in the browser for every other. It returns markup as text.
import { microRows, rankSummaries, ranks, sweep, type Format, type MicroRow } from "../../data/sm120-moe-lora";
import { num, pct, times } from "./sm120";

export type RankMetric = "fusion" | "overhead" | "rel_l2";

export interface RankState {
    format: Format;
    model: string;
    metric: RankMetric;
    /** The cell being read, as "rank:tokens". */
    cell: string;
}

// The deepest wash of each reading is set by the largest value in all 336 block-scaled rows, so
// a tone means the same thing whichever format and model is showing.
const scaled = microRows.filter((row) => row.fused_us !== null);
const most = (read: (row: MicroRow) => number) => Math.max(...scaled.map(read));
const lift = { fusion: most((row) => row.fused_vs_unfused ?? 1) - 1, overhead: most((row) => row.fused_vs_base ?? 1) - 1, rel_l2: most((row) => row.marlin_rel_l2 / (row.fused_rel_l2 ?? row.marlin_rel_l2)) - 1 };

/** A relative error in thousandths, "2.515", which loses nothing of its six decimals. */
const milli = (value: number) => (Math.round(value * 1e6) / 1000).toFixed(3);

// How deep the wash of a cell is, from 0 to 1.
function depth(row: MicroRow, metric: RankMetric): number {
    const over = metric === "fusion" ? (row.fused_vs_unfused ?? 1) - 1 : metric === "overhead" ? (row.fused_vs_base ?? 1) - 1 : row.marlin_rel_l2 / (row.fused_rel_l2 ?? row.marlin_rel_l2) - 1;
    return Math.min(Math.max(over / lift[metric], 0), 1);
}

function face(row: MicroRow, metric: RankMetric): string {
    if (metric === "rel_l2") return `<b class="chart-num">${milli(row.fused_rel_l2 ?? 0)}</b><span class="chart-num">${milli(row.marlin_rel_l2)}</span>`;
    const value = metric === "fusion" ? row.fused_vs_unfused : row.fused_vs_base;
    return `<b class="chart-num">${(value ?? 0).toFixed(4)}<i>x</i></b>`;
}

const heads: Record<RankMetric, string> = { fusion: "geomean, 4 models", overhead: "geomean, 4 models", rel_l2: "fused below Marlin" };

function aside(format: Format, rank: number, rows: MicroRow[], metric: RankMetric): string {
    const summary = rankSummaries[format]?.[String(rank)];
    if (metric === "rel_l2") return `${rows.filter((row) => (row.fused_rel_l2 ?? Infinity) < row.marlin_rel_l2).length} / ${rows.length}`;
    if (!summary) return "";
    return times(metric === "fusion" ? summary.geomean_fused_vs_unfused : summary.geomean_fused_vs_base, 4);
}

function grid(state: RankState): string {
    const lines = ranks.map((rank) => ({ rank, rows: sweep(state.format, state.model, rank) }));
    const first = lines[0].rows;
    const n = first.length;
    const split = Math.max(first.findIndex((row) => row.mode === "contiguous"), 0);
    const head = `<p class="lro-tr th"><span class="lro-rh">rank</span>${first.map((row) => `<span class="chart-num">${num(row.tokens)}</span>`).join("")}<span class="lro-geo">${heads[state.metric]}</span></p>`;
    const body = lines
        .map(({ rank, rows }) => {
            const cells = rows
                .map((row) => {
                    const key = `${rank}:${row.tokens}`;
                    const on = key === state.cell;
                    return `<button type="button" class="lro-cell" data-cell="${key}" aria-pressed="${on}"${on ? " data-on" : ""} style="--t:${pct(depth(row, state.metric))}">${face(row, state.metric)}</button>`;
                })
                .join("");
            return `<p class="lro-tr"><span class="lro-rh chart-num">r=${rank}</span>${cells}<span class="lro-geo chart-num">${aside(state.format, rank, rows, state.metric)}</span></p>`;
        })
        .join("");
    const modes = `<p class="lro-tr lro-modes"><span class="lro-rh">T</span><span style="--from:2;--to:${split + 2}">masked decode</span><span style="--from:${split + 2};--to:${n + 2}">contiguous prefill</span></p>`;
    return `<div class="lro-grid" style="--n:${n}">${head}${body}${modes}</div>`;
}

function pane(state: RankState): string {
    const [rank, tokens] = state.cell.split(":").map(Number);
    const row = sweep(state.format, state.model, rank).find((each) => each.tokens === tokens);
    if (!row) return "";
    const summary = rankSummaries[state.format]?.[String(rank)];
    const item = (name: string, value: string, slow = false) => `<div><dt>${name}</dt><dd${slow ? ' class="slow"' : ""}>${value}</dd></div>`;
    const ratio = (value: number | null) => (value === null ? "n/a" : times(value, 4));
    const micros = (value: number | null) => (value === null ? "n/a" : num(value, 2));
    const error = (value: number | null) => (value === null ? "n/a" : value.toFixed(6));
    return (
        `<p class="chart-at"><b>${state.model}, ${state.format}, r=${rank}, T=${num(tokens)}</b>` +
        `<span>${row.mode} ${row.mode === "masked" ? "decode" : "prefill"}, <span class="chart-num">cta_n=${row.token_width}</span></span></p><dl>` +
        item("base, us", micros(row.base_us)) +
        item("fused, us", micros(row.fused_us)) +
        item("unfused, us", micros(row.unfused_us)) +
        item("Marlin, us", micros(row.marlin_us)) +
        item("fused / base", ratio(row.fused_vs_base)) +
        item("fused vs unfused", ratio(row.fused_vs_unfused)) +
        item("fused vs Marlin", ratio(row.fused_vs_marlin), row.fused_vs_marlin !== null && row.fused_vs_marlin < 1) +
        item("rel_l2, fused", error(row.fused_rel_l2)) +
        item("rel_l2, unfused", error(row.unfused_rel_l2)) +
        item("rel_l2, Marlin", error(row.marlin_rel_l2)) +
        item(`r=${rank} geomean fused / base`, summary ? times(summary.geomean_fused_vs_base, 4) : "n/a") +
        item(`r=${rank} geomean vs unfused`, summary ? times(summary.geomean_fused_vs_unfused, 4) : "n/a") +
        `</dl>`
    );
}

/** The grid of one format, model and reading, and the full reading of the cell picked. */
export function renderRank(state: RankState): { grid: string; pane: string } {
    return { grid: grid(state), pane: pane(state) };
}
