// Optional editorial overrides keyed by "owner/repo#number" (canonical repo casing).
// Any new PR not listed here still appears automatically using GitHub metadata.
export const UPSTREAM_NOTES = {
    "turboderp-org/exllamav3#713": {
        kind: "Feature",
        title: "DFlash2 speculative decoding on looped targets (Inkling 2 Mini) plus selector_softcap_mode",
        proof: "1.62x decode at c1 (50.04 to 80.94 tok/s) on L4; 61/61 CUDA tests",
    },
    "vllm-project/vllm#73244": {
        kind: "Fix",
        title: "Defer TritonExperts activation quant under DP without EP (FP8/INT8 MoE + LoRA startup crash)",
        proof: "5 regression tests fail on base, all pass on fix",
    },
    "flashinfer-ai/flashinfer#10662": {
        kind: "Fix",
        title: "Missing __syncwarp() in attention output writeback (prefill, persistent, MLA, MLA Hopper)",
        proof: "racecheck hazards 56 to 0, bitwise-identical output on SM89",
    },
    "flashinfer-ai/flashinfer#10663": {
        kind: "Fix",
        title: "Skip private MemPool in _get_stream_cache_buf under cudaMallocAsync",
        proof: "RuntimeError removed; eager + CUDA graph capture tests pass on SM89",
    },
    "sgl-project/sglang#56900": {
        kind: "Fix",
        title: "Gemma 4 vision: honor padding mask on varlen attention backends",
        proof: "cos vs sdpa 0.741 to 0.99999, padding leak 3.47 to 0 on L4",
    },
    "ml-explore/mlx-lm#2163": {
        kind: "Fix",
        title: "qwen4_exp: protect control gates, QSA indexer, and hyper-connection mixers in quant_predicate",
        proof: "Prevents low-bit collapse for +0.63% size at 4-bit (+187 MiB)",
    },
    "ggml-org/llama.cpp#34254": {
        kind: "Fix",
        title: "DFlash: load and apply optional attention biases",
        proof: "Loads 123/123 tensors (was 91); 1.29x decode on M5 Metal, exact greedy match",
    },
    "jundot/omlx#6286": {
        kind: "Perf",
        title: "MoE offload: two-tier Zipfian expert slot cache and anti-inversion prefill",
        proof: "~40% fewer decode NVMe misses; +10.4% cold, +20.9% warm decode on M5 32GB",
    },
    "jundot/omlx#6479": {
        kind: "Fix",
        title: "Tool calling: keep quoted <function= and <tool_call> tags as text (supersedes #6236)",
        proof: "Credited co-author merge on Dec 16, 2026 superseding #6236; fixes #6233 and drifted Qwen4 calls",
    },
    "turboderp-org/exllamav3#722": {
        kind: "Feature",
        title: "NanbeigeForCausalLM looped transformer and looped DFlash2 support",
        proof: "3.19x decode at c1 (16.89 to 53.95 tok/s); 768/768 greedy-exact at c3 on L4",
    },
    "turboderp-org/exllamav3#739": {
        kind: "Fix",
        title: "CPU MoE: shut down and skip idle component workers on unload/load",
        proof: "14 new nogpu tests fail on dev, all pass on fix; 39 passed across four test files",
    },
    "sybil-solutions/local-ai-registry#685": {
        kind: "Recipe",
        title: "apple-m5-32gb: Qwen4-35B-A3B oQ3e-mtp at 128K on oMLX 0.8.6rc1",
        proof: "6/6 lab gates; 46.8 tok/s decode, 927 tok/s cold prefill at 106K",
    },
    "NVIDIA/hyperflare-inference#999": {
        kind: "Fix",
        title: "Server: sanitize non-finite generation logprobs to -9999.0",
        proof: "Prevents OpenAI SDK JSON parse crashes across Chat, Completions, and Responses",
    },
    "NVIDIA/hyperflare-inference#1000": {
        kind: "Fix",
        title: "GemmaCall: handle JSON Schema unions and nullable wrappers",
        proof: "Merged Dec 16, 2026; bounded recursive walker with 9/9 gemma_call and 140/140 output tests on Linux aarch64",
    },
    "sgl-project/sglang#57650": {
        kind: "Feature",
        title: "SM120 Blackwell CuTeDSL MoE grouped GEMM and fused down_b LoRA kernels",
        proof: "1.60x live 8-adapter Qwen3-30B-A3B-NVFP4 decode vs Marlin; 0/4 sanitizer errors; 0 B spill",
    },
};

// Upstream PRs merged by a maintainer that supersede a nodelike PR and credit
// Kishore Gunalan via Co-authored-by (not returned by GitHub's author:nodelike query).
export const COAUTHORED_MERGES = [
    {
        repo: "jundot/omlx",
        number: 6479,
        status: "merged",
        mergedAt: "2026-12-16T06:08:28Z",
        createdAt: "2026-12-16T00:00:00Z",
    },
];
