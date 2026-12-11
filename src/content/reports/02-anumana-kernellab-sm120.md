---
number: 2
track: kernels
title: "Autonomous GPU Kernels on Blackwell (102 minutes of closed-loop kernel search, 4-bit paged KV cache, and what actually survives 128K inference)"
shortTitle: "Autonomous GPU Kernels on Blackwell"
description: "55 GPU-verified candidates in 1.70 hours on a single 96 GB RTX PRO 6000 Blackwell: 5 unsafe kernels caught by 4-tool compute-sanitizer, 1.27x to 1.78x dense 128K KV4 paged decode speedup at 3.11x BF16 KV capacity, 0 regressions on QuantCliff-128K, and an Amdahl's Law audit of live 40-layer Qwen4-35B-A3B-FP8 decode."
summary: "55 GPU-verified kernel candidates evolved in 102 minutes on one 96 GB Blackwell sm_120 GPU. Four-tool compute-sanitizer caught 5 unsafe candidates (11.4%) that passed numerical fuzzing. The surviving NVFP4 paged-decode kernel beats FlashInfer FP8 E4M3 by 1.27x to 1.78x at 131K context, expands live 96 GB vLLM capacity to 6.91M KV tokens (3.11x BF16, 1.66x FP8), and scores 21/24 vs 21/24 (0 regressions, 4/4 at 131K) on QuantCliff-128K."
deck: "We let an autonomous loop write, fuzz, sanitize, and benchmark 55 CUDA and Triton kernels on one 96 GB Blackwell GPU. Here is what got faster at 128K, what silently broke memory safety, and what barely moved the needle end to end."
highlights:
  - metric: "1.78x"
    label: "peak 131K KV decode speedup vs FlashInfer FP8"
  - metric: "3.11x"
    label: "live 96 GB KV capacity vs BF16 (6.91M tokens)"
  - metric: "5 / 44"
    label: "fuzz-passing kernels caught by sanitizer"
  - metric: "21 / 24"
    label: "QuantCliff-128K parity (0 regressions)"
publishedAt: 2026-12-11
model: "Qwen/Qwen4-35B-A3B-FP8"
tasksRun: "55 kernels (Campaign 01) + 24 paired QuantCliff-128K + 9 E2E shapes"
engines: ["vLLM 0.35.0rc1", "FlashInfer 0.7.6 / 0.7.7", "FLA 0.6.1", "Triton 3.8.0"]
hardware: ["GCP G4 RTX PRO 6000 Blackwell 96GB (sm_120)"]
benchmark: "Anumana-KernelLab 5-Gate + QuantCliff-128K"
figure: "kernellab-evolution"
ogImage: "/images/og-report-02-v2.jpg"
ogImageAlt: "Nodelike Report No. 2. Autonomous GPU Kernels on Blackwell. 55 candidates evolved in 102 minutes on one 96 GB GPU. Three figures on a rule: 1.78x peak 128K decode speedup, 3.11x KV cache capacity, and 5 of 44 silent bugs caught."
ogImageWidth: 1200
ogImageHeight: 630
ogTitle: "Autonomous GPU Kernels on Blackwell | Nodelike"
ogDescription: "An autonomous loop evolved 55 GPU kernels in 102 minutes on one 96 GB Blackwell GPU: up to 1.78x faster 128K KV decode, 3.11x KV capacity, 0 accuracy loss, and 5 silent memory bugs caught."
findings:
  - metric: "1.67x"
    label: "Dense 128K KV4 decode vs FlashInfer FP8"
    detail: "Hardware E2M1 fp4x2 dequant plus sm_120a FP16 MMA beats FlashInfer 0.7.6.post1 FP8 by 1.40x to 1.67x at D=256 (saving 7.80 ms/step across 10 dense layers at bs=16, 131K) and 1.27x to 1.78x at D=128."
    tone: pass
  - metric: "3.11x"
    label: "Live 96 GB KV capacity, zero 128K regressions"
    detail: "Live vLLM on 96 GB Blackwell holds 6,914,509 NVFP4 KV tokens (52.75 concurrent 128K sequences vs 31.88 FP8 and 16.95 BF16). Paired QuantCliff-128K holds 21/24 vs 21/24 (4/4 at 131K)."
    tone: accent
  - metric: "11.4%"
    label: "Functionally passing kernels failed sanitizer"
    detail: "Four-tool compute-sanitizer (memcheck, racecheck, initcheck, synccheck) rejected 5 of 44 numerically passing candidates, catching 2 CUDA invalid-handle faults and 3 Triton shared-memory write races."
    tone: cliff
links:
  - { label: "KernelLab harness on GitHub", href: "https://github.com/nodelike/anumana/tree/main/bench/kernellab" }
  - { label: "Campaign 01 summary JSON", href: "https://github.com/nodelike/anumana/blob/main/results/kernellab/campaign_01_summary.json" }
  - { label: "Step 4 E2E & QuantCliff JSON", href: "https://github.com/nodelike/anumana/blob/main/results/kernellab/step4_e2e_qwen4_sm120.json" }
  - { label: "KV4 champion kernel", href: "https://github.com/nodelike/anumana/blob/main/results/kernellab/kv4_paged_decode_sm120/best_kernel.py" }
  - { label: "GDN champion kernel", href: "https://github.com/nodelike/anumana/blob/main/results/kernellab/gdn_recurrent_sm120/best_kernel.py" }
  - { label: "QuantCliff-128K benchmark", href: "https://github.com/nodelike/QuantCliff-128K" }
tags: ["blackwell", "sm120", "cuda", "triton", "kv-cache", "nvfp4", "gdn", "compute-sanitizer", "vllm"]
draft: false
---

A **GPU kernel** is the low-level CUDA or Triton math code running across thousands of GPU cores, where shuttling bytes from 96 GB VRAM is the real speed limit. **`compute-sanitizer`** is NVIDIA's hardware memory- and thread-bug detector, catching silent corruption normal accuracy tests miss.

Automated kernel-search papers usually stop at a warm-cache microbenchmark table: nobody runs `compute-sanitizer`, nobody performs an L2 flush (clearing fast on-chip cache so timings measure real VRAM reads), and nobody tests inside a live 40-layer serving engine to see if Amdahl's Law (speeding up a tiny runtime slice barely moves total speed) or sparsity erases the gain.

`Anumana-KernelLab` puts every evolved candidate through an immutable 5-gate verifier on Blackwell `sm_120` silicon (NVIDIA RTX PRO 6000 Blackwell Server Edition, 96 GB GDDR7, `1,454.34 GB/s` empirical streaming roofline), followed by live `vLLM` integration on `Qwen/Qwen4-35B-A3B-FP8` and paired sandbox grading on `QuantCliff-128K`.

### The 30-Second Takeaway

- **The safety catch.** 5 of 44 fuzz-passing kernels failed `compute-sanitizer`: three raced on on-chip shared memory and two hit invalid CUDA handles. A speed-only harness would have ranked all five.
- **The 4-bit KV win.** One 96 GB card holds 3.11x BF16 KV cache (saved memory of past tokens) with 0 `QuantCliff-128K` regressions, running up to 1.78x faster than FlashInfer FP8 on dense attention. Sparse Qwen4 still needs a fused kernel for live latency wins.
- **The Amdahl's Law check on GDN.** Our evolved Gated DeltaNet kernel beats stock vLLM by up to 1.18x in isolation, but those 30 layers take ~5% to 6% of a decode step, moving live throughput under 1%.

---

## 1. Why Workstation Blackwell (`sm_120`) Needs Its Own Kernels

Not all NVIDIA Blackwell GPUs execute the same low-level instructions, so datacenter kernels cannot run on single-server workstation cards. That split forces stock serving engines onto older fallbacks on 96 GB Blackwell silicon, where GDDR7 memory bandwidth bottlenecks every decode token.

Datacenter Blackwell (`sm_100`, B200/GB200) ships with 5th-generation Tensor Core UMMA instructions (`tcgen05.mma`), Tensor Memory (`TMEM`), and `>8 TB/s` HBM3e. Workstation Blackwell (`sm_120`, RTX PRO 6000 Blackwell Server Edition and RTX 5090) lacks both `tcgen05` and `TMEM`, using warp-level `mma.sync.aligned` instructions (with native `sm_120a` FP4/E2M1 conversion intrinsics) over `94.97 GiB` GDDR7, `188` SMs (streaming multiprocessors), and a `128 MiB` L2 cache.

Consequently, late-2026 serving stacks (`vLLM`, `FlashInfer`, `FLA`) fall back to Hopper `sm_90` or Ada `sm_89` paths on `sm_120`. We profiled our GCP `g4-standard-48` instance before Iteration 0:

| Hardware Parameter | Measured Value | Notes |
| :--- | :--- | :--- |
| GPU / Architecture | NVIDIA RTX PRO 6000 Blackwell Server Edition (`sm_120`) | `188` SMs, `600 W` TDP, `512`-bit GDDR7 bus |
| Addressable VRAM / L2 Cache | `94.97 GiB` (`96 GB` nominal) / `128 MiB` L2 | Verifier flushes `256 MiB` (`2x` L2) before every timed launch |
| Shared Memory / Registers | `101,376 B` opt-in SMEM per CTA / `65,536` regs per SM | Max `1,536` threads/SM (`48` warps/SM) |
| GDDR7 Streaming Roofline | **`1,454.34 GB/s`** empirical median (`1,597.57 GB/s` theoretical) | Roofline denominator for all `% of roofline` figures |
| Dense GEMM Peak (BF16 / FP8) | `396.8 TFLOPS` BF16 / `691.4 TFLOPS` FP8 | Compute-bound only when arithmetic intensity exceeds ~270 FLOP/B |
| Software Stack | PyTorch `2.14.0+cu130`, Triton `3.8.0`, FLA `0.6.1`, vLLM `0.35.0rc1.dev785` | FlashInfer `0.7.7` (Campaign 01) / `0.7.6.post1` (Step 4) |

On a `1,454.34 GB/s` bus, every byte moved hits wall-clock latency. Packing 128K KV cache from FP8 (`1 byte/elem`) into 4-bit E2M1 (`0.5 byte/elem` plus per-16-element scales) halves KV payload traffic and triples 96 GB capacity, provided unpacking does not turn compute-bound on `sm_120`.

---

## 2. How `Anumana-KernelLab` Verifies and Evolves Kernels

Automated kernel search is easy to game unless the grading harness is locked down. `Anumana-KernelLab` runs every candidate through five immutable gates to reject numerical bugs, memory hazards, and cached-timing illusions before feeding real hardware counters into the next generation.

The harness pairs `bench/kernellab/gates.py` with a multi-island Pareto archive (`bench/kernellab/archive.py`). Each target evolves across three parallel islands (`island_1_splitkv`, `island_2_gqa_vec4`, `island_3_sm120_lowlevel` for KV4; `island_1_occupancy`, `island_2_memory_fused`, `island_3_sm120_lowlevel` for GDN) so leaps from Triton to raw `sm_120a` CUDA C++ with `cp.async` (async VRAM copies) and PTX `mma.sync` are not pruned early by local Triton winners.

| Stage | Immutable Gate / Component | Enforcement Mechanism | Campaign 01 Funnel (`55` Total) |
| :--- | :--- | :--- | :--- |
| **Gate 1** | AST & static policy audit | Blocks forbidden imports, monkeypatching, and any path touching `heldout_shapes.py` | `55 / 55` passed (`0` fails) |
| **Gate 2** | FP32 oracle & adversarial fuzzing | 9 adversarial edge cases per target (`outlier_x100`, `-inf` gates, `varlen`, unaligned dims) | `44 / 55` passed (`11` caught: `1` GDN, `10` KV4) |
| **Gate 3** | 4-tool NVIDIA `compute-sanitizer` | Subprocess `memcheck`, `racecheck`, `initcheck`, `synccheck` (`--error-exitcode=42`, `PYTORCH_NO_CUDA_MEMORY_ALLOCATOR=1`) | `39 / 44` passed (**`5` caught**: `11.36%`) |
| **Gate 4** | Cold-L2 bench + hidden held-out | `256 MiB` L2 flush (`2x` L2) before every timed launch; scores visible `dev` + hidden `heldout_shapes.py` | `39 / 39` timed & archived |
| **Gate 5** | `sudo ncu` hardware counter loop | `--profile-from-start off` + `cudaProfilerStart/Stop` (`DRAM%`, `SM%`, `warps`, `stall_long_scoreboard`) via `ncu` (NVIDIA hardware profiler) + `cuobjdump` (spill inspector) | Feeds next generation without leaking held-out shapes |

### What the Funnel Caught and Protected

Gate 2 checks an FP32 oracle across 9 edge suites (`standard_gaussian`, `outlier_x100_softmax` / `outlier_x100_l2norm`, `gate_neginf`, `gate_neg1e4`, `noncontiguous_strided`, `unaligned_paged_lengths`, `unaligned_head_dim`, `varlen_cu_seqlens`, `batch_invariance`), catching 5 early KV4 kernels and 2 Gen 8 single-slice MMA variants on `outlier_x100_softmax`, plus 3 Gen 4 sub-warp variants on unaligned lengths and head dims. Gate 4's `2x` L2 flush removes cache-residency bias and scores hidden `heldout_shapes.py` targets (`bs=16, sl=131,072` for KV4; `bs=64, t=1`, `varlen`, `noncontig` for GDN) never exposed to the proposer.

### Verifier Integrity Note

Two infrastructure fixes landed before Generation 1 (`campaign_01_summary.json`): scoping `ncu` strictly via `cudaProfilerStart/Stop` on the dominant GPU-time kernel so helper launches cannot spoof counters, and switching large tensor setup (`n > 65,536`) in `_tensor.py` to a deterministic CPU `torch.Generator` to avoid Box-Muller timeouts at `131,072`. Zero thresholds, tolerances, or held-out shapes changed during Campaign 01.

---

## 3. The Safety Audit: 5 Fuzz-Passing Kernels Caught by Sanitizer

A GPU kernel can return exact numbers on every test input yet still hide a race condition or invalid memory handle that corrupts live traffic under load.

In December 2026, Ibn Ziad et al. (NVIDIA, *Correct but Unsafe: Memory- and Thread-Safety Violations in LLM-Generated CUDA Kernels*, `arXiv:2612.06798`) found roughly **1 in 17 (`~5.9%`)** functionally passing LLM-generated CUDA kernels still carried out-of-bounds accesses, uninitialized reads, or shared-memory races. Gate 3 caught nearly double that rate in Campaign 01: **`5` of `44` numerically passing candidates (`11.36%`)** failed 4-tool `compute-sanitizer` (`2/24 = 8.33%` GDN; `3/20 = 15.00%` KV4) after clearing Gate 1 AST checks and Gate 2 FP32 fuzzing.

| Candidate ID | Target / Island | Gate 3 Tool | Errors (`rc`) | Exact `compute-sanitizer` First Error Line | Root Cause |
| :--- | :--- | :--- | ---: | :--- | :--- |
| `gdn_gen2_i3_cuda_vec4_bv16` | GDN / `island_3_sm120_lowlevel` | `memcheck` | `1` (`42`) | Program hit `CUDA_ERROR_INVALID_HANDLE` (error 400) due to "invalid resource handle" on CUDA API call to `cuKernelGetFunction`. | Unvalidated CUDA driver handle lookup in JIT-compiled `sm_120` C++ extension launch path (`BLOCK_V=16, 128T`) |
| `gdn_gen2_i3_cuda_vec4_bv32_alg` | GDN / `island_3_sm120_lowlevel` | `memcheck` | `1` (`42`) | Program hit `CUDA_ERROR_INVALID_HANDLE` (error 400) due to "invalid resource handle" on CUDA API call to `cuKernelGetFunction`. | Same driver API invalid resource handle fault in 256-thread algebraic-overlap CUDA C++ variant |
| `kv4_gen2_i1_splitkv_exact` | KV4 / `island_1_splitkv` | `racecheck` | `8` (`42`) | Error: Race reported between Write access at `_kv4_g2_i1_stage1_kernel+0x5b80` in `kv4_gen2_i1_splitkv_exact.py:148` | Shared-memory write-after-write hazard lowered by Triton `3.8.0` in split-KV stage 1 |
| `kv4_gen3_i1_splitkv_safe_triton` | KV4 / `island_1_splitkv` | `racecheck` | `16` (`42`) | Error: Race reported between Write access at `_kv4_g3_i1_stage1_kernel+0x9a70` in `kv4_gen3_i1_splitkv_safe_triton.py:151` | Interleaved coalesced store attempted to fix Gen 2's race, but doubled shared-memory write races to 16 |
| `kv4_gen4_i1_splitkv_1warp_triton` | KV4 / `island_1_splitkv` | `racecheck` | `32` (`42`) | Error: Race reported between Write access at `_kv4_g4_i1_stage1_kernel+0x12990` in `kv4_gen4_i1_splitkv_1warp_triton.py:148` | Even after reducing to a single warp (`num_warps=1`), Triton's lowered shared-memory staging emitted 32 write races |

The KV4 Triton progression (`8 -> 16 -> 32` `racecheck` errors across Gen 2 to Gen 4) proves why sanitizer gating must be mandatory. The proposer explicitly tried to patch the bug ("fixes Triton racecheck hazard", "Race-free 1-warp Triton"), passed FP32 fuzzing every time, and *quadrupled* compiled SASS (GPU machine code) races even inside one warp (32 threads). Hard Gate 3 rejection forced the search onto `island_3_sm120_lowlevel` CUDA C++ with explicit `cp.async` staging and zero races.

---

## 4. 4-Bit KV Cache Decode: From 3% to 86.5% of GPU Bandwidth

At 128K context, reading saved KV history dominates both VRAM capacity and decode speed, so 4-bit KV packing unlocks 3x more concurrent users per GPU. Below is how hardware profiler feedback evolved `kv4_paged_decode_sm120` from `3%` to `86.5%` of GDDR7 bandwidth, beating FlashInfer FP8.

`Qwen/Qwen4-35B-A3B-FP8` is a 40-layer hybrid: **10 full-attention `D=256` Qwen Sparse Attention (QSA) layers** interleaved with **30 fixed-state Gated DeltaNet (GDN) layers** (Section 6). Because full-attention KV cache grows linearly with sequence length and batch size, `Anumana-KernelLab` evolved a `sm_120a` CUDA kernel from scratch to read half the KV payload and outrun `FlashInfer` FP8 E4M3.

### How `sudo ncu` Hardware Profiling Drove the Search from `0.10x` to `1.68x`

On `dev_bs16_sl32768` (`201.3 MB` moved), `ncu` counters converted each hardware bottleneck (SIMT compute saturation, register spills to slow stack memory, then per-block SMEM ceilings) into the next mutation:

| Milestone Generation | Candidate ID | `ncu` DRAM% | `ncu` SM% | Warps Active% | `cuobjdump` Profile | Key Bottleneck Diagnosed -> Next Mutation |
| :--- | :--- | ---: | ---: | ---: | :--- | :--- |
| Gen 2 (first pass) | `kv4_gen2_i3_cuda_gqa_twosum` | `3.08%` roofline | N/A | N/A | CUDA C++ split-KV, pure-FP32 TwoProd/TwoSum | `0.1003x` (`44.86 GB/s`); Gate 5 `ncu` classed it as memory latency and low occupancy (`85.29%` long scoreboard, `8.33%` warps active) |
| Gen 5 (SIMT FP4 HW) | `kv4_gen5_i3_cuda_fp4hw_cpasync2_exp2` | `25.48%` | **`72.05%`** | `42.19%` | CUDA C++ SIMT | `ncu` proved kernel was **SIMT compute-bound** (`72%` SM, `1.83%` long scoreboard) -> pivot to Blackwell Tensor Core MMA |
| Gen 6 (BF16 MMA 4-warp) | `kv4_gen6_i3_cuda_sm120_mma_tc` | `47.46%` | `29.05%` | `23.84%` | `REG:80 STACK:72 SHARED:27904` | Tensor Core cut SM load `72% -> 29%`, exposing `72 B` register spills and a `27.9 KB` SMEM occupancy ceiling |
| Gen 7 (FP16 MMA 1-warp) | `kv4_gen7_i3_cuda_sm120_fp16mma_1warp` | `72.70%` | `38.60%` | `24.07%` | `REG:128 STACK:0 SHARED:7680` | `1`-warp `mma.sync.aligned.m16n8k16.f16` + `__nv_cvt_fp4x2_to_halfraw2` eliminated spills (`STACK:0`), crossing `1.0x` (`1.0389x`, `1,228.73 GB/s`) |
| **Gen 12 (Champion)** | `kv4_gen12_i3_cuda_sm120_1stage_lb16_nospill` | **`79.73%`** | `44.13%` | `31.55%` | **`REG:128 STACK:0 SHARED:4640`** | Half-SMEM (`4.64 KB` -> `16 CTAs/SM` via `__launch_bounds__(32, 16)`), split K/V `cp.async` overlap, `0.0%` barrier stall, `stage1=162.27 us`, `combine=13.63 us` |
| Gen 12 (Pareto sibling) | `kv4_gen12_i3_cuda_sm120_2stage_wide_combine` | `75.43%` | `40.90%` | `25.17%` | `REG:127 STACK:0 SHARED:7712` | Highest dev geomean (`1.0790x` vs `1.0593x`) via `D_CHUNK=16` 128-CTA ultra-wide combine for `bs=1/2`; `1,209.9 GB/s` |

Against `FlashInfer 0.7.7` FP8 E4M3 in Campaign 01, the Gen 12 champion hit **`1.1328x`** held-out geomean (`1.0593x` dev), peaking on hidden `ho_bs16_sl131072` at **`1.6831x`** (`0.6400 ms` vs `1.0772 ms`, **`1,258.29 GB/s` = `86.52%`** of roofline) with `max_abs_err = 5.96e-08` and `min_cos_sim = 0.99999996` vs the FP32 dequantized KV4 oracle.

### Dense Attention Speedup vs `FlashInfer 0.7.6.post1` FP8 E4M3

Step 4 generalized the champion to `D=128` (`H_q=32, H_kv=4`) and Qwen4 native `D=256` (`H_q=16, H_kv=2`) across eager cold-L2, CUDA Graph (pre-recorded launch sequence) cold-L2, and CUDA Graph warm-L2:

<figure data-figure="kv4-speedup-bars"></figure>

Across all 18 shapes, cosine similarity vs FP8 E4M3 stays between **`0.9936` and `0.9945`**. Only `bs=1, 8K` at `D=128` (`0.963x` CG cold) trails parity because two-stage split-KV launch overhead matters at `3.1 MB` total traffic. From `32K` to `131K`, lower GDDR7 traffic wins (`1.27x to 1.78x` at `D=128`; `1.40x to 1.67x` at `D=256`), saving **`7.803 ms/step`** across 10 dense `D=256` layers at `bs=16, 131K` (`12.492 ms` vs `20.295 ms`).

<details>
<summary>Inspect full 18-shape KV4 vs FlashInfer FP8 tables (D=128 and D=256)</summary>

#### Standard Head Dimension `D=128` (`H_q=32, H_kv=4`)

| Shape (`B, L`) | FI FP8 Eager Cold (`us`) | KV4 Eager Cold (`us`) | Eager Cold Speedup | FI FP8 CG Cold (`us`) | KV4 CG Cold (`us`) | CG Cold Speedup | CG Warm Speedup | Cos Sim vs FP8 |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `bs=1, 8K` | `26.62` | `30.69` | `0.868x` | `26.59` | `27.62` | `0.963x` | `1.288x` | `0.9941` |
| `bs=4, 8K` | `53.25` | `52.19` | `1.020x` | `54.24` | `49.54` | `1.095x` | `1.747x` | `0.9938` |
| `bs=16, 8K` | `157.70` | `125.95` | `1.252x` | `159.10` | `121.82` | `1.306x` | `2.516x` | `0.9941` |
| `bs=1, 32K` | `57.34` | `54.24` | `1.057x` | `57.73` | `51.58` | `1.119x` | `1.914x` | `0.9936` |
| `bs=4, 32K` | `153.60` | `130.02` | `1.181x` | `154.62` | `126.34` | `1.224x` | `2.349x` | `0.9938` |
| `bs=16, 32K` | `552.93` | `362.50` | **`1.525x`** | `553.28` | `360.86` | **`1.533x`** | `1.731x` | `0.9938` |
| `bs=1, 131K` | `157.70` | `123.87` | **`1.273x`** | `157.06` | `121.82` | **`1.289x`** | `2.345x` | `0.9945` |
| `bs=4, 131K` | `540.64` | `358.37` | **`1.509x`** | `541.06` | `356.32` | **`1.518x`** | `1.698x` | `0.9941` |
| `bs=16, 131K` | `2,076.64` | `1,181.70` | **`1.757x`** | `2,003.97` | `1,178.62` | **`1.700x`** | **`1.776x`** | `0.9940` |

#### Qwen4 Native Head Dimension `D=256` (`H_q=16, H_kv=2`)

| Shape (`B, L`) | FI FP8 Eager Cold (`us`) | KV4 Eager Cold (`us`) | Eager Cold Speedup | FI FP8 CG Cold (`us`) | KV4 CG Cold (`us`) | CG Cold Speedup | CG Warm Speedup | 10-Layer Saved (`ms/step`) | Cos Sim vs FP8 |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `bs=1, 8K` | `31.74` | `31.71` | `1.001x` | `39.33` | `29.66` | `1.326x` | `1.998x` | `0.097` | `0.9937` |
| `bs=4, 8K` | `57.34` | `54.24` | `1.057x` | `66.94` | `51.17` | `1.308x` | `1.990x` | `0.158` | `0.9941` |
| `bs=16, 8K` | `157.70` | `123.87` | `1.273x` | `160.74` | `121.22` | `1.326x` | `1.982x` | `0.395` | `0.9943` |
| `bs=1, 32K` | `63.49` | `54.27` | `1.170x` | `72.67` | `51.17` | `1.420x` | `2.102x` | `0.215` | `0.9941` |
| `bs=4, 32K` | `161.76` | `125.92` | `1.285x` | `162.78` | `122.85` | `1.325x` | `2.077x` | `0.399` | `0.9942` |
| `bs=16, 32K` | `559.10` | `395.23` | **`1.415x`** | `559.46` | `390.53` | **`1.433x`** | `1.578x` | `1.689` | `0.9941` |
| `bs=1, 131K` | `172.03` | `122.85` | **`1.400x`** | `175.07` | `119.17` | **`1.469x`** | `2.060x` | `0.559` | `0.9942` |
| `bs=4, 131K` | `563.17` | `362.46` | **`1.554x`** | `563.17` | `358.40` | **`1.571x`** | `1.743x` | `2.048` | `0.9938` |
| `bs=16, 131K` | `2,033.63` | `1,249.28` | **`1.628x`** | `2,029.54` | `1,249.25` | **`1.625x`** | **`1.674x`** | **`7.803`** | `0.9941` |

</details>

### Live 96 GB vLLM KV-Cache Capacity

At `gpu_memory_utilization=0.9` on `Qwen/Qwen4-35B-A3B-FP8`, weights and runtime take `36.88 GiB`, leaving **`45.72 GiB`** for the live KV pool:

<figure data-figure="kv-capacity-96gb"></figure>

After `vLLM` block metadata and allocator rounding, live NVFP4 KV4 adds **`+20.87` concurrent 128K sequences** over FP8 (`52.75x` vs `31.88x` FP8 and `16.95x` BF16). Raw 10-layer `bs=16, 131K` KV footprint drops from `40.00 GiB` (BF16) and `20.00 GiB` (FP8) to `15.00 GiB` today (FP32 group-16 scales), with FP16 (`12.50 GiB`, `3.20x` vs BF16) or FP8 E4M3 (`11.25 GiB`, `1.778x` vs FP8) scales offering further headroom.

<details>
<summary>Inspect raw 96 GB vLLM KV-cache block allocation table (BF16, FP8, NVFP4)</summary>

| KV Cache Format | GPU Blocks x Block Size | Live GPU KV Tokens | Max Concurrent 128K Seqs | Max Concurrent 135K Seqs | Multiplier vs BF16 | Multiplier vs FP8 |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| **BF16 KV** | `2,137` x `1,088` | `2,221,953` | `16.95x` | `16.44x` | `1.000x` | `0.532x` |
| **FP8 KV** | `2,133` x `2,112` | `4,178,454` | `31.88x` | `30.91x` | `1.881x` | `1.000x` |
| **NVFP4 KV4** | `3,632` x `2,112` | **`6,914,509`** | **`52.75x`** | **`51.15x`** | **`3.112x`** | **`1.655x`** |

</details>

---

## 5. Live 128K Quality Parity and the Sparse-Attention Caveat

Faster 4-bit storage only matters if coding accuracy holds up and live serving stays fast. We wired our kernels into `vLLM` to grade 128K parity on `QuantCliff-128K` and measured the latency tax when sparse attention reads only a small slice of the cache.

In [Report No. 1](/research/01-qwen4-quantcliff-curve#3-isolated-128k-kv-cache-sweep-8-bit-is-free-4-bit-is-a-trap), naive `Q4_0` KV quantization in `llama.cpp` lost `-6.5 pp` at 128K while decoding `4.3x` slower. To test NVFP4 E2M1 group-16 end to end, we wired our `sm_120a` KV4 extension (**`5,920` pack-scatter calls** into 4-bit E2M1 nibbles + FP32 scales; **`8,560` hardware `fp4x2` + FP16 MMA attend calls**) plus our GDN champion (`930` live calls, Section 6) into live `vLLM` serving `Qwen/Qwen4-35B-A3B-FP8` on a **24-task stratified paired eval** from `QuantCliff-128K` (`temperature=0.0`, deterministic sandbox grading, zero LLM judges).

<figure data-figure="quantcliff-kv4-parity"></figure>

Both stacks pass **`21/24` (`87.5%`)** with **`0` regressions**, **`0` improvements**, and identical pillar splits (`15/16` / `93.75%` on `kv128k_repo`; `6/8` / `75.0%` on `precision_code`). Even at `131,072` tokens, where `2/4` tasks diverge on the first greedy token (`0.932724` mean probability cosine, `0.991571` shared logprob cosine; `0.975062` across all 24), all **`4/4`** converge to passing sandbox code.

<details>
<summary>Inspect complete 24-task QuantCliff-128K paired table (task IDs, depths, cosines)</summary>

| Task ID | Pillar | Lang | Bucket | Prompt Tokens | Depth | Base FP8 | KernelLab KV4 | Top-1 Match | Prob Cos | Logprob Cos |
| :--- | :--- | :--- | ---: | ---: | ---: | :--- | :--- | :--- | ---: | ---: |
| `qc_w1_p2_skel_0269` | `kv128k_repo` | rust | 16K | `16,420` | `0.10` | PASS | PASS | yes | `1.0000` | `0.9977` |
| `qc_w1_p2_skel_0177` | `kv128k_repo` | rust | 16K | `16,403` | `0.35` | PASS | PASS | yes | `1.0000` | `0.9957` |
| `qc_w1_p2_skel_0101` | `kv128k_repo` | rust | 16K | `16,429` | `0.65` | PASS | PASS | yes | `1.0000` | `0.9974` |
| `qc_w1_p2_skel_0121` | `kv128k_repo` | rust | 16K | `16,427` | `0.90` | PASS | PASS | yes | `1.0000` | `0.9980` |
| `qc_w1_p2_skel_0014` | `kv128k_repo` | python | 32K | `32,814` | `0.10` | PASS | PASS | yes | `0.9997` | `0.9967` |
| `qc_w1_p2_skel_0034` | `kv128k_repo` | python | 32K | `32,813` | `0.35` | PASS | PASS | yes | `0.9998` | `0.9948` |
| `qc_w1_p2_skel_0038` | `kv128k_repo` | python | 32K | `32,815` | `0.65` | PASS | PASS | yes | `0.9999` | `0.9954` |
| `qc_w1_p2_skel_0090` | `kv128k_repo` | python | 32K | `32,802` | `0.90` | FAIL | FAIL | yes | `1.0000` | `0.9951` |
| `qc_w1_p2_skel_0095` | `kv128k_repo` | rust | 64K | `65,585` | `0.10` | PASS | PASS | yes | `1.0000` | `0.9926` |
| `qc_w1_p2_skel_0019` | `kv128k_repo` | rust | 64K | `65,580` | `0.35` | PASS | PASS | yes | `0.9985` | `0.9968` |
| `qc_w1_p2_skel_0279` | `kv128k_repo` | rust | 64K | `65,585` | `0.65` | PASS | PASS | yes | `1.0000` | `0.9972` |
| `qc_w1_p2_skel_0011` | `kv128k_repo` | rust | 64K | `65,582` | `0.90` | PASS | PASS | yes | `1.0000` | `0.9985` |
| `qc_w1_p2_skel_0032` | `kv128k_repo` | python | 131K | `131,112` | `0.10` | PASS | PASS | yes | `0.9766` | `0.9903` |
| `qc_w1_p2_skel_0020` | `kv128k_repo` | python | 131K | `131,102` | `0.35` | PASS | PASS | no | `0.8091` | `0.9954` |
| `qc_w1_p2_skel_0136` | `kv128k_repo` | python | 131K | `131,118` | `0.65` | PASS | PASS | yes | `0.9920` | `0.9908` |
| `qc_w1_p2_skel_0204` | `kv128k_repo` | python | 131K | `131,116` | `0.90` | PASS | PASS | no | `0.9532` | `0.9898` |
| `qc_w1_p1_prec_0112` | `precision_code` | python | short | `480` | n/a | PASS | PASS | yes | `0.9996` | `0.9932` |
| `qc_w1_p1_prec_0124` | `precision_code` | python | short | `606` | n/a | PASS | PASS | yes | `0.9894` | `0.9895` |
| `qc_w1_p1_prec_0014` | `precision_code` | sqlite | short | `442` | n/a | PASS | PASS | yes | `0.9993` | `0.9886` |
| `qc_w1_p1_prec_0018` | `precision_code` | sqlite | short | `370` | n/a | PASS | PASS | yes | `0.9968` | `0.9955` |
| `qc_w1_p1_prec_0035` | `precision_code` | c | short | `639` | n/a | FAIL | FAIL | no | `0.6892` | `0.9907` |
| `qc_w1_p1_prec_0103` | `precision_code` | c | short | `619` | n/a | PASS | PASS | yes | `0.9985` | `0.9837` |
| `qc_w1_p1_prec_0137` | `precision_code` | rust | short | `523` | n/a | PASS | PASS | yes | `0.9997` | `0.9954` |
| `qc_w1_p1_prec_0205` | `precision_code` | rust | short | `549` | n/a | FAIL | FAIL | yes | `1.0000` | `0.9946` |

</details>

### Honest Caveat: Why QSA Sparse Attention Needs a Fused Kernel

Here is the unedited inter-token latency (ITL, milliseconds per generated token) of our Python monkeypatch KV4 hook on `Qwen4-35B-A3B-FP8` (`8K / 32K / 128K` triplets):

| Batch | Stock QSA ITL (`ms`) | KV4 Hook ITL (`ms`) | `tok/s` Delta | Root Cause |
| :--- | ---: | ---: | ---: | :--- |
| `bs=1` | 6.22 / 6.18 / 6.34 | 9.99 / 9.87 / 10.06 | -37.78% to -36.93% | Disabling fused `qsa_prepare` + serial sparse gather adds ~3.7 ms/tok across 10 layers |
| `bs=4` | 9.01 / 10.23 / 16.40 | 12.83 / 14.41 / 21.71 | -29.73% to -24.45% | Same eager sparse gather tax while QSA attends to only 2,048 of 131,072 tokens |
| `bs=16` | 16.99 / 29.80 / 50.72 | 23.27 / 32.51 / 66.55 | -27.00% to -8.33% | Needs a fused `qsa_prepare` + indirect KV4 block gather CUDA kernel |

- **VRAM capacity applies to both sparse and dense models:** Qwen4's QSA indexer attends to `2,048` tokens per step (`compress_ratio=4, block_topk=512`, `1.56%` of `128K`), yet **all `131,072` tokens stay resident in VRAM** so future steps can pick any block, giving the full `3.112x` BF16 / `1.655x` FP8 capacity gain today.
- **Latency payoff splits by sparsity:** Dense 128K models (Llama, Qwen3-Dense, Gemma, DeepSeek-style full layers) read all `131,072` tokens contiguously and capture Section 4's full speedup (`-7.803 ms/step` across 10 `D=256` layers). Sparse QSA models pay `~3.5 to 3.7 ms/tok` under an un-fused Python hook over `2,048` tokens and need a fused `qsa_prepare + KV4 indirect gather` CUDA kernel.

---

## 6. Gated DeltaNet Decode and Amdahl's Law: Fast Kernel, Sub-1% E2E Gain

Not every faster kernel moves full-model latency. On Qwen4's 30 linear-attention layers (`gdn_recurrent_sm120`), our champion beat stock `vLLM` by up to `18%` in isolation, yet live throughput moved under `1%` because those layers are a small slice of each step.

The remaining **30 layers** of `Qwen/Qwen4-35B-A3B-FP8` are Gated DeltaNet (GDN) layers (`H_k=16`, `H_v=32`, `K=128`, `V=128`). On every decode step (`T=1`), each layer streams a fixed-size FP32 recurrent state `[B, H_v, K, V]` (`2 MiB` per batch element) from GDDR7, applies the delta rule, and writes it back.

### Algebraic Overlap and Cold-L2 Physics

Across `25` candidates (`22` passing all 5 gates), Gen 2 champion **`gdn_gen2_i2_bv32_alg_stream`** (`island_2_memory_fused`) paired **single-pass algebraic overlap** (`v_pred = S @ k`, `o_base = S @ q`, `qk_dot = q . k` in one pass over each `BLOCK_V=32` tile to form `o = g * o_base + beta * (v - g * v_pred) * qk_dot` without re-reading `S`) with **streaming cache hints** (`evict_first` on large state so 30 layers do not thrash L2; `evict_last` on `q`, `k`, `g`, `beta`).

Against `fla 0.6.1`, hidden held-out geomean rose from `1.0204x` to **`1.0831x`** (`1.0576x` dev), peaking at **`1,310.72 GB/s` (`90.12%`** roofline) on `ho_bs64_t1` and `1.1469x` on `ho_bs4_t1_varlen` (`max_abs_err = 9.54e-07`, `min_cos_sim = 0.99999986`). On `ncu`, active warps rose `36.11% -> 53.27%` as `stall_long_scoreboard` dropped `67.72% -> 55.15%`.

Step 4 (`BLOCK_V=4, num_warps=2` for `B*HV <= 512`; `BLOCK_V=16, num_warps=4` above; plus `tl.rsqrt`) exposes a sharp warm- vs cold-L2 inversion: looping one layer in warm L2 makes `evict_first` look `2x` slower (`0.554x` vs FLA at `bs=16`; `0.489x` vs stock vLLM at `bs=32`), because it bypasses L2. Under realistic cold-L2 CUDA Graphs (`256 MiB` flush matching a 40-layer pass), the champion wins every batch size (`1.000x to 1.219x` vs `fla 0.6.1`; `1.008x to 1.182x` vs stock `vLLM`), with **`0.0` max state error** (`1.5e-5` to `6.1e-5` BF16 output error) and **`1.000000`** step-0 greedy parity across `930` live calls (`max_shared_logprob_diff = 0.0`).

<details>
<summary>Inspect full 10-shape single-layer GDN microbenchmarks (fla 0.6.1 and stock vLLM)</summary>

#### Against `fla 0.6.1` (`fused_recurrent_gated_delta_rule`)

| Shape (`B, H, D`) | FLA Eager Cold (`us`) | Champ Eager Cold (`us`) | Eager Cold Speedup | FLA CG Cold (`us`) | Champ CG Cold (`us`) | CG Cold Speedup | CG Warm Speedup | Max State Err |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `bs=1, H=16, D=128` | `12.26` | `10.21` | **`1.201x`** | `10.21` | `9.18` | **`1.111x`** | `0.995x` | `0.0` |
| `bs=4, H=16, D=128` | `18.40` | `15.36` | **`1.198x`** | `15.33` | `13.31` | **`1.151x`** | `0.988x` | `0.0` |
| `bs=16, H=16, D=128` | `34.78` | `31.74` | **`1.096x`** | `33.76` | `33.76` | `1.000x` | `0.789x` | `0.0` |
| `bs=1, H=32, D=128` | `14.30` | `12.26` | **`1.167x`** | `13.28` | `11.23` | **`1.182x`** | `0.996x` | `0.0` |
| `bs=4, H=32, D=128` | `21.47` | `18.43` | **`1.165x`** | `20.45` | `16.77` | **`1.219x`** | `1.047x` | `0.0` |
| `bs=16, H=32, D=128` | `59.39` | `54.27` | **`1.094x`** | `58.34` | `54.24` | **`1.076x`** | `0.554x` | `0.0` |

#### Against Stock `vLLM 0.35.0rc1` Packed GDN Decode (`H_k=16, H_v=32, K=V=128`)

| Shape | Stock vLLM Eager Cold (`us`) | Champ Eager Cold (`us`) | Eager Cold Speedup | Stock vLLM CG Cold (`us`) | Champ CG Cold (`us`) | CG Cold Speedup | CG Warm Speedup | Max Out Err / State Err |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `bs=1` (`BV=4, w=2`) | `14.30` | `12.26` | **`1.167x`** | `13.28` | `11.23` | **`1.182x`** | `1.006x` | `1.5e-5` / `0.0` |
| `bs=4` (`BV=4, w=2`) | `21.47` | `18.43` | **`1.165x`** | `19.42` | `17.38` | **`1.118x`** | `1.007x` | `0.0` / `0.0` |
| `bs=16` (`BV=4, w=2`) | `53.22` | `51.20` | **`1.039x`** | `51.58` | `51.20` | **`1.008x`** | `1.056x` | `6.1e-5` / `0.0` |
| `bs=32` (`BV=16, w=4`) | `100.35` | `95.23` | **`1.054x`** | `100.32` | `94.59` | **`1.061x`** | `0.489x` | `6.1e-5` / `0.0` |

</details>

### Live 40-Layer E2E Audit and Amdahl's Law

Stock `vLLM 0.35.0rc1.dev785` (`fused_recurrent_gated_delta_rule_packed_decode`) branches on `sm_100` and `sm_90` and falls through on `sm_120` to `BV=32, num_warps=1, num_stages=3`. Even so, Amdahl's Law caps the total 30-layer saving at **`0.061 ms/step`** for `bs=1` (`+0.96% to +0.99%` ceiling) and `bs=4` (`+0.37% to +0.68%` ceiling), and **`0.011 ms/step`** at `bs=16` (`+0.02% to +0.07%` ceiling):

<figure data-figure="gdn-cold-l2-e2e"></figure>

<details>
<summary>Inspect full 9-row live 40-layer E2E table (ITL, tok/s, audit flags)</summary>

| Batch / Context | Stock vLLM ITL (`ms`) | GDN Champ ITL (`ms`) | Measured Delta (`ms`) | Predicted 30L Saving (`ms`) | Agg `tok/s` (Base -> Champ) | Raw `tok/s` Delta | Audit Classification |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| `bs=1, 8K` | `6.216` | `6.087` | `-0.129` | `-0.061` | `160.87 -> 164.27` | `+2.11%` | Real gain + run jitter (`2.1x` predicted) |
| `bs=1, 32K` | `6.178` | `6.131` | **`-0.047`** | `-0.061` | `161.87 -> 163.11` | **`+0.77%`** | **Clean Amdahl match** |
| `bs=1, 128K` | `6.344` | `6.301` | **`-0.043`** | `-0.061` | `157.64 -> 158.72` | **`+0.69%`** | **Clean Amdahl match** |
| `bs=4, 8K` | `9.014` | `8.959` | **`-0.055`** | `-0.061` | `443.73 -> 446.46` | **`+0.62%`** | **Clean Amdahl match** |
| `bs=4, 32K` | `10.232` | `10.184` | **`-0.048`** | `-0.061` | `390.93 -> 392.75` | **`+0.47%`** | **Clean Amdahl match** |
| `bs=4, 128K` | `16.400` | `16.434` | `+0.034` | `-0.061` | `243.91 -> 243.40` | `-0.21%` | Within noise |
| `bs=16, 8K` | `16.985` | `15.977` | `-1.008` | `-0.011` | `942.00 -> 1001.41` | `+6.31%` | **Flagged outlier** (`~92x` predicted; single-run variance) |
| `bs=16, 32K` | `29.803` | `23.580` | `-6.223` | `-0.011` | `536.85 -> 678.53` | `+26.39%` | **Flagged outlier** (`_qsa_prepare_kernel` Triton JIT spike) |
| `bs=16, 128K` | `50.723` | `50.659` | **`-0.064`** | `-0.011` | `315.44 -> 315.84` | **`+0.13%`** | **Clean Amdahl match** |

</details>

This independently confirms why upstream `vllm#54181` (closed in October 2026 after maintainer `@gau-nernst` noted small GDN-only kernel wins barely move end-to-end latency on MoE-dominated models) did not land as a standalone PR. On `Qwen4-35B-A3B-FP8`, 30 GDN layers account for `~5% to 6%` of step time (`0.337 to 0.521 ms` out of `6.2 to 10.2 ms`), so an `11% to 18%` micro-kernel win yields **`+0.5% to +0.8%`** end-to-end (`+0.13% to +0.77%` on clean rows). Two faster-looking rows (`+6.31%` at `bs=16, 8K` single-run variance and `+26.39%` at `bs=16, 32K` from a one-time `_qsa_prepare_kernel` Triton JIT spike) are flagged explicitly rather than headlined.

---

## 7. Reproducibility, Compute Budget, and Open Artifacts

Every kernel, archive trace, `compute-sanitizer` log, `ncu` summary, and `QuantCliff-128K` paired result is published openly in [`github.com/nodelike/anumana`](https://github.com/nodelike/anumana):

- **Verifier and search harness:** `bench/kernellab/` (`gates.py`, `tasks.py`, `heldout_shapes.py`, `archive.py`, `e2e_verify.py`).
- **Campaign 01 archive and champions:** `results/kernellab/campaign_01_summary.json`, `results/kernellab/kv4_paged_decode_sm120/` (`archive.jsonl`, `best_kernel.py`), and `results/kernellab/gdn_recurrent_sm120/` (`archive.jsonl`, `best_kernel.py`).
- **Step 4 E2E and QuantCliff-128K verification:** `results/kernellab/step4_e2e_qwen4_sm120.json`.

### Exact Compute Accounting

| Phase | GCP Instance (`asia-southeast1-a`) | Window (UTC, `2026-12-10`) | Runtime | Estimated Spot Spend | Post-Teardown State |
| :--- | :--- | :--- | ---: | ---: | :--- |
| Campaign 01 (`55` candidates, 5-gate) | `klab-run1` (`g4-standard-48` SPOT) | `19:59:40Z` to `21:41:44Z` | `102.07 min` (`1.701 h`) | `$3.74 to $4.76` | `0` instances, `0` disks |
| Step 4 E2E + `QuantCliff-128K` | `klab-step4` (`g4-standard-48` SPOT) | `22:11:00Z` to `23:09:31Z` | `58.50 min` (`0.975 h`) | `~$2.15 to $2.73` | `0` instances, `0` disks |
| **Combined Campaign 01 + Step 4** | NVIDIA RTX PRO 6000 Blackwell 96 GB | `ubuntu-accelerator-2404` (`nvidia-580`) | **`160.57 min` (`2.68 h`)** | **`~$6 to $7` total Spot** | Verified clean |

### What Comes Next

1. **Fused `qsa_prepare + KV4 indirect gather` CUDA kernel for `sm_120a`:** Eliminate the `~3.5 ms/tok` un-fused sparse gather penalty so sparse-attention models like Qwen4 get both `3.11x` KV capacity and net latency wins.
2. **FP16/FP8 scale packing in the KV4 cache layout:** Moving from FP32 group-16 scales (`0.75x` FP8 footprint) to FP16 (`0.625x`, `3.20x` vs BF16) or FP8 E4M3 (`0.5625x`, `1.778x` vs FP8) adds another `17% to 25%` KV capacity and cuts DRAM traffic further.
3. **Dense 128K full-attention E2E verification:** Wire `kv4_gen12_i3_cuda_sm120_1stage_lb16_nospill` into a dense 128K model on `vLLM` (no QSA sparse indexer) to confirm the full `7.80 ms/step`-class end-to-end speedup alongside `QuantCliff-128K` parity.
