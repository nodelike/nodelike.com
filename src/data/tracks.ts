// The two lanes the lab publishes in. A report names its lane in frontmatter (`track`), and the
// lane's number, name and one line are written here once, for every page that shows them.
export const researchTracks = {
    benchmarks: {
        no: "01",
        name: "Local AI & Benchmarks",
        line: "Sandbox-verified quantization curves, long-context evaluation, and serving recipes for hardware you own.",
        readers: "For builders and practitioners",
    },
    kernels: {
        no: "02",
        name: "GPU Systems & Kernels",
        line: "Sanitizer-gated kernels for Blackwell sm_120, profiled with ncu and tested inside live vLLM.",
        readers: "For inference and GPU systems engineers",
    },
} as const;

export type TrackId = keyof typeof researchTracks;

export const trackIds = Object.keys(researchTracks) as [TrackId, ...TrackId[]];

/** /research, opened on one lane. The page reads the lane from the address and filters itself. */
export const trackHref = (id: TrackId) => `/research?track=${id}`;
