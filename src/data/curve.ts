// QuantCliff-Lite-300 results for Qwen/Qwen4-35B-A3B, copied by hand from the tables of
// Report No. 1 (src/content/reports/01-qwen4-quantcliff-curve.md). Percentages are the
// published ones and are never recomputed, so no rounding rule can drift from the report.

/**
 * The six weight points of section 1, from 16 bits per weight down to about 2.1, with the
 * engine, machine, and median decode speed (tok/s) each one ran at.
 */
export const points = [
    { label: "BF16", bpw: "16", engine: "vLLM", hardware: "GCP G4 96GB", tokps: 71.9 },
    { label: "FP8", bpw: "8", engine: "vLLM", hardware: "GCP G4 96GB", tokps: 89.5 },
    { label: "NVFP4", bpw: "~4", engine: "vLLM", hardware: "GCP G4 96GB", tokps: 90.9 },
    { label: "UD-Q4_K_M", bpw: "~4", engine: "llama.cpp", hardware: "GCP G4 96GB", tokps: 78.9 },
    { label: "oQ3e-mtp", bpw: "~3", engine: "oMLX", hardware: "Apple M5 32GB", tokps: 49.6 },
    { label: "UD-IQ2_XXS", bpw: "~2.1", engine: "llama.cpp", hardware: "GCP G4 96GB", tokps: 69.2 },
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

/** Section 3: the four exact context lengths of kv128k_repo, and the tasks at each. */
export const kvBuckets = [
    { label: "16K", tasks: 20 },
    { label: "32K", tasks: 18 },
    { label: "64K", tasks: 20 },
    { label: "128K", tasks: 19 },
];

/**
 * Section 3: the 128K KV-cache sweep on kv128k_repo (77 tasks). The weights stay fixed and
 * only the cache dtype is swapped, so every pair reads [default KV, swapped KV]. `buckets`
 * and `bucketsPassed` hold one pair per context length, in the order of kvBuckets.
 */
const sweep = [
    {
        kv: "FP8 KV",
        defaultKv: "BF16 KV",
        weights: "FP8",
        setup: "vLLM, FP8 weights",
        suite: [89.6, 90.9],
        passed: [69, 70],
        tokps: [54.6, 66.1],
        speed: "1.21x faster",
        buckets: [[90.0, 90.0], [94.4, 88.9], [85.0, 90.0], [89.5, 94.7]],
        bucketsPassed: [[18, 18], [17, 16], [17, 18], [17, 18]],
    },
    {
        kv: "Q4_0 KV",
        defaultKv: "F16 KV",
        weights: "UD-Q4_K_M",
        setup: "llama.cpp, UD-Q4_K_M",
        suite: [94.8, 88.3],
        passed: [73, 68],
        tokps: [30.3, 15.2],
        speed: "2.0x slower",
        buckets: [[95.0, 90.0], [100.0, 94.4], [90.0, 75.0], [94.7, 94.7]],
        bucketsPassed: [[19, 18], [18, 17], [18, 15], [18, 18]],
    },
];

export const kvSweep = sweep.map((run) => ({ ...run, bucket64k: run.buckets[2] }));
export const kvTasks = 77;

export interface Flips {
    label: string;
    setup: string;
    bothPass: number;
    bothFail: number;
    /** The baseline passes and the candidate fails. */
    regressions: number;
    /** The baseline fails and the candidate passes. */
    improvements: number;
    /** Share of the shared tasks whose outcome flipped, in percent, as published. */
    flipRate: number;
    /** pass@1 in percent: [baseline, candidate]. */
    pass: [number, number];
    balance: string;
    /** The rows where regressions stop cancelling against improvements. */
    broke?: boolean;
}

/** Section 4: paired per-task outcomes, each candidate against its own baseline. */
export const churn: { title: string; note: string; baseline: string; tasks: number; rows: Flips[] }[] = [
    {
        title: "Weight quantization against BF16",
        note: "N = 300 deterministic tasks, temperature 0.0",
        baseline: "BF16",
        tasks: 300,
        rows: [
            { label: "FP8", setup: "8 bpw, vLLM, GCP G4 96GB", bothPass: 174, bothFail: 83, regressions: 23, improvements: 20, flipRate: 14.3, pass: [65.7, 64.7], balance: "symmetric" },
            { label: "NVFP4", setup: "~4 bpw, vLLM, GCP G4 96GB", bothPass: 173, bothFail: 81, regressions: 24, improvements: 22, flipRate: 15.3, pass: [65.7, 65.0], balance: "symmetric" },
            { label: "GGUF UD-Q4_K_M", setup: "~4 bpw, llama.cpp, GCP G4 96GB", bothPass: 174, bothFail: 85, regressions: 23, improvements: 18, flipRate: 13.7, pass: [65.7, 64.0], balance: "near-symmetric" },
            { label: "MLX oQ3e-mtp", setup: "~3 bpw, oMLX, affine8 KV, M5 32GB", bothPass: 179, bothFail: 84, regressions: 18, improvements: 19, flipRate: 12.3, pass: [65.7, 66.0], balance: "symmetric" },
            { label: "GGUF UD-IQ2_XXS", setup: "~2.1 bpw, llama.cpp, GCP G4 96GB", bothPass: 167, bothFail: 88, regressions: 30, improvements: 15, flipRate: 15.0, pass: [65.7, 60.7], balance: "2:1 negative", broke: true },
        ],
    },
    {
        title: "KV-cache swap on fixed weights",
        note: "N = 77 long-context repo tasks, 16K to 128K",
        baseline: "the same weights on their default KV",
        tasks: 77,
        rows: [
            { label: "FP8 + FP8-KV", setup: "vLLM, BF16 KV to FP8 KV", bothPass: 66, bothFail: 4, regressions: 3, improvements: 4, flipRate: 9.1, pass: [89.6, 90.9], balance: "balanced" },
            { label: "UD-Q4_K_M + Q4_0-KV", setup: "llama.cpp, F16 KV to Q4_0 KV", bothPass: 67, bothFail: 3, regressions: 6, improvements: 1, flipRate: 9.1, pass: [94.8, 88.3], balance: "6:1 negative", broke: true },
        ],
    },
];

/** Every verified run behind the report: 6 x 300 on the curve, 2 x 77 on the sweep. */
export const verifiedRuns = 1954;
