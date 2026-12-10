export const formatDate = (date: Date) =>
    date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

export const isoDate = (date: Date) => date.toISOString().slice(0, 10);

export const parseIsoDate = (value: string) =>
    new Date(value.includes("T") ? value : `${value}T00:00:00Z`);

export const reportHref = (id: string) => `/research/${id}`;

const ROMAN: [number, string][] = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];

/** Chapter numerals, good to 39. */
export function roman(n: number): string {
    let out = "";
    for (const [value, glyph] of ROMAN) {
        while (n >= value) {
            out += glyph;
            n -= value;
        }
    }
    return out;
}

const WORDS = [
    "zero",
    "one",
    "two",
    "three",
    "four",
    "five",
    "six",
    "seven",
    "eight",
    "nine",
    "ten",
    "eleven",
    "twelve",
    "thirteen",
    "fourteen",
    "fifteen",
    "sixteen",
    "seventeen",
    "eighteen",
    "nineteen",
    "twenty",
];

/** Small counts (0 to 20) read better spelled out in running text; larger counts use digits. */
export const numberWord = (n: number) =>
    Number.isInteger(n) && n >= 0 && n < WORDS.length ? WORDS[n] : String(n);

/** A tally in running text, "three merged, eight open". A bucket with nothing in it is left out. */
export const tally = (buckets: [count: number, label: string][], say: (n: number) => string = numberWord) =>
    buckets
        .filter(([count]) => count > 0)
        .map(([count, label]) => `${say(count)} ${label}`)
        .join(", ");

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const pluralize = (n: number, singular: string, plural: string) => (n === 1 ? singular : plural);

export function formatList(items: string[]): string {
    if (items.length === 0) return "";
    if (items.length === 1) return items[0];
    if (items.length === 2) return `${items[0]} and ${items[1]}`;
    return `${items.slice(0, -1).join(", ")}, and ${items.at(-1)}`;
}
