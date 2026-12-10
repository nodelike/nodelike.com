// QuantCliff-Lite-300 results for Qwen/Qwen4-35B-A3B, copied by hand from the tables of
// Report No. 1 (src/content/reports/01-qwen4-quantcliff-curve.md). Percentages are the
// published ones and are never recomputed, so no rounding rule can drift from the report.

/** The six weight points of section 1, from 16 bits per weight down to about 2.1. */
export const points = [
    { label: "BF16", bpw: "16" },
    { label: "FP8", bpw: "8" },
    { label: "NVFP4", bpw: "~4" },
    { label: "UD-Q4_K_M", bpw: "~4" },
    { label: "oQ3e-mtp", bpw: "~3" },
    { label: "UD-IQ2_XXS", bpw: "~2.1" },
];

export interface Suite {
    id: string;
    name: string;
    tasks: number;
    /** pass@1 in percent at each weight point. */
    pass: number[];
    /** Tasks passed at each weight point. */
    passed: number[];
}

/** Section 1: overall, then the four suites that add up to it. */
export const suites: Suite[] = [
    { id: "overall", name: "Overall", tasks: 300, pass: [65.7, 64.7, 65.0, 64.0, 66.0, 60.7], passed: [197, 194, 195, 192, 198, 182] },
    { id: "precision_code", name: "Precision code", tasks: 96, pass: [69.8, 71.9, 69.8, 69.8, 71.9, 62.5], passed: [67, 69, 67, 67, 69, 60] },
    { id: "kv128k_repo", name: "128K retrieval", tasks: 77, pass: [92.2, 89.6, 92.2, 94.8, 94.8, 92.2], passed: [71, 69, 71, 73, 73, 71] },
    { id: "tool_recovery", name: "Tool recovery", tasks: 95, pass: [53.7, 51.6, 54.7, 52.6, 53.7, 48.4], passed: [51, 49, 52, 50, 51, 46] },
    { id: "spec_decode_suite", name: "Long-horizon", tasks: 32, pass: [25.0, 21.9, 15.6, 6.2, 15.6, 15.6], passed: [8, 7, 5, 2, 5, 5] },
];

const overall = suites[0];

/** The overall curve, one entry per weight point. */
export const curve = points.map((point, i) => ({ ...point, pass: overall.pass[i], passed: overall.passed[i] }));
export const curveTasks = overall.tasks;

/**
 * Sections 2 and 3: the 128K KV-cache sweep on kv128k_repo (77 tasks). The weights stay
 * fixed and only the cache dtype is swapped, so each pair reads [default KV, swapped KV].
 */
export const kvSweep = [
    { kv: "FP8 KV", setup: "vLLM, FP8 weights", suite: [89.6, 90.9], bucket64k: [85.0, 90.0], tokps: [54.6, 66.1], speed: "1.21x faster" },
    { kv: "Q4_0 KV", setup: "llama.cpp, UD-Q4_K_M", suite: [94.8, 88.3], bucket64k: [90.0, 75.0], tokps: [30.3, 15.2], speed: "2.0x slower" },
];

/** Every verified run behind the report: 6 x 300 on the curve, 2 x 77 on the sweep. */
export const verifiedRuns = 1954;
