import { sikemuxHref } from "./site";
import type { TrackId } from "./tracks";

export interface Pillar {
    index: string;
    name: string;
    kind: string;
    pitch: string;
    body: string;
    facts: string[];
    links: { label: string; href: string; primary?: boolean }[];
    accent: "violet" | "mint" | "amber";
}

export const pillars: Pillar[] = [
    {
        index: "01",
        name: "Sikemux",
        kind: "Agent workspace",
        pitch: "A native workspace for running a team of coding agents.",
        body: "Claude Code, Codex, and Antigravity on your own subscriptions. A chief agent splits the work across isolated git worktrees, with shared memory, a real browser, and phone apps.",
        facts: ["Native Rust", "macOS, Windows, Linux", "Open source, MIT"],
        links: [
            { label: "sikemux.com", href: sikemuxHref("studio_card"), primary: true },
            { label: "GitHub", href: "https://github.com/nodelike/sikemux" },
        ],
        accent: "violet",
    },
    {
        index: "02",
        name: "Anumana",
        kind: "Inference lab",
        pitch: "Where open models break on consumer hardware, measured.",
        body: "Quantization cliffs, 128K KV-cache retention, and sanitizer-gated CUDA kernels for Blackwell sm_120, with serving recipes for Macs and single GPUs across vLLM, llama.cpp, MLX, and oMLX.",
        facts: ["Quantization cliffs", "128K KV retention", "Mac + single-GPU recipes"],
        links: [
            { label: "Research", href: "/research", primary: true },
            { label: "GitHub", href: "https://github.com/nodelike/anumana" },
        ],
        accent: "mint",
    },
    {
        index: "03",
        name: "QuantCliff-128K",
        kind: "Open benchmark",
        pitch: "2,632 sandbox-verified tasks. Zero LLM judges.",
        body: "Deterministic Python, Rust, C, SQLite, and tool-replay tasks at exact token lengths up to 128K. A stdlib CLI runs it: quantcliff eval, quantcliff diagnose, verify-submission.",
        facts: ["2,632 tasks + Lite-300", "Exact lengths to 128K", "CC-BY-4.0 dataset"],
        links: [
            { label: "GitHub", href: "https://github.com/nodelike/QuantCliff-128K", primary: true },
            { label: "Hugging Face", href: "https://huggingface.co/datasets/nodelike/QuantCliff-128K" },
        ],
        accent: "amber",
    },
];

export const tools = [
    {
        name: "ademark",
        body: "Benchmarks agentic dev environments on macOS.",
        href: "https://github.com/nodelike/ademark",
        meta: "Apache-2.0",
    },
    {
        name: "ContourEQ",
        body: "Driverless, low-latency 10-band EQ for macOS.",
        href: "https://github.com/nodelike/contoureq",
        meta: "MIT",
    },
];

export const inProgress: { model: string; study: string; track: TrackId }[] = [
    { model: "Gemma-4-26B-A4B-it", study: "Post-training quantization vs official Google QAT checkpoints", track: "benchmarks" },
    { model: "Inkling-2-Mini", study: "3x looped MoE architecture, BF16 vs quantized on QuantCliff-128K", track: "benchmarks" },
    { model: "Nanbeige4.3-3B", study: "2x looped dense: BF16 vs quantized on QuantCliff-128K", track: "benchmarks" },
];
