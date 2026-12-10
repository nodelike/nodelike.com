// The figures a report can name. Its lead figure goes in frontmatter (`figure`), and a figure
// inside the text is placed by an empty <figure data-figure="name"></figure> in the Markdown.
import PairedChurnChart from "./PairedChurnChart.astro";
import QuantCliffCurve from "./QuantCliffCurve.astro";
import QuantCliffThumb from "./QuantCliffThumb.astro";

const figures = {
    "quantcliff-curve": QuantCliffCurve,
    "paired-churn": PairedChurnChart,
};

/** A lead figure at the size of its report's row on /research. */
const thumbs: Partial<Record<keyof typeof figures, typeof QuantCliffThumb>> = {
    "quantcliff-curve": QuantCliffThumb,
};

export function figure(name: string) {
    if (!(name in figures)) throw new Error(`No figure is named "${name}". The names are in src/components/charts/index.ts.`);
    return figures[name as keyof typeof figures];
}

export const thumb = (name: string) => thumbs[name as keyof typeof figures];
