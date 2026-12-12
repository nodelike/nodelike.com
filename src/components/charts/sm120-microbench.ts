// Fig. 3 of Report No. 3 has 192 states: four formats, four models, four ranks, three views.
// That is too many to lay on the page at once, so the plot and its table are drawn by this one
// function, at build time for the opening state and in the browser for every other. It returns
// markup as text and touches nothing of the page.
import { sweep, type Format, type MicroRow } from "../../data/sm120-moe-lora";
import { logBounds, num, pct, tickPlaces, ticksTo, times } from "./sm120";

export type MicroView = "latency" | "speedup" | "roofline";

export interface MicroState {
    format: Format;
    model: string;
    rank: number;
    view: MicroView;
}

type Tone = "ours" | "base" | "unfused" | "marlin";

interface Series {
    name: string;
    tone: Tone;
    values: number[];
}

interface Scale {
    at: (value: number) => number;
    rules: { at: number; label: string; minor: boolean }[];
}

/** Whether the rows carry a fused LoRA kernel. On fp8 they do not, and the unfused path stands in. */
const fused = (rows: MicroRow[]) => rows.every((row) => row.fused_us !== null);

/** The ratio against Marlin that the format has: fused where it exists, unfused on fp8. */
export const againstMarlin = (row: MicroRow) => row.fused_vs_marlin ?? row.unfused_vs_marlin;

const tickLabel = (step: number) => (step >= 1 ? num(step) : String(Number(step.toPrecision(1))));
const isDecade = (step: number) => Math.abs(Math.log10(step) - Math.round(Math.log10(step))) < 1e-9;

// A log scale ruled on 1, 2 and 5. When that is more than six lines only the decades are named.
function logScale(values: number[]): Scale {
    const { low, high } = logBounds(Math.min(...values), Math.max(...values));
    const span = Math.log(high / low);
    const at = (value: number) => pct(1 - Math.log(value / low) / span);
    const steps: number[] = [];
    for (let e = -3; e <= 7; e++) for (const m of [1, 2, 5]) if (m * 10 ** e >= low * 0.999 && m * 10 ** e <= high * 1.001) steps.push(m * 10 ** e);
    const dense = steps.length > 6;
    return { at, rules: steps.map((step) => ({ at: at(step), label: tickLabel(step), minor: dense && !isDecade(step) })) };
}

function linearScale(values: number[], room: number): Scale {
    const top = Math.max(...values) * room;
    const ticks = ticksTo(top);
    const places = tickPlaces(ticks);
    const at = (value: number) => pct(1 - value / top);
    return { at, rules: ticks.map((tick) => ({ at: at(tick), label: num(tick, places), minor: false })) };
}

const rulesOf = (scale: Scale, skip?: number) =>
    scale.rules
        .filter((rule) => rule.at !== skip)
        .map((rule) => `<span class="mbs-rule${rule.minor ? " minor" : ""}" style="--y:${rule.at}"><b class="chart-num">${rule.label}</b></span>`)
        .join("");

const columns = (rows: MicroRow[], inner: (row: MicroRow, i: number) => string = () => "") => rows.map((row, i) => `<span class="mbs-col" data-col="${i}" style="--i:${i}">${inner(row, i)}</span>`).join("");

// Where the masked decode tiles give way to contiguous prefill.
const splitOf = (rows: MicroRow[]) => Math.max(rows.findIndex((row) => row.mode === "contiguous"), 0);

function under(rows: MicroRow[], slow: boolean[]): string {
    const n = rows.length;
    const split = splitOf(rows);
    const xs = rows.map((row, i) => `<span data-col="${i}"${slow[i] ? ' class="slow"' : ""}>${num(row.tokens)}</span>`).join("");
    const modes = `<span style="--from:1;--to:${split + 1}">masked decode</span><span style="--from:${split + 1};--to:${n + 1}">contiguous prefill</span>`;
    return `<p class="mbs-xs chart-num" style="--n:${n}">${xs}</p><p class="mbs-modes" style="--n:${n}">${modes}</p>`;
}

// The names at the right end of the lines keep at least this far apart, in percent of the height.
const APART = 6.6;

function linePanel(title: string, rows: MicroRow[], series: Series[], scale: Scale, slow: boolean[], ends: boolean): string {
    const n = rows.length;
    const order: Tone[] = ["marlin", "base", "unfused", "ours"];
    const drawn = [...series].sort((a, b) => order.indexOf(a.tone) - order.indexOf(b.tone));
    const lines = drawn.map((each) => `<polyline class="mbs-l ${each.tone}" points="${each.values.map((value, i) => `${i * 100 + 50},${scale.at(value)}`).join(" ")}"/>`).join("");
    const points = drawn
        .filter((each) => each.tone === "ours" || each.tone === "marlin")
        .map((each) => each.values.map((value, i) => `<i class="mbs-pt ${each.tone}" style="--i:${i};--y:${scale.at(value)}"></i>`).join(""))
        .join("");
    let names = "";
    if (ends) {
        const last = series.map((each) => ({ ...each, y: scale.at(each.values[n - 1]) })).sort((a, b) => a.y - b.y);
        for (let i = 1; i < last.length; i++) last[i].y = Math.max(last[i].y, last[i - 1].y + APART);
        const over = Math.max(last[last.length - 1].y - 100, 0);
        names = last.map((each) => `<span class="mbs-end ${each.tone}" style="--y:${pct((each.y - over) / 100)}">${each.name}</span>`).join("");
    }
    const ties = slow.map((is, i) => (is ? `<i class="mbs-tie" style="--i:${i}"></i>` : "")).join("");
    return (
        `<div class="mbs-panel"><p class="mbs-ptitle">${title}</p>` +
        `<div class="mbs-plot" style="--n:${n}">${rulesOf(scale)}<span class="mbs-split" style="--i:${splitOf(rows)}"></span>${columns(rows)}` +
        `<svg viewBox="0 0 ${n * 100} 100" preserveAspectRatio="none">${lines}</svg>${points}${ties}${names}</div>` +
        `${under(rows, slow)}</div>`
    );
}

function barPanel(rows: MicroRow[], slow: boolean[]): string {
    const n = rows.length;
    const hasFused = fused(rows);
    const all = rows.flatMap((row) => (hasFused ? [againstMarlin(row), row.fused_vs_unfused ?? 0] : [againstMarlin(row)]));
    const scale = linearScale(all, 1.14);
    const height = (value: number) => pct((100 - scale.at(value)) / 100);
    const parity = scale.at(1);
    const bars = columns(rows, (row, i) => {
        const marlin = againstMarlin(row);
        const first = `<i class="mbs-b marlin${slow[i] ? " slow" : ""}" style="--v:${height(marlin)}"><b class="chart-num">${times(marlin, 4)}</b></i>`;
        const second = row.fused_vs_unfused === null ? "" : `<i class="mbs-b unf" style="--v:${height(row.fused_vs_unfused)}"><b class="chart-num">${times(row.fused_vs_unfused, 4)}</b></i>`;
        return first + second;
    });
    const title = hasFused ? "speedup of the fused kernel, x (higher is better)" : "speedup of the unfused FP8 path over Marlin, x (higher is better)";
    return (
        `<div class="mbs-panel"><p class="mbs-ptitle">${title}</p>` +
        `<div class="mbs-plot bars" style="--n:${n}">${rulesOf(scale, parity)}<span class="mbs-par" style="--y:${parity}"><b class="chart-num">1.0x</b></span>` +
        `<span class="mbs-split" style="--i:${splitOf(rows)}"></span>${bars}</div>${under(rows, slow)}</div>`
    );
}

function plot(state: MicroState, rows: MicroRow[]): string {
    const hasFused = fused(rows);
    const slow = rows.map((row) => againstMarlin(row) < 1);
    const of = (read: (row: MicroRow) => number | null) => rows.map((row) => read(row) ?? 0);

    if (state.view === "speedup") return barPanel(rows, slow);

    if (state.view === "roofline") {
        const quiet = rows.map(() => false);
        const pair = (name: string, base: (row: MicroRow) => number, ours: (row: MicroRow) => number | null): Series[] => [
            { name: `${name}, base`, tone: "base", values: of(base) },
            ...(hasFused ? [{ name: `${name}, fused`, tone: "ours" as Tone, values: of(ours) }] : []),
        ];
        const tflops = pair("TFLOP/s", (row) => row.base_tflops, (row) => row.fused_tflops);
        const gbps = pair("GB/s", (row) => row.base_gbps, (row) => row.fused_gbps);
        return (
            `<div class="mbs-pair">` +
            linePanel("Tensor Core throughput, TFLOP/s (log scale)", rows, tflops, logScale(tflops.flatMap((each) => each.values)), quiet, false) +
            linePanel("memory traffic, GB/s", rows, gbps, linearScale(gbps.flatMap((each) => each.values), 1.08), quiet, false) +
            `</div>`
        );
    }

    const series: Series[] = hasFused
        ? [
              { name: "Fused", tone: "ours", values: of((row) => row.fused_us) },
              { name: "Base", tone: "base", values: of((row) => row.base_us) },
              { name: "Unfused", tone: "unfused", values: of((row) => row.unfused_us) },
              { name: "Marlin", tone: "marlin", values: of((row) => row.marlin_us) },
          ]
        : [
              { name: "Unfused", tone: "ours", values: of((row) => row.unfused_us) },
              { name: "Base", tone: "base", values: of((row) => row.base_us) },
              { name: "Marlin", tone: "marlin", values: of((row) => row.marlin_us) },
          ];
    return linePanel("median latency, us (log scale, lower is better)", rows, series, logScale(series.flatMap((each) => each.values)), slow, true);
}

interface Column {
    head: string;
    /** Left out on a phone. */
    more: boolean;
    /** Left out as soon as the figure is narrower than its full width. */
    wide?: boolean;
    slow?: (row: MicroRow) => boolean;
    cell: (row: MicroRow) => string;
}

const absent = '<span class="na">n/a</span>';
const ratio = (value: number | null) => (value === null ? absent : times(value, 4));
const micros = (value: number | null) => (value === null ? absent : num(value, 2));

function table(rows: MicroRow[]): string {
    const hasFused = fused(rows);
    const cols: Column[] = [
        { head: "T", more: false, cell: (row) => num(row.tokens) },
        { head: "mode (cta_n)", more: true, wide: true, cell: (row) => `${row.mode} (${row.token_width})` },
        { head: "base, us", more: true, cell: (row) => micros(row.base_us) },
        { head: "fused, us", more: !hasFused, cell: (row) => micros(row.fused_us) },
        { head: "unfused, us", more: hasFused, cell: (row) => micros(row.unfused_us) },
        { head: "Marlin, us", more: false, cell: (row) => micros(row.marlin_us) },
        { head: "fused / base", more: true, wide: true, cell: (row) => ratio(row.fused_vs_base) },
        { head: "vs unfused", more: true, cell: (row) => ratio(row.fused_vs_unfused) },
        { head: "vs Marlin", more: false, slow: (row) => againstMarlin(row) < 1, cell: (row) => ratio(againstMarlin(row)) },
        { head: hasFused ? "fused TFLOP/s" : "base TFLOP/s", more: true, cell: (row) => num(row.fused_tflops ?? row.base_tflops, 2) },
        { head: hasFused ? "fused GB/s" : "base GB/s", more: true, cell: (row) => num(row.fused_gbps ?? row.base_gbps, 1) },
    ];
    const marks = (col: Column) => [col.more ? "more" : "", col.wide ? "wide" : ""].filter(Boolean).join(" ");
    const head = `<p class="mbs-tr th" role="row">${cols.map((col) => `<span role="columnheader" class="${marks(col)}">${col.head}</span>`).join("")}</p>`;
    const body = rows
        .map((row, i) => {
            const cells = cols.map((col, c) => {
                const classes = ["chart-num", marks(col), col.slow?.(row) ? "slow" : ""].filter(Boolean).join(" ");
                return `<span role="${c === 0 ? "rowheader" : "cell"}" class="${classes}">${col.cell(row)}</span>`;
            });
            return `<p class="mbs-tr" role="row" data-col="${i}">${cells.join("")}</p>`;
        })
        .join("");
    return head + body;
}

/** The plot and the table of one format, model and rank. */
export function renderMicro(state: MicroState): { plot: string; table: string } {
    const rows = sweep(state.format, state.model, state.rank);
    if (rows.length === 0) throw new Error(`No microbenchmark rows for ${state.format}, ${state.model}, r=${state.rank}.`);
    return { plot: plot(state, rows), table: table(rows) };
}
