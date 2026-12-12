// What the four figures of Report No. 3 share: how a numeral is set, and how a scale is ruled.
// It is plain TypeScript with nothing of the page in it, because two of the figures are drawn
// by the same code at build time and again in the browser when a reader changes the view.

/** A true minus sign. */
export const MINUS = "−";

/** A numeral with its thousands marked and a fixed number of decimal places. */
export const num = (value: number, places = 0) => value.toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places });

/** A ratio, "1.60x". */
export const times = (value: number, places = 2) => `${value.toFixed(places)}x`;

/** A signed percentage, "+10.84%", with a true minus when it is under zero. */
export const signedPct = (value: number, places = 2) => `${value < 0 ? MINUS : "+"}${Math.abs(value).toFixed(places)}%`;

/** A position along a scale in hundredths of a percent, which is finer than a pixel. */
export const pct = (value: number) => Math.round(value * 10000) / 100;

/** Ruled levels from zero up to `top`, four to six of them, on steps of 1, 2, 2.5 or 5. */
export function ticksTo(top: number): number[] {
    const rough = top / 4.5;
    const power = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough) ?? rough;
    const ticks: number[] = [];
    for (let i = 0; i * step <= top * 1.0001; i++) ticks.push(Math.round(i * step * 1e6) / 1e6);
    return ticks;
}

/** The decimal places a set of ticks needs to be told apart. */
export const tickPlaces = (ticks: number[]) => (ticks.some((t) => !Number.isInteger(t)) ? (ticks.some((t) => !Number.isInteger(t * 10)) ? 2 : 1) : 0);

/** The 1, 2, 5 steps that bracket a range of positive values, for a log scale. */
export function logBounds(low: number, high: number): { low: number; high: number; decades: number[] } {
    const steps: number[] = [];
    for (let e = -3; e <= 7; e++) for (const m of [1, 2, 5]) steps.push(m * 10 ** e);
    const floor = [...steps].reverse().find((s) => s <= low * 0.92) ?? low;
    const ceil = steps.find((s) => s >= high * 1.08) ?? high;
    const decades: number[] = [];
    for (let e = -3; e <= 7; e++) if (10 ** e >= floor && 10 ** e <= ceil) decades.push(10 ** e);
    return { low: floor, high: ceil, decades };
}

/** Text made safe to set inside markup that is written as a string. */
export const esc = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
