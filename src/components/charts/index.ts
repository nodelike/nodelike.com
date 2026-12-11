// The figures a report can name. Its lead figure goes in frontmatter (`figure`), and a figure
// inside the text is placed by an empty <figure data-figure="name"></figure> in the Markdown.
import GdnColdL2E2e from "./GdnColdL2E2e.astro";
import KernelLabEvolution from "./KernelLabEvolution.astro";
import KernelLabThumb from "./KernelLabThumb.astro";
import Kv4SpeedupBars from "./Kv4SpeedupBars.astro";
import KvCapacity96gb from "./KvCapacity96gb.astro";
import PairedChurnChart from "./PairedChurnChart.astro";
import QuantCliffCurve from "./QuantCliffCurve.astro";
import QuantCliffKv4Parity from "./QuantCliffKv4Parity.astro";
import QuantCliffThumb from "./QuantCliffThumb.astro";

const figures = {
    "quantcliff-curve": QuantCliffCurve,
    "paired-churn": PairedChurnChart,
    "kernellab-evolution": KernelLabEvolution,
    "gdn-cold-l2-e2e": GdnColdL2E2e,
    "kv4-speedup-bars": Kv4SpeedupBars,
    "kv-capacity-96gb": KvCapacity96gb,
    "quantcliff-kv4-parity": QuantCliffKv4Parity,
};

/** A lead figure at the size of its report's row on /research. */
const thumbs: Partial<Record<keyof typeof figures, typeof QuantCliffThumb>> = {
    "quantcliff-curve": QuantCliffThumb,
    "kernellab-evolution": KernelLabThumb,
};

export function figure(name: string) {
    if (!(name in figures)) throw new Error(`No figure is named "${name}". The names are in src/components/charts/index.ts.`);
    return figures[name as keyof typeof figures];
}

export const thumb = (name: string) => thumbs[name as keyof typeof figures];
