// Anumana-KernelLab, fused NVFP4 paged KV decode for ExLlamaV3 on two architectures: the numbers
// behind Figs. 5 to 7 of Report No. 2 (src/content/reports/02-anumana-kernellab-sm120.md).
//
// Every value is written out of the report's chart spec, which is itself read from the tracked
// benchmark, ptxas and end-to-end logs under results/kernellab/c02_exl3_nvfp4/ in
// github.com/nodelike/anumana. Nothing is rounded or recomputed, so no figure can drift from the
// published JSON. The baseline that dequantizes NVFP4 to FP16 in Triton on every step is named
// for what it does: unfused NVFP4 Triton.

/** A measured reference a figure draws a line at. */
export interface ReferenceLine {
    label: string;
    value: number;
    unit?: string;
}

/** One speedup on the NVIDIA L4, before the prmt.b32 fix (stack LUT) and after it. */
export interface PrmtPair {
    metric: string;
    before: number;
    beforeMin: number;
    beforeMax: number;
    /** Shapes under 1.0x, of the shapes measured. */
    beforeReg: string;
    after: number;
    afterMin: number;
    afterMax: number;
    afterReg: string;
    /** after over before, as the report prints it. */
    improvementFactor: number;
}

/** What ptxas reported for the 90 kernel instantiations of one target. */
export interface PtxasAudit {
    stackKernels: number;
    maxStackBytes?: number;
    spillKernels: number;
    maxSpillStoreBytes?: number;
    maxSpillLoadBytes?: number;
    sassPrmtOps?: number;
    sassF2fpE2m1Ops?: number;
    sassLdlOps?: number;
    sassStlOps?: number;
    note?: string;
}

/** A speedup across the 17 HBM-streaming shapes: its geomean, and the shapes at either end. */
export interface SpeedupSlice {
    nShapes: number;
    geomean: number;
    min: number;
    minShape: string;
    max: number;
    maxShape: string;
    /** Shapes where the fused kernel is the slower of the two. */
    regressions: number;
}

/** One of the four baselines the fused kernel is timed against on sm_120. */
export interface H2hBaseline {
    id: string;
    label: string;
    cold: SpeedupSlice;
    /** Null where the baseline cannot be captured in a CUDA Graph. */
    graph: SpeedupSlice | null;
    graphNote?: string;
    all24DenseNote?: string;
}

/** One ExLlamaV3 cache mode on real Qwen3-8B. Every array runs along contextLengths. */
export interface E2eMode {
    id: string;
    label: string;
    highlight: boolean;
    decodeTokS: number[];
    decodeMsPerTok: number[];
    decodePeakVramGib: number[];
    overallPeakVramGib: number[];
    kvCacheGib: number[];
    speedupVsUnfused?: number[];
    greedyMatchVsUnfused?: string[];
    absPplDeltaVsUnfused?: number[];
}

/** A note the spec pins to one panel of the end-to-end figure. */
export interface E2eAnnotation {
    panel: "decode_tok_s" | "decode_peak_vram_gib" | "parity_footnote";
    x: string;
    text: string;
}

/** Fig. 6: the NVIDIA L4 (sm_89) before and after one prmt.b32 instruction. */
export const sm89: {
    id: string;
    figureNumber: number;
    title: string;
    subtitle: string;
    hardware: {
        name: string;
        arch: string;
        smCount: number;
        vramGib: number;
        copyRooflineGbps: number;
        peakColdGbps: number;
        peakColdRooflinePct: number;
        peakColdShape: string;
    };
    pairs: PrmtPair[];
    ptxas: { totalKernels: number; l4Before: PtxasAudit; l4After: PtxasAudit; blackwellSm120f: PtxasAudit };
    flashinferXqa: { status: string; version: string; exactError: string; shapesFailed: string };
    honestCaveatsNote: string;
    caption: string;
} = {
    id: "c02-sm89-prmt-breakthrough",
    figureNumber: 6,
    title: "Two-Architecture Breakthrough on Ada L4 (sm_89): Before vs After One prmt.b32 Instruction",
    subtitle: "Replacing a spilling stack LUT with register-file prmt.b32 rescued Ada L4 where FlashInfer XQA NVFP4 refuses to run",
    hardware: {
        name: "NVIDIA L4",
        arch: "sm_89",
        smCount: 58,
        vramGib: 22.03,
        copyRooflineGbps: 231.7,
        peakColdGbps: 238.1,
        peakColdRooflinePct: 102.7,
        peakColdShape: "dense_D256_g8_b16_s131072",
    },
    pairs: [
        {
            metric: "Dense Cold vs Unfused NVFP4 Triton (24 shapes)",
            before: 0.6861,
            beforeMin: 0.4439,
            beforeMax: 0.7516,
            beforeReg: "24/24",
            after: 6.0766,
            afterMin: 2.7804,
            afterMax: 7.8207,
            afterReg: "0/24",
            improvementFactor: 8.86,
        },
        {
            metric: "QSA Sparse Cold vs Unfused NVFP4 Triton (6 shapes)",
            before: 21.5148,
            beforeMin: 10.1209,
            beforeMax: 46.3529,
            beforeReg: "0/6",
            after: 71.0652,
            afterMin: 27.6463,
            afterMax: 183.8724,
            afterReg: "0/6",
            improvementFactor: 3.3,
        },
        {
            metric: "HBM Graph vs ExLlamaV3 Q4 (17 shapes)",
            before: 0.1439,
            beforeMin: 0.1328,
            beforeMax: 0.1588,
            beforeReg: "17/17",
            after: 1.4238,
            afterMin: 1.2965,
            afterMax: 1.6264,
            afterReg: "0/17",
            improvementFactor: 9.89,
        },
        {
            metric: "HBM Graph vs ExLlamaV3 FP16 (17 shapes)",
            before: 0.2925,
            beforeMin: 0.275,
            beforeMax: 0.3083,
            beforeReg: "17/17",
            after: 2.9534,
            afterMin: 2.6812,
            afterMax: 3.1929,
            afterReg: "0/17",
            improvementFactor: 10.1,
        },
    ],
    ptxas: {
        totalKernels: 90,
        l4Before: {
            stackKernels: 56,
            maxStackBytes: 320,
            spillKernels: 26,
            maxSpillStoreBytes: 52,
            maxSpillLoadBytes: 52,
        },
        l4After: {
            stackKernels: 16,
            maxStackBytes: 288,
            spillKernels: 8,
            maxSpillStoreBytes: 8,
            maxSpillLoadBytes: 12,
            sassPrmtOps: 7754,
            note: "8x D=512 (144-288B stack, 0 spills) + 8x D=128 (8B stack, 4-8B st / 4-12B ld)",
        },
        blackwellSm120f: {
            stackKernels: 0,
            spillKernels: 0,
            sassF2fpE2m1Ops: 3776,
            sassLdlOps: 0,
            sassStlOps: 0,
        },
    },
    flashinferXqa: {
        status: "UNSUPPORTED",
        version: "0.7.7",
        exactError: "AssertionError: XQA NVFP4 KV is only supported on SM12x GPUs",
        shapesFailed: "24/24",
    },
    honestCaveatsNote: "Small L2-resident L4 shapes sit <1x vs exl3_quant_q4 cold (11/30) and exl3_fp16 QSA Graph (0.85x geo), while HBM-streaming L4 Graph beats Q4 (1.42x) and FP16 (2.95x) with 0/17 regressions.",
    caption: "Ada Lovelace (NVIDIA L4, sm_89, 231.7 GB/s copy roofline) before vs after replacing the pre-Blackwell stack LUT with a single PTX prmt.b32 byte-permute instruction. Stack-bearing kernels fell from 56/90 to 16/90, spills fell from 26/90 to 8/90, dense decode jumped 8.86x from 0.69x to 6.08x vs unfused NVFP4 Triton (and up to 183.87x on QSA), and 4-tool compute-sanitizer passed 0/4. FlashInfer 0.7.7 XQA NVFP4 refuses to run on sm_89. Sources: tracked sm_89 benchmark and ptxas logs.",
};

/** Fig. 5: the fused kernel against all four baselines on the 17 HBM-streaming shapes. */
export const h2h: {
    id: string;
    figureNumber: number;
    title: string;
    subtitle: string;
    referenceLine: ReferenceLine;
    baselines: H2hBaseline[];
    caption: string;
} = {
    id: "c02-sm120-4baseline-h2h",
    figureNumber: 5,
    title: "Blackwell sm_120 4-Baseline Head-to-Head (HBM-Streaming Cold & CUDA Graph)",
    subtitle: "Geomean speedup with exact min/max range whiskers and regression counts across 17 HBM-streaming shapes (>128 MiB KV)",
    referenceLine: {
        value: 1,
        label: "1.0x Parity",
    },
    baselines: [
        {
            id: "unfused_nvfp4_triton",
            label: "ExLlamaV3 Unfused NVFP4 Triton",
            cold: {
                nShapes: 17,
                geomean: 6.3876,
                min: 4.9443,
                minShape: "dense_D128_g4_b1_s131072",
                max: 7.8254,
                maxShape: "dense_D256_g8_b16_s262144",
                regressions: 0,
            },
            graph: null,
            graphNote: "No CUDA Graph support in unfused Triton; all-30-shape cold geo = 7.04x (QSA up to 74.05x)",
        },
        {
            id: "exl3_fp16",
            label: "ExLlamaV3 FP16 KV Cache",
            cold: {
                nShapes: 17,
                geomean: 2.8284,
                min: 2.3395,
                minShape: "dense_D128_g4_b1_s131072",
                max: 3.3149,
                maxShape: "dense_D256_g8_b16_s262144",
                regressions: 0,
            },
            graph: {
                nShapes: 17,
                geomean: 3.2116,
                min: 2.8968,
                minShape: "dense_D256_g8_b1_s262144",
                max: 3.4054,
                maxShape: "dense_D256_g8_b16_s262144",
                regressions: 0,
            },
        },
        {
            id: "exl3_quant_q4",
            label: "ExLlamaV3 Native Q4 KV Cache",
            cold: {
                nShapes: 17,
                geomean: 1.3911,
                min: 1.0567,
                minShape: "dense_D128_g4_b1_s131072",
                max: 1.8254,
                maxShape: "dense_D128_g4_b16_s262144",
                regressions: 0,
            },
            graph: {
                nShapes: 17,
                geomean: 1.5837,
                min: 1.3122,
                minShape: "dense_D128_g4_b1_s262144",
                max: 1.9936,
                maxShape: "dense_D256_g8_b1_s262144",
                regressions: 0,
            },
        },
        {
            id: "flashinfer_xqa_nvfp4",
            label: "FlashInfer 0.7.7 XQA NVFP4 (Dense Only)",
            cold: {
                nShapes: 17,
                geomean: 1.0247,
                min: 0.9511,
                minShape: "dense_D256_g8_b4_s131072",
                max: 1.1648,
                maxShape: "dense_D128_g4_b16_s65536",
                regressions: 9,
            },
            graph: {
                nShapes: 17,
                geomean: 1.0094,
                min: 0.8592,
                minShape: "dense_D256_g8_b16_s16384",
                max: 1.1847,
                maxShape: "dense_D128_g4_b16_s16384",
                regressions: 10,
            },
            all24DenseNote: "All 24 dense shapes: 1.0407x cold (11/24 <1x), 1.0070x Graph (13/24 <1x); QSA unsupported",
        },
    ],
    caption: "Blackwell sm_120 pure-decode speedup across all 4 baselines on the 17 HBM-streaming shapes (>128 MiB KV payload; 5x25 cold trials and 10x50 CUDA Graph trials). Dots mark geomean; whiskers mark exact per-shape min and max. Our kernel beats unfused NVFP4 Triton (6.39x HBM cold, 7.04x all-30 cold), ExLlamaV3 FP16 (3.21x Graph), and ExLlamaV3 Q4 (1.58x Graph) with 0/17 regressions, and achieves roofline parity with NVIDIA FlashInfer 0.7.7 XQA NVFP4 (1.02x cold, 1.01x Graph; 9/17 and 10/17 shapes <1x) while supporting PAGE_SIZE=256, QSA sparse gather, BC_Attention CUDA Graphs, and Ada/Ampere GPUs. Source: tracked sm_120 30-shape benchmark logs.",
};

/** Fig. 7: real Qwen3-8B from 16K to 262K tokens under the four cache modes. */
export const e2e: {
    id: string;
    figureNumber: number;
    title: string;
    subtitle: string;
    contextLengths: number[];
    contextLabels: string[];
    modes: E2eMode[];
    annotations: E2eAnnotation[];
    caption: string;
} = {
    id: "c02-qwen3-e2e-decode-vram",
    figureNumber: 7,
    title: "Real Qwen3-8B End-to-End Inference (16K to 262K): Decode Speed & Decode Peak VRAM",
    subtitle: "Full-model real-text decode throughput (tok/s) and decode peak VRAM (GiB) across all 4 ExLlamaV3 cache modes on Blackwell sm_120",
    contextLengths: [16384, 65536, 131072, 262144],
    contextLabels: ["16K", "65K", "131K", "262K"],
    modes: [
        {
            id: "nvfp4_fused",
            label: "NVFP4 Fused (Ours)",
            highlight: true,
            decodeTokS: [159.24, 126.05, 101.02, 73.64],
            decodeMsPerTok: [6.28, 7.93, 9.9, 13.58],
            decodePeakVramGib: [4.384, 6.282, 8.813, 13.876],
            overallPeakVramGib: [4.935, 6.835, 9.521, 15.084],
            kvCacheGib: [0.653, 2.551, 5.082, 10.145],
            speedupVsUnfused: [1.392, 2.657, 3.707, 4.929],
            greedyMatchVsUnfused: ["33/33", "33/33", "15/33", "33/33"],
            absPplDeltaVsUnfused: [0.0078, 0.0031, 0.3958, 0.0059],
        },
        {
            id: "quant_q4",
            label: "ExLlamaV3 Q4",
            highlight: false,
            decodeTokS: [155.43, 118.51, 90.98, 62.43],
            decodeMsPerTok: [6.43, 8.44, 10.99, 16.02],
            decodePeakVramGib: [4.384, 6.282, 8.813, 13.876],
            overallPeakVramGib: [4.935, 6.835, 9.521, 15.084],
            kvCacheGib: [0.653, 2.551, 5.082, 10.145],
        },
        {
            id: "fp16",
            label: "ExLlamaV3 FP16",
            highlight: false,
            decodeTokS: [134.55, 81.17, 53.72, 32.06],
            decodeMsPerTok: [7.43, 12.32, 18.61, 31.19],
            decodePeakVramGib: [6.051, 12.801, 21.801, 39.801],
            overallPeakVramGib: [6.605, 13.355, 22.355, 40.355],
            kvCacheGib: [2.32, 9.07, 18.07, 36.07],
        },
        {
            id: "nvfp4_unfused",
            label: "Unfused NVFP4 Triton",
            highlight: false,
            decodeTokS: [114.38, 47.45, 27.25, 14.94],
            decodeMsPerTok: [8.74, 21.08, 36.69, 66.93],
            decodePeakVramGib: [4.449, 6.537, 9.318, 14.881],
            overallPeakVramGib: [4.935, 6.835, 9.521, 15.084],
            kvCacheGib: [0.653, 2.551, 5.082, 10.145],
        },
    ],
    annotations: [
        {
            panel: "decode_tok_s",
            x: "262K",
            text: "4.93x vs unfused Triton (73.64 vs 14.94 tok/s); 1.18x vs Q4; 2.30x vs FP16",
        },
        {
            panel: "decode_peak_vram_gib",
            x: "262K",
            text: "-1.005 GiB decode peak vs unfused Triton (overall peak 15.084 GiB unchanged by chunked prefill)",
        },
        {
            panel: "parity_footnote",
            x: "131K",
            text: "Greedy parity: 33/33 at 16K, 65K, 262K (abs PPL delta <= 0.0078); 15/33 at 131K from a single 0.0075-nat step-13 tie",
        },
    ],
    caption: "Real-text Qwen3-8B end-to-end decode throughput (left) and decode peak VRAM (right) from 16K to 262K tokens on 96 GB Blackwell sm_120 (32 decode steps = 33 greedy tokens). Fused NVFP4 reaches 73.64 tok/s at 262K (4.93x vs unfused Triton, 1.18x vs Q4, 2.30x vs FP16) while saving 1.005 GiB of decode peak VRAM vs unfused Triton (overall peak 15.084 GiB is unchanged because chunked prefill calls get_kv()). Prefill parity is 1.000x at 65K, 131K, and 262K (16K unfused Triton/Q4 paid a one-time Triton IS_SPLIT=True JIT compile). Source: tracked sm_120 Qwen3-8B E2E logs.",
};
