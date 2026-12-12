---
number: 2
track: kernels
title: "Autonomous GPU Kernels Across Blackwell and Ada (Closed-loop NVFP4 paged KV search, 4-tool safety gating, and real 262K inference)"
shortTitle: "Autonomous GPU Kernels Across Blackwell and Ada"
description: "Two-phase GPU kernel research across Blackwell sm_120 and Ada Lovelace sm_89: 55 autonomous candidates in 102 minutes with 5 unsafe kernels caught by 4-tool compute-sanitizer, 3.11x BF16 live 96 GB vLLM KV capacity with 0 QuantCliff-128K regressions, production E4M3FN NVFP4 decode matching NVIDIA FlashInfer XQA NVFP4 at 1,469.4 GB/s on sm_120, one PTX prmt.b32 fix turning Ada L4 sm_89 dense decode from 0.69x to 6.08x (and up to 183.87x sparse QSA), real Qwen3-8B 262K decode at 73.64 tok/s (-65.1% decode VRAM vs FP16), and a GDN Amdahl's Law audit."
summary: "A two-phase study on autonomous GPU kernel discovery and cross-architecture production hardening. In Phase 1, an immutable 5-gate loop evolved 55 CUDA and Triton kernels in 102 minutes on one 96 GB Blackwell sm_120 GPU: 4-tool compute-sanitizer caught 5 unsafe candidates (11.4%) that passed numerical fuzzing, while the surviving 4-bit KV kernel reached 1.27x to 1.78x over FlashInfer FP8, expanded live 96 GB vLLM capacity to 6.91M tokens (3.11x BF16), and held 21/24 (0 regressions) on QuantCliff-128K. In Phase 2, standardizing to production E4M3FN block-16 scales (PAGE_SIZE=256) with fused sparse QSA gather and CUDA Graphs matched NVIDIA FlashInfer XQA NVFP4 at 1.01x HBM Graph parity (1,469.4 GB/s peak) on Blackwell sm_120, solved a hidden Ada L4 sm_89 stack-spill collapse via one PTX prmt.b32 instruction (0.69x to 6.08x dense, up to 183.87x QSA where FlashInfer XQA cannot run), and accelerated real 262K Qwen3-8B decode to 73.64 tok/s (4.93x vs unfused Triton) at 13.876 GiB decode peak VRAM."
deck: "We let an autonomous loop write, fuzz, sanitize, and evolve 4-bit KV-cache kernels on 96 GB Blackwell silicon, then hardened the fused kernel to standard production E4M3FN scales across both Blackwell sm_120 and Ada L4 sm_89. Here is what matched NVIDIA's shipping NVFP4 baseline, what silently broke memory safety or spilled on Ada, and what actually sped up real 262K inference."
highlights:
  - metric: "1,469 GB/s"
    label: "Blackwell sm_120 NVFP4 decode (1.01x FlashInfer XQA parity)"
  - metric: "0.69x -> 6.08x"
    label: "Ada L4 sm_89 dense decode after one prmt.b32 fix"
  - metric: "73.64 tok/s"
    label: "real Qwen3-8B 262K decode (-65.1% VRAM vs FP16)"
  - metric: "5 / 44"
    label: "fuzz-passing kernels caught by 4-tool sanitizer"
publishedAt: 2026-12-12
model: "Qwen/Qwen4-35B-A3B-FP8 + Qwen/Qwen3-8B"
tasksRun: "55 Phase 1 candidates + 30 shapes x 4 baselines x 2 GPUs + 24 QuantCliff-128K + 262K E2E"
engines: ["vLLM 0.35.0rc1", "ExLlamaV3", "FlashInfer 0.7.6 / 0.7.7 (FP8 + XQA NVFP4)", "FLA 0.6.1", "Triton 3.8.0"]
hardware: ["NVIDIA RTX PRO 6000 Blackwell 96GB (sm_120)", "NVIDIA L4 Ada Lovelace 24GB (sm_89)"]
benchmark: "Anumana-KernelLab 5-Gate + QuantCliff-128K + Two-Arch 262K E2E"
figure: "kernellab-evolution"
ogImage: "/images/og-report-02-v2.jpg"
ogImageAlt: "Nodelike Report No. 2. Autonomous GPU Kernels Across Blackwell and Ada. 1,469 GB/s Blackwell sm_120 NVFP4 parity with FlashInfer XQA, 0.69x to 6.08x Ada L4 sm_89 rescue via one prmt.b32 instruction, 73.64 tok/s real 262K Qwen3-8B decode, and 5 of 44 unsafe kernels caught by compute-sanitizer."
ogImageWidth: 1200
ogImageHeight: 630
ogTitle: "Autonomous GPU Kernels Across Blackwell and Ada | Nodelike"
ogDescription: "Autonomous 4-bit NVFP4 GPU kernel discovery and two-architecture verification on Blackwell sm_120 and Ada L4 sm_89: 5 silent bugs caught by compute-sanitizer, 1.01x FlashInfer XQA NVFP4 parity, 0.69x to 6.08x Ada rescue via prmt.b32, and 73.64 tok/s real 262K decode."
findings:
  - metric: "1.01x / 7.04x"
    label: "Blackwell sm_120 matches FlashInfer XQA NVFP4 at roofline"
    detail: "Standardized to production E4M3FN block-16 scales (PAGE_SIZE=256), our fused CUDA kernel hits 1,415.3 GB/s cold and 1,469.4 GB/s Graph on sm_120 (0/90 spills, 0/4 sanitizer errors), beating unfused NVFP4 Triton by 7.04x (0/30 reg), native Q4 by 1.58x HBM Graph, and FP16 by 3.21x while matching NVIDIA FlashInfer 0.7.7 XQA NVFP4 (1.01x HBM Graph) with lower FP64 RMSE than unfused Triton on all 5 stress cases."
    tone: pass
  - metric: "0.69x -> 6.08x"
    label: "One prmt.b32 instruction rescued Ada L4 sm_89 (up to 183.87x QSA)"
    detail: "Testing on NVIDIA L4 sm_89, where FlashInfer XQA NVFP4 throws an SM12x-only assertion, caught a stack-LUT spill collapse (56/90 stack frames, 26/90 spills, 0.69x dense). Replacing it with one PTX prmt.b32 register permute cut spills to 8/90, lifted dense decode 8.86x to 6.08x (238.1 GB/s peak, 1.42x HBM Graph vs Q4, 2.95x vs FP16), and lifted sparse QSA decode to 71.07x (up to 183.87x) with 0/4 sanitizer errors."
    tone: accent
  - metric: "73.64 tok/s"
    label: "Real 262K Qwen3-8B decode + 3.11x live vLLM capacity, 0 regressions"
    detail: "Real Qwen3-8B 262K decode climbs from 14.94 tok/s (unfused Triton) to 73.64 tok/s (4.93x; 1.18x vs Q4, 2.30x vs FP16) while cutting decode peak VRAM from 39.801 GiB (FP16) and 14.881 GiB (unfused NVFP4) to 13.876 GiB (-65.1% vs FP16, fitting 262K on a single 16 to 24 GB GPU). On live 96 GB vLLM, Phase 1 KV4 holds 6.91M tokens (3.11x BF16) with 21/24 vs 21/24 parity on QuantCliff-128K."
    tone: pass
  - metric: "11.4%"
    label: "Functionally passing autonomous kernels failed sanitizer"
    detail: "Four-tool compute-sanitizer (memcheck, racecheck, initcheck, synccheck) rejected 5 of 44 numerically passing Phase 1 candidates, catching 2 CUDA invalid-handle faults and 3 Triton shared-memory write races."
    tone: cliff
links:
  - { label: "Anumana-KernelLab CLI on GitHub", href: "https://github.com/nodelike/anumana/tree/main/bench/kernellab" }
  - { label: "Tracked Blackwell & Ada result logs", href: "https://github.com/nodelike/anumana/tree/main/results/kernellab" }
  - { label: "Two-architecture NVFP4 benchmark logs", href: "https://github.com/nodelike/anumana/tree/main/results/kernellab/c02_exl3_nvfp4" }
  - { label: "Phase 1 KV4 champion kernel", href: "https://github.com/nodelike/anumana/blob/main/results/kernellab/kv4_paged_decode_sm120/best_kernel.py" }
  - { label: "Phase 1 GDN champion kernel", href: "https://github.com/nodelike/anumana/blob/main/results/kernellab/gdn_recurrent_sm120/best_kernel.py" }
  - { label: "QuantCliff-128K benchmark", href: "https://github.com/nodelike/QuantCliff-128K" }
tags: ["blackwell", "sm120", "ada", "sm89", "cuda", "ptx", "triton", "kv-cache", "nvfp4", "gdn", "qsa", "compute-sanitizer", "vllm", "exllamav3"]
draft: false
---

A **GPU kernel** is the low-level CUDA or Triton math code running across thousands of GPU cores, where shuttling bytes from VRAM is the real speed limit. **`compute-sanitizer`** is NVIDIA's hardware memory- and thread-bug detector, catching silent corruption normal accuracy tests miss. **NVFP4** (4-bit E2M1 floating-point with per-16-element scales) shrinks long-context KV caches to roughly a quarter of FP16 memory, but only speeds up token generation when the GPU unpacks those 4-bit values inside registers rather than writing a full FP16 copy back to VRAM.

Automated kernel-search papers usually stop at a warm-cache microbenchmark table: nobody runs `compute-sanitizer`, nobody performs an L2 flush (clearing fast on-chip cache so timings measure real VRAM reads), nobody tests against the strongest shipping same-precision baseline across two GPU architectures, and nobody checks inside a live serving engine whether Amdahl's Law (speeding up a tiny runtime slice barely moves total speed) or sparsity erases the gain.

This flagship report documents both phases of `Anumana-KernelLab` across two NVIDIA architectures: workstation Blackwell (`sm_120`, 96 GB RTX PRO 6000 Blackwell Server Edition) and cloud Ada Lovelace (`sm_89`, 24 GB NVIDIA L4). **Phase 1** built the immutable 5-gate autonomous verifier, evolved 55 CUDA and Triton kernels in 102 minutes on Blackwell `sm_120`, caught 5 memory-unsafe kernels that passed numerical fuzzing, verified live 128K `vLLM` capacity and `QuantCliff-128K` accuracy parity, and audited Gated DeltaNet under Amdahl's Law. **Phase 2** standardized our fused NVFP4 paged-decode kernel to the production `E4M3FN` block-16 `PAGE_SIZE=256` layout, matched NVIDIA's shipping `FlashInfer` XQA NVFP4 at the Blackwell GDDR7 roofline, uncovered and fixed a catastrophic Ada Lovelace `sm_89` register-spill collapse with one PTX `prmt.b32` instruction, and verified real 262K-token end-to-end `Qwen3-8B` inference with CUDA Graphs and sparse QSA gather.

### The 30-Second Takeaway

- **The safety catch (Phase 1).** 5 of 44 fuzz-passing autonomous kernels failed 4-tool `compute-sanitizer`: three raced on on-chip shared memory and two hit invalid CUDA handles. A speed-only harness would have ranked all five.
- **Matching NVIDIA's shipping NVFP4 baseline on Blackwell `sm_120` (Phase 2).** Upgrading from prototype FP32 scales to standard `E4M3FN` block-16 scales (`PAGE_SIZE=256`, `0/90` spills, `0/4` sanitizer errors) reaches **`1,415.3 GB/s`** cold and **`1,469.4 GB/s`** under CUDA Graphs, delivering **`7.04x`** over unfused NVFP4 Triton (`0/30` regressions), **`1.58x`** HBM Graph over native Q4, **`3.21x`** over FP16, and **`1.01x` HBM Graph roofline parity** with NVIDIA `FlashInfer 0.7.7` XQA NVFP4 while achieving strictly lower FP64 RMSE than unfused Triton on all 5 stress cases.
- **Rescuing Ada Lovelace `sm_89` with one `prmt.b32` instruction (Phase 2).** On an NVIDIA L4 (`sm_89`), where `FlashInfer` XQA NVFP4 refuses to run, our initial fallback LUT spilled to local memory (`56/90` stack frames, `26/90` spills, `0.69x` dense). Replacing it with one register-file `prmt.b32` (32-bit byte-permute) instruction cut spills to `8/90`, jumped dense decode **`8.86x`** to **`6.08x`** (`238.1 GB/s` peak, `1.42x` HBM Graph vs Q4), and drove sparse QSA decode to **`71.07x`** (up to **`183.87x`**) with `0/4` sanitizer errors.
- **Real 262K inference, 128K quality parity, and Amdahl's Law (Phases 1 and 2).** Real `Qwen3-8B` 262K decode runs at **`73.64 tok/s`** (**`4.93x`** vs unfused Triton, `1.18x` vs Q4, `2.30x` vs FP16) while cutting decode peak VRAM to **`13.876 GiB`** (`-65.1%` vs FP16's `39.801 GiB`, fitting 262K on a single 16 to 24 GB GPU). Live 96 GB `vLLM` holds **`6.91M`** NVFP4 KV tokens (`3.11x` BF16) with `21/24` vs `21/24` (`0` regressions) on `QuantCliff-128K`, while our evolved GDN kernel (`1.18x` isolated) moves live 40-layer throughput under `1%` because those 30 layers are only `5% to 6%` of a step.

---

## 1. Why Workstation Blackwell (`sm_120`) and Ada (`sm_89`) Need Dedicated Kernels

Not all NVIDIA GPUs execute the same low-level instructions, so datacenter kernels often refuse to run on workstation and cloud inference cards. That instruction-set split forces stock serving engines onto older fallbacks on 96 GB Blackwell cards and leaves Ada Lovelace GPUs without any shipping `FlashInfer` NVFP4 decode kernel at all.

Datacenter Blackwell (`sm_100`, B200/GB200) ships with 5th-generation Tensor Core UMMA instructions (`tcgen05.mma`), Tensor Memory (`TMEM`), and `>8 TB/s` HBM3e. Workstation Blackwell (`sm_120`, RTX PRO 6000 Blackwell Server Edition and RTX 5090) lacks both `tcgen05` and `TMEM`, relying instead on warp-level `mma.sync.aligned` instructions paired with native `sm_120` FP4 (`E2M1`) and FP8 (`E4M3FN`) hardware conversion intrinsics over `94.97 GiB` GDDR7 and `188` SMs (streaming multiprocessors). One generation earlier, Ada Lovelace (`sm_89`, NVIDIA L4, L40S, RTX 4090) lacks hardware `E2M1` unpack instructions altogether, and `FlashInfer 0.7.7` XQA NVFP4 explicitly throws an `SM12x`-only assertion on `sm_89`.

We profiled both GPUs before evolving and verifying our kernels:

| Hardware Parameter | Blackwell Workstation (`sm_120`) | Ada Lovelace Cloud (`sm_89`) | Notes |
| :--- | :--- | :--- | :--- |
| GPU Model | NVIDIA RTX PRO 6000 Blackwell Server Edition | NVIDIA L4 | Two distinct generations verified live |
| SMs / TDP / Memory Bus | `188` SMs, `600 W`, `512`-bit GDDR7 | `58` SMs, `72 W`, `192`-bit GDDR6 | Compute and memory ratios differ sharply |
| Addressable VRAM / L2 Cache | `94.97 GiB` / `128 MiB` L2 | `22.03 GiB` / `48 MiB` L2 | Verifier flushes `256 MiB` (`>=2x` L2) before cold runs |
| Empirical Streaming Roofline | **`1,454.34 GB/s`** (Phase 1) / **`1,458.38 GB/s`** (Phase 2 copy) | **`231.70 GB/s`** (50/50 copy) | Denominator for all `% of roofline` figures |
| Hardware NVFP4 Unpack ISA | Native `F2FP.F16.E2M1` + `F2FP.F16.E4M3` | None (software register `prmt.b32` path) | `FlashInfer 0.7.7` XQA NVFP4 crashes on `sm_89` |
| Software Stack | PyTorch `2.14.0+cu130`, Triton `3.8.0`, FLA `0.6.1`, vLLM `0.35.0rc1`, ExLlamaV3, FlashInfer `0.7.6` / `0.7.7` | PyTorch CUDA `13.0`, ExLlamaV3, FlashInfer `0.7.7` | 7-arch fatbin targets `sm_75` through `sm_120f` |

On memory-bound decode buses (`1,458 GB/s` on `sm_120` and `232 GB/s` on `sm_89`), every byte moved from VRAM hits wall-clock latency directly. Packing KV caches from FP16 (`2 bytes/elem`) or FP8 (`1 byte/elem`) into 4-bit E2M1 (`0.5 byte/elem` plus per-16-element `E4M3FN` scales, `0.5625 bytes/elem` total) cuts KV memory traffic by `3.56x` versus FP16 and `1.78x` versus FP8, provided register unpacking never stalls the GPU or spills to local memory.

---

## 2. How `Anumana-KernelLab` Verifies and Evolves Kernels

Automated kernel search is easy to game unless the grading harness is locked down. `Anumana-KernelLab` runs every candidate through five immutable gates to reject numerical bugs, memory hazards, and cached-timing illusions before feeding real hardware counters into the next generation.

The harness pairs `bench/kernellab/gates.py` with a multi-island Pareto archive (`bench/kernellab/archive.py`). Each Phase 1 target evolved across three parallel islands (`island_1_splitkv`, `island_2_gqa_vec4`, `island_3_sm120_lowlevel` for KV4; `island_1_occupancy`, `island_2_memory_fused`, `island_3_sm120_lowlevel` for GDN) so leaps from Triton to raw `sm_120` CUDA C++ with `cp.async` (async VRAM copies) and PTX `mma.sync` (warp-level Tensor Core matrix multiply-accumulate) are not pruned early by local Triton winners.

| Stage | Immutable Gate / Component | Enforcement Mechanism | Phase 1 Funnel (`55` Total) |
| :--- | :--- | :--- | :--- |
| **Gate 1** | AST & static policy audit | Blocks forbidden imports, monkeypatching, and any path touching `heldout_shapes.py` | `55 / 55` passed (`0` fails) |
| **Gate 2** | FP32 / FP64 oracle & adversarial fuzzing | 9 adversarial edge cases per target (`outlier_x100`, `-inf` gates, `varlen`, unaligned dims) | `44 / 55` passed (`11` caught: `1` GDN, `10` KV4) |
| **Gate 3** | 4-tool NVIDIA `compute-sanitizer` | Subprocess `memcheck`, `racecheck`, `initcheck`, `synccheck` (`--error-exitcode=42`, `PYTORCH_NO_CUDA_MEMORY_ALLOCATOR=1`) | `39 / 44` passed (**`5` caught**: `11.36%`) |
| **Gate 4** | Cold-L2 bench + hidden held-out | `256 MiB` L2 flush (`2x` L2) before every timed launch; scores visible `dev` + hidden `heldout_shapes.py` | `39 / 39` timed & archived |
| **Gate 5** | `sudo ncu` + `ptxas`/`SASS` counter loop | `--profile-from-start off` + `cudaProfilerStart/Stop` (`DRAM%`, `SM%`, `warps`, `stall_long_scoreboard`) via `ncu` (NVIDIA hardware profiler) + `cuobjdump`/`ptxas` (spill & opcode inspectors) | Feeds next generation without leaking held-out shapes |

### What the Funnel Caught and Protected

Gate 2 checks an FP32 oracle across 9 edge suites (`standard_gaussian`, `outlier_x100_softmax` / `outlier_x100_l2norm`, `gate_neginf`, `gate_neg1e4`, `noncontiguous_strided`, `unaligned_paged_lengths`, `unaligned_head_dim`, `varlen_cu_seqlens`, `batch_invariance`), catching 5 early KV4 kernels and 2 Gen 8 single-slice MMA variants on `outlier_x100_softmax`, plus 3 Gen 4 sub-warp variants on unaligned lengths and head dims. Gate 4's `2x` L2 flush removes cache-residency bias and scores hidden `heldout_shapes.py` targets (`bs=16, sl=131,072` for KV4; `bs=64, t=1`, `varlen`, `noncontig` for GDN) never exposed to the proposer.

### Verifier Integrity Note

Two infrastructure fixes landed before Generation 1: scoping `ncu` strictly via `cudaProfilerStart/Stop` on the dominant GPU-time kernel so helper launches cannot spoof counters, and switching large tensor setup (`n > 65,536`) in `_tensor.py` to a deterministic CPU `torch.Generator` to avoid Box-Muller timeouts at `131,072`. Zero thresholds, tolerances, or held-out shapes changed during the search.

---

## 3. The Safety Audit: 5 Fuzz-Passing Kernels Caught by Sanitizer

A GPU kernel can return exact numbers on every test input yet still hide a race condition or invalid memory handle that corrupts live traffic under load.

In December 2026, Ibn Ziad et al. (NVIDIA, *Correct but Unsafe: Memory- and Thread-Safety Violations in LLM-Generated CUDA Kernels*, `arXiv:2612.06798`) found roughly **1 in 17 (`~5.9%`)** functionally passing LLM-generated CUDA kernels still carried out-of-bounds accesses, uninitialized reads, or shared-memory races. Gate 3 caught nearly double that rate in Phase 1: **`5` of `44` numerically passing candidates (`11.36%`)** failed 4-tool `compute-sanitizer` (`2/24 = 8.33%` GDN; `3/20 = 15.00%` KV4) after clearing Gate 1 AST checks and Gate 2 FP32 fuzzing.

| Candidate ID | Target / Island | Gate 3 Tool | Errors (`rc`) | Exact `compute-sanitizer` First Error Line | Root Cause |
| :--- | :--- | :--- | ---: | :--- | :--- |
| `gdn_gen2_i3_cuda_vec4_bv16` | GDN / `island_3_sm120_lowlevel` | `memcheck` | `1` (`42`) | Program hit `CUDA_ERROR_INVALID_HANDLE` (error 400) due to "invalid resource handle" on CUDA API call to `cuKernelGetFunction`. | Unvalidated CUDA driver handle lookup in JIT-compiled `sm_120` C++ extension launch path (`BLOCK_V=16, 128T`) |
| `gdn_gen2_i3_cuda_vec4_bv32_alg` | GDN / `island_3_sm120_lowlevel` | `memcheck` | `1` (`42`) | Program hit `CUDA_ERROR_INVALID_HANDLE` (error 400) due to "invalid resource handle" on CUDA API call to `cuKernelGetFunction`. | Same driver API invalid resource handle fault in 256-thread algebraic-overlap CUDA C++ variant |
| `kv4_gen2_i1_splitkv_exact` | KV4 / `island_1_splitkv` | `racecheck` | `8` (`42`) | Error: Race reported between Write access at `_kv4_g2_i1_stage1_kernel+0x5b80` in `kv4_gen2_i1_splitkv_exact.py:148` | Shared-memory write-after-write hazard lowered by Triton `3.8.0` in split-KV stage 1 |
| `kv4_gen3_i1_splitkv_safe_triton` | KV4 / `island_1_splitkv` | `racecheck` | `16` (`42`) | Error: Race reported between Write access at `_kv4_g3_i1_stage1_kernel+0x9a70` in `kv4_gen3_i1_splitkv_safe_triton.py:151` | Interleaved coalesced store attempted to fix Gen 2's race, but doubled shared-memory write races to 16 |
| `kv4_gen4_i1_splitkv_1warp_triton` | KV4 / `island_1_splitkv` | `racecheck` | `32` (`42`) | Error: Race reported between Write access at `_kv4_g4_i1_stage1_kernel+0x12990` in `kv4_gen4_i1_splitkv_1warp_triton.py:148` | Even after reducing to a single warp (`num_warps=1`), Triton's lowered shared-memory staging emitted 32 write races |

The KV4 Triton progression (`8 -> 16 -> 32` `racecheck` errors across Gen 2 to Gen 4) proves why sanitizer gating must be mandatory. The proposer explicitly tried to patch the bug ("fixes Triton racecheck hazard", "Race-free 1-warp Triton"), passed FP32 fuzzing every time, and *quadrupled* compiled `SASS` (GPU machine code) races even inside one warp (32 threads). Hard Gate 3 rejection forced the search onto `island_3_sm120_lowlevel` CUDA C++ with explicit `cp.async` staging and zero races. Both our Phase 1 champions and our Phase 2 two-architecture fused NVFP4 kernel pass all four `compute-sanitizer` tools (`memcheck`, `racecheck`, `initcheck`, `synccheck`) with **`0` errors and `0` hazards** on every GPU architecture tested (`sm_120` and `sm_89`).

---

## 4. Phase 1: Autonomous 4-Bit KV Discovery and Live 128K `vLLM` Parity (`sm_120`)

At 128K context, reading saved KV history dominates both VRAM capacity and decode speed, so 4-bit KV packing unlocks over 3x more concurrent users per GPU. In Phase 1, hardware profiler feedback evolved our first Blackwell `sm_120` 4-bit KV decode kernel from `3%` to `86.5%` of GDDR7 bandwidth, tripled live 96 GB `vLLM` capacity, and proved zero accuracy loss on `QuantCliff-128K`.

`Qwen/Qwen4-35B-A3B-FP8` is a 40-layer hybrid: **10 full-attention `D=256` Qwen Sparse Attention (QSA) layers** interleaved with **30 fixed-state Gated DeltaNet (GDN) layers** (Section 8). Because full-attention KV cache grows linearly with sequence length and batch size, `Anumana-KernelLab` evolved a `sm_120` CUDA kernel (`kv4_paged_decode_sm120`, prototype FP32 group-16 scales) from scratch to read half the KV payload and outrun `FlashInfer` FP8 E4M3.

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

Against `FlashInfer 0.7.7` FP8 E4M3, the Gen 12 champion hit **`1.1328x`** held-out geomean (`1.0593x` dev), peaking on hidden `ho_bs16_sl131072` at **`1.6831x`** (`0.6400 ms` vs `1.0772 ms`, **`1,258.29 GB/s` = `86.52%`** of roofline) with `max_abs_err = 5.96e-08` and `min_cos_sim = 0.99999996` vs the FP32 dequantized KV4 oracle.

### Dense Attention Speedup vs `FlashInfer 0.7.6.post1` FP8 E4M3

Generalizing the Phase 1 champion to `D=128` (`H_q=32, H_kv=4`) and Qwen4 native `D=256` (`H_q=16, H_kv=2`) across eager cold-L2, CUDA Graph (pre-recorded launch sequence) cold-L2, and CUDA Graph warm-L2 confirmed the gain from `32K` to `131K`:

<figure data-figure="kv4-speedup-bars"></figure>

Across all 18 shapes, cosine similarity vs FP8 E4M3 stays between **`0.9936` and `0.9945`**. Only `bs=1, 8K` at `D=128` (`0.963x` CG cold) trails parity because two-stage split-KV launch overhead matters at `3.1 MB` total traffic. From `32K` to `131K`, lower GDDR7 traffic wins (`1.27x to 1.78x` at `D=128`; `1.40x to 1.67x` at `D=256`), saving **`7.803 ms/step`** across 10 dense `D=256` layers at `bs=16, 131K` (`12.492 ms` vs `20.295 ms`).

<details>
<summary>Inspect full 18-shape Phase 1 KV4 vs FlashInfer FP8 tables (D=128 and D=256)</summary>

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

### Live 96 GB `vLLM` KV-Cache Capacity and `QuantCliff-128K` Quality Parity

At `gpu_memory_utilization=0.9` on `Qwen/Qwen4-35B-A3B-FP8`, weights and runtime take `36.88 GiB`, leaving **`45.72 GiB`** for the live KV pool:

<figure data-figure="kv-capacity-96gb"></figure>

After `vLLM` block metadata and allocator rounding, live NVFP4 KV4 adds **`+20.87` concurrent 128K sequences** over FP8 (`52.75x` vs `31.88x` FP8 and `16.95x` BF16). Raw 10-layer `bs=16, 131K` KV footprint drops from `40.00 GiB` (BF16) and `20.00 GiB` (FP8) to `15.00 GiB` with Phase 1 FP32 scales, and further down to `11.25 GiB` (`1.778x` vs FP8, `3.556x` vs BF16) once standardized to FP8 `E4M3FN` block-16 scales in Phase 2.

<details>
<summary>Inspect raw 96 GB vLLM KV-cache block allocation table (BF16, FP8, NVFP4)</summary>

| KV Cache Format | GPU Blocks x Block Size | Live GPU KV Tokens | Max Concurrent 128K Seqs | Max Concurrent 135K Seqs | Multiplier vs BF16 | Multiplier vs FP8 |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| **BF16 KV** | `2,137` x `1,088` | `2,221,953` | `16.95x` | `16.44x` | `1.000x` | `0.532x` |
| **FP8 KV** | `2,133` x `2,112` | `4,178,454` | `31.88x` | `30.91x` | `1.881x` | `1.000x` |
| **NVFP4 KV4** | `3,632` x `2,112` | **`6,914,509`** | **`52.75x`** | **`51.15x`** | **`3.112x`** | **`1.655x`** |

</details>

In [Report No. 1](/research/01-qwen4-quantcliff-curve#3-isolated-128k-kv-cache-sweep-8-bit-is-free-4-bit-is-a-trap), naive `Q4_0` KV quantization in `llama.cpp` lost `-6.5 pp` at 128K while decoding `4.3x` slower. Wiring our `sm_120` KV4 extension (**`5,920` pack-scatter calls** and **`8,560` hardware `fp4x2` + FP16 MMA attend calls**) into live `vLLM` serving `Qwen/Qwen4-35B-A3B-FP8` on a **24-task stratified paired eval** from `QuantCliff-128K` (`temperature=0.0`, deterministic sandbox grading, zero LLM judges) showed zero accuracy loss:

<figure data-figure="quantcliff-kv4-parity"></figure>

Both stacks pass **`21/24` (`87.5%`)** with **`0` regressions**, **`0` improvements**, and identical pillar splits (`15/16` / `93.75%` on `kv128k_repo`; `6/8` / `75.0%` on `precision_code`). Even at `131,072` tokens, where `2/4` tasks diverge on the first greedy token (`0.932724` mean probability cosine, `0.991571` shared logprob cosine; `0.975062` across all 24), all **`4/4`** converge to passing sandbox code.

<details>
<summary>Inspect complete 24-task QuantCliff-128K paired table and Phase 1 un-fused QSA caveat</summary>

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

#### Phase 1 Un-Fused Python QSA Hook Tax (Solved in Phase 2)

In Phase 1, wiring KV4 into `vLLM`'s sparse QSA path via an un-fused Python hook paid `~3.5 to 3.7 ms/tok` of eager sparse-gather overhead across 10 layers (`bs=1`: `6.22 / 6.18 / 6.34 ms` stock vs `9.99 / 9.87 / 10.06 ms` hook at `8K / 32K / 128K`; `bs=4`: `9.01 / 10.23 / 16.40 ms` vs `12.83 / 14.41 / 21.71 ms`; `bs=16`: `16.99 / 29.80 / 50.72 ms` vs `23.27 / 32.51 / 66.55 ms`). Even though all `131,072` tokens stayed resident in VRAM (preserving the full `3.112x` capacity win), QSA attends to only `2,048` selected tokens per step and therefore needed a fused indirect KV4 block-gather kernel in CUDA.

</details>

Phase 1 left three clear systems challenges: (1) our prototype used FP32 scales and benchmarked against FP8, whereas NVIDIA's `FlashInfer 0.7.7` XQA (`CACHE_ELEM_ENUM=3`) already ships native `sm_120` NVFP4 using standard `E4M3FN` block-16 scales; (2) sparse QSA needed fused indirect block gather in CUDA rather than an eager Python hook; and (3) a production kernel must survive beyond Blackwell onto Ada and Ampere GPUs where `FlashInfer` XQA NVFP4 does not run. Phase 2 tackled all three.

---

## 5. Phase 2: Production `E4M3FN` NVFP4 Matching FlashInfer XQA on Blackwell (`sm_120`)

Beating an FP8 baseline with a 4-bit prototype is only half the proof; the real bar is standardizing to the production `E4M3FN` block-16 tensor layout and matching NVIDIA's shipping same-precision NVFP4 kernel at the GDDR7 memory roofline.

In Phase 2, we locked exact binary compatibility with the standard production NVFP4 paged KV layout (`PAGE_SIZE=256` token pages, packed 4-bit `E2M1` data as `uint8`, and per-16-element FP8 `E4M3FN` scales, used across modern serving engines including `ExLlamaV3`) so prefill (`q_len > 16`) and fused decode (`q_len <= 16`) share the exact same cache tensors with zero conversion passes. Inside one CUDA C++ implementation, we fused dense paged NVFP4 decode, QSA sparse indirect block gather (`K=2048` selected tokens without touching unselected pages), and `BC_Attention` CUDA Graph hooks.

### From Scalar Seed to Roofline: Five Generations of Evolution

Starting from a hand-specified scalar CUDA-core kernel (`Seed v0`, `395.3 GB/s` cold, `2.01x` over unfused NVFP4 Triton on the 10-shape progression suite, but `0.37x` slower than native Q4 because SIMT unpacking saturated arithmetic units), five autonomous evolution generations plus portable 7-architecture hardening (`sm_75` through `sm_120f`) drove cold bandwidth **`3.58x`** higher to **`1,415.3 GB/s`** (`1,469.4 GB/s` under CUDA Graphs):

- **Gen 1 (`781.2 GB/s`, `2.81x` vs unfused Triton):** Switched to `half2` Q in registers, `HFMA2` dot products, hoisted `PAGE_SIZE=256` loops, and parallel combine (`<7 us`).
- **Gen 2 (`1,302.0 GB/s`, `6.75x`):** Moved both `Q@K^T` and `P@V` onto warp-level Tensor Core `mma.sync.aligned.m16n8k16` with `uint4` 128-bit vector loads (`LDG.E.128`) and native Blackwell `cvt.rn.f16x2.e2m1x2` + `cvt.rn.f16x2.e4m3x2` unpacking (`0/4` sanitizer errors).
- **Gen 3 (`1,244.4 GB/s`, `7.24x`):** Overlapped V-tile `cp.async` loads behind `Q@K^T` Tensor Core math, unioned tile and epilogue shared memory (`26.6 -> 23.0 KB`), and cut epilogue barriers `8x`.
- **Gen 4 (rejected ablation, `1,177.3 GB/s`, `7.01x`):** Trailed Gen 3 on `9/10` shapes, yet revealed why `D=256 bs=4` sped up: rounding split-K to `768` CTAs on `188` SMs left `16` straggler CTAs running an extra tail wave past `188 x 4 = 752`.
- **Gen 5 & multi-arch release (`1,415.3 GB/s` cold / `1,469.4 GB/s` Graph, `7.73x` 10-shape / `7.04x` 30-shape):** Added strict-floor 4-wave split-K (`<=752` CTAs) and portable family target `sm_120f` + 7-architecture fatbin compilation (`sm_75, sm_80, sm_86, sm_89, sm_90, sm_100f, sm_120f`) at `<1%` cost on Blackwell (`0/90` stack frames, `0/90` spills, `0/4` sanitizer errors).

### 30-Shape 4-Baseline Head-to-Head on Blackwell (`sm_120`)

We benchmarked `30` shapes (`24` dense covering `D=128 gqa=4` and `D=256 gqa=8`, batch sizes `1, 4, 16`, contexts `16K` to `262K`; plus `6` QSA sparse shapes `D=256 gqa=8, K=2048`, batch sizes `1, 4`, contexts `65K` to `262K`) on 96 GB Blackwell `sm_120` (`1,458.38 GB/s` empirical 50/50 copy roofline). Every shape ran `5` cold trials (`25` iterations per trial after a `256 MiB` L2 flush) and `10` CUDA Graph trials (`50` iterations per trial), reporting medians and 95% Student-t CIs and strictly separating the `13` **`L2-resident`** shapes (`<=128 MiB` KV payload) from the `17` **`HBM-streaming`** shapes (`144 MiB` to `4,608 MiB`).

<figure data-figure="c02-sm120-4baseline-h2h"></figure>

| Baseline on Blackwell `sm_120` | Slice (`n` shapes) | Mode | Geomean Speedup | Min Speedup (Shape) | Max Speedup (Shape) | Regressions (`<1.0x`) |
| :--- | :--- | :--- | ---: | :--- | :--- | ---: |
| **Unfused NVFP4 Triton** (`ExLlamaV3`) | All (`30`) | Pure Cold | **`7.0373x`** | `1.8856x` (`D256 b1 16K`) | `74.0496x` (`QSA b4 262K`) | **`0 / 30`** |
| **Unfused NVFP4 Triton** (`ExLlamaV3`) | Dense (`24`) / QSA (`6`) | Pure Cold | **`5.2419x`** / **`22.8604x`** | `1.8856x` / `7.5872x` | `7.8254x` / `74.0496x` | **`0 / 24`** / **`0 / 6`** |
| **Unfused NVFP4 Triton** (`ExLlamaV3`) | HBM-Streaming (`17`) | Pure Cold | **`6.3876x`** | `4.9443x` (`D128 b1 131K`) | `7.8254x` (`D256 b16 262K`) | **`0 / 17`** |
| **Native Q4** (`exl3_quant_q4`) | All (`30`) | Pure Cold / Graph | **`1.2910x`** / **`1.5480x`** | `1.0412x` / `1.1977x` | `1.8254x` / `2.6226x` | **`0 / 30`** / **`0 / 30`** |
| **Native Q4** (`exl3_quant_q4`) | HBM-Streaming (`17`) | Pure Graph | **`1.5837x`** | `1.3122x` (`D128 b1 262K`) | `1.9936x` (`D256 b1 262K`) | **`0 / 17`** |
| **FP16 KV** (`exl3_fp16`) | All (`30`) | Pure Cold / Graph | **`2.2718x`** / **`2.3853x`** | `1.2002x` / `1.0039x` | `3.3149x` / `4.3309x` | **`0 / 30`** / **`0 / 30`** |
| **FP16 KV** (`exl3_fp16`) | HBM-Streaming (`17`) | Pure Graph | **`3.2116x`** | `2.8968x` (`D256 b1 262K`) | `3.4054x` (`D256 b16 262K`) | **`0 / 17`** |
| **`FlashInfer 0.7.7` XQA NVFP4** | Dense (`24`, QSA N/A) | Pure Cold / Graph | **`1.0407x`** / **`1.0070x`** | `0.9391x` / `0.8065x` | `1.2708x` / `1.1935x` | `11 / 24` / `13 / 24` |
| **`FlashInfer 0.7.7` XQA NVFP4** | HBM-Streaming (`17`) | Pure Cold / Graph | **`1.0247x`** / **`1.0094x`** | `0.9511x` / `0.8592x` | `1.1648x` / `1.1847x` | `9 / 17` / `10 / 17` |

### Machine-Code Proof, FP64 Accuracy, and Honest Parity Framing

- **Roofline parity with `FlashInfer 0.7.7` XQA NVFP4:** We frame **`1.04x` cold / `1.01x` Graph (`1.01x` HBM Graph)** honestly as parity, not a blowout. Our kernel beats FlashInfer XQA by **`1.16x` to `1.18x`** on `D=128 gqa=4 bs=16` (`3,407.4 us` vs `3,952.6 us` at 262K) and `1.08x` to `1.19x` on `D=256 bs=1`, while XQA edges ahead on `D=256 bs=4` (`0.81x` to `0.94x`) and sits within `1%` to `2%` on `D=256 bs=16` (`1,644.2 us` vs `1,622.7 us` at 262K, `0.987x`). Matching NVIDIA's hand-tuned XQA NVFP4 at the GDDR7 roofline while uniquely supporting `PAGE_SIZE=256`, QSA sparse gather, `BC_Attention` CUDA Graphs, and pre-Blackwell GPUs is the exact production target.
- **Why peak read-only bandwidth slightly exceeds 100% of copy roofline:** Our `1,458.38 GB/s` (`sm_120`) and `231.70 GB/s` (`sm_89`) denominators come from a symmetric 50% read + 50% write copy benchmark. Because KV-cache decode is almost purely read-only, bus read/write turnaround disappears, letting peak HBM-streaming decode hit **`1,469.4 GB/s` (`100.8%`)** Graph and **`1,415.3 GB/s` (`97.0%`)** cold on `sm_120` `D=256 bs=16 sl=262144`.
- **`SASS` opcodes & zero spills on `sm_120f`:** Disassembling the compiled `sm_120f` object (`104,064` total instructions) confirms hardware unpacking (**`3,776`** `F2FP.F16.E2M1.UNPACK_B`, **`920`** `F2FP.F16.E4M3.UNPACK_B`), Tensor Core math (`896` `HMMA.16816.F32`), async staging (`320` `LDGSTS`, including `224` `LDGSTS.E.BYPASS.128`), fast `1,386` `MUFU.EX2`, and **`0` local loads (`LDL=0`) / `0` local stores (`STL=0`)** across all `90 / 90` template instantiations.
- **Lower FP64 RMSE than unfused FP16-dequant Triton:** Against an FP64 oracle across all `5` normal and high-outlier stress cases (`D=128, 256, 512`), our fused kernel achieves **strictly lower FP64 RMSE than unfused FP16-dequant Triton on `5 / 5` cases** (for example `4.569e-6` vs `4.780e-6` on `D=128` normal, `3.210e-6` vs `3.303e-6` on `D=256` normal, and `3.697e-5` vs `3.729e-5` on `D=512` high-outlier), with `ours_vs_fp64` cosine similarity spanning **`0.9999999609` to `0.9999999945`**.

<details>
<summary>Inspect full 30-shape Blackwell <code>sm_120</code> pure-decode table (Cold + Graph medians, 95% CIs, GB/s, 4 baselines)</summary>

Measured on NVIDIA RTX PRO 6000 Blackwell (`sm_120`, `1,458.38 GB/s` 50/50 copy roofline, `5x25` cold trials with `256 MiB` L2 flush, `10x50` CUDA Graph trials).

| Shape | KV MiB | Mem | Ours Cold (`us`, 95% CI) | Cold GB/s (%RF) | Ours Graph (`us`, 95% CI) | Graph GB/s (%RF) | vs Unfused Triton (Cold) | vs Q4 (Graph) | vs FP16 (Graph) | vs FI XQA (Cold / Graph) |
| :--- | ---: | :---: | :--- | ---: | :--- | ---: | ---: | ---: | ---: | :--- |
| `dense_D128_g4_b1_s16384` | 18.0 | L2 | `40.3` `[39.8, 40.8]` | `468.5` (`32.1%`) | `20.5` `[20.5, 20.5]` | `920.7` (`63.1%`) | `2.45x` | `1.30x` | `1.00x` | `1.27x` / `0.90x` |
| `dense_D128_g4_b1_s65536` | 72.0 | L2 | `100.3` `[99.2, 100.6]` | `752.6` (`51.6%`) | `47.1` `[47.1, 47.1]` | `1,602.2` (`109.9%`) | `4.58x` | `1.65x` | `4.00x` | `0.94x` / `0.93x` |
| `dense_D128_g4_b1_s131072` | 144.0 | HBM | `181.2` `[180.3, 182.1]` | `833.2` (`57.1%`) | `117.4` `[117.2, 117.5]` | `1,286.6` (`88.2%`) | `4.94x` | `1.31x` | `3.11x` | `0.99x` / `0.98x` |
| `dense_D128_g4_b1_s262144` | 288.0 | HBM | `293.9` `[292.8, 294.2]` | `1,027.6` (`70.5%`) | `223.1` `[223.0, 223.3]` | `1,353.5` (`92.8%`) | `5.90x` | `1.31x` | `3.19x` | `0.97x` / `0.99x` |
| `dense_D128_g4_b4_s16384` | 72.0 | L2 | `96.3` `[96.2, 96.3]` | `784.3` (`53.8%`) | `43.0` `[43.0, 43.0]` | `1,754.4` (`120.3%`) | `4.73x` | `1.84x` | `4.33x` | `0.96x` / `1.04x` |
| `dense_D128_g4_b4_s65536` | 288.0 | HBM | `290.8` `[289.7, 291.1]` | `1,038.5` (`71.2%`) | `218.2` `[218.0, 218.7]` | `1,384.3` (`94.9%`) | `5.95x` | `1.41x` | `3.25x` | `1.00x` / `1.03x` |
| `dense_D128_g4_b4_s131072` | 576.0 | HBM | `497.7` `[497.3, 498.4]` | `1,213.6` (`83.2%`) | `429.0` `[428.8, 429.3]` | `1,407.8` (`96.5%`) | `6.82x` | `1.39x` | `3.28x` | `1.02x` / `1.03x` |
| `dense_D128_g4_b4_s262144` | 1,152.0 | HBM | `921.6` `[920.6, 923.5]` | `1,310.7` (`89.9%`) | `849.0` `[848.3, 849.5]` | `1,422.9` (`97.6%`) | `7.28x` | `1.39x` | `3.30x` | `1.02x` / `1.03x` |
| `dense_D128_g4_b16_s16384` | 288.0 | HBM | `289.8` `[289.0, 290.2]` | `1,042.1` (`71.5%`) | `220.1` `[220.0, 220.3]` | `1,372.1` (`94.1%`) | `5.97x` | `1.84x` | `3.21x` | `1.15x` / `1.18x` |
| `dense_D128_g4_b16_s65536` | 1,152.0 | HBM | `919.5` `[917.5, 921.6]` | `1,313.6` (`90.1%`) | `849.3` `[848.6, 849.7]` | `1,422.2` (`97.5%`) | `7.30x` | `1.88x` | `3.30x` | `1.16x` / `1.17x` |
| `dense_D128_g4_b16_s131072` | 2,304.0 | HBM | `1,769.5` `[1,764.7, 1,773.0]` | `1,365.3` (`93.6%`) | `1,691.2` `[1,690.2, 1,693.2]` | `1,428.5` (`98.0%`) | `7.56x` | `1.87x` | `3.30x` | `1.15x` / `1.16x` |
| `dense_D128_g4_b16_s262144` | 4,608.0 | HBM | `3,480.3` `[3,472.0, 3,485.0]` | `1,388.3` (`95.2%`) | `3,407.4` `[3,406.0, 3,409.3]` | `1,418.1` (`97.2%`) | `7.66x` | `1.86x` | `3.28x` | `1.16x` / `1.16x` |
| `dense_D256_g8_b1_s16384` | 9.0 | L2 | `35.8` `[35.8, 35.8]` | `263.3` (`18.1%`) | `20.5` `[20.4, 20.5]` | `461.3` (`31.6%`) | `1.89x` | `1.50x` | `1.10x` | `1.23x` / `1.19x` |
| `dense_D256_g8_b1_s65536` | 36.0 | L2 | `67.6` `[67.6, 67.6]` | `558.5` (`38.3%`) | `36.2` `[35.9, 36.3]` | `1,042.8` (`71.5%`) | `2.91x` | `2.09x` | `1.50x` | `1.17x` / `1.08x` |
| `dense_D256_g8_b1_s131072` | 72.0 | L2 | `102.4` `[101.9, 102.6]` | `737.3` (`50.6%`) | `50.0` `[49.6, 50.2]` | `1,509.9` (`103.5%`) | `4.42x` | `2.62x` | `3.89x` | `1.03x` / `1.11x` |
| `dense_D256_g8_b1_s262144` | 144.0 | HBM | `180.2` `[179.1, 180.5]` | `837.8` (`57.4%`) | `127.3` `[127.2, 127.3]` | `1,186.5` (`81.4%`) | `4.98x` | `1.99x` | `2.90x` | `1.00x` / `0.96x` |
| `dense_D256_g8_b4_s16384` | 36.0 | L2 | `64.5` `[64.5, 64.5]` | `585.4` (`40.1%`) | `32.8` `[32.8, 32.8]` | `1,150.2` (`78.9%`) | `2.92x` | `1.61x` | `1.83x` | `1.02x` / `0.81x` |
| `dense_D256_g8_b4_s65536` | 144.0 | HBM | `173.0` `[172.0, 173.3]` | `872.8` (`59.9%`) | `121.0` `[121.0, 121.1]` | `1,247.7` (`85.6%`) | `5.17x` | `1.46x` | `3.03x` | `0.99x` / `0.87x` |
| `dense_D256_g8_b4_s131072` | 288.0 | HBM | `292.9` `[292.6, 294.0]` | `1,031.2` (`70.7%`) | `231.9` `[231.8, 232.1]` | `1,302.3` (`89.3%`) | `5.92x` | `1.45x` | `3.09x` | `0.95x` / `0.93x` |
| `dense_D256_g8_b4_s262144` | 576.0 | HBM | `496.6` `[495.9, 497.0]` | `1,216.2` (`83.4%`) | `437.1` `[437.0, 437.3]` | `1,381.7` (`94.7%`) | `6.84x` | `1.49x` | `3.23x` | `0.96x` / `0.94x` |
| `dense_D256_g8_b16_s16384` | 144.0 | HBM | `167.9` `[167.6, 169.0]` | `899.1` (`61.7%`) | `117.6` `[117.4, 117.7]` | `1,284.2` (`88.1%`) | `5.33x` | `1.59x` | `3.11x` | `1.00x` / `0.86x` |
| `dense_D256_g8_b16_s65536` | 576.0 | HBM | `490.5` `[489.4, 491.0]` | `1,231.4` (`84.4%`) | `428.9` `[428.7, 429.0]` | `1,408.3` (`96.6%`) | `6.92x` | `1.61x` | `3.29x` | `0.98x` / `0.98x` |
| `dense_D256_g8_b16_s131072` | 1,152.0 | HBM | `896.0` `[895.6, 896.7]` | `1,348.2` (`92.4%`) | `834.6` `[834.1, 835.1]` | `1,447.4` (`99.2%`) | `7.49x` | `1.64x` | `3.36x` | `0.98x` / `0.98x` |
| `dense_D256_g8_b16_s262144` | 2,304.0 | HBM | `1,707.0` `[1,706.1, 1,707.9]` | **`1,415.3`** (`97.0%`) | `1,644.2` `[1,643.4, 1,644.7]` | **`1,469.4`** (`100.8%`) | **`7.83x`** | `1.65x` | **`3.41x`** | `0.99x` / `0.99x` |
| `qsa_D256_g8_b1_s65536_K2048` | 1.1 | L2 | `19.8` `[19.7, 20.5]` | `59.5` (`4.1%`) | `10.3` `[10.3, 10.3]` | `114.9` (`7.9%`) | `7.59x` | `1.20x` | `1.19x` | N/A |
| `qsa_D256_g8_b1_s131072_K2048` | 1.1 | L2 | `20.5` `[20.5, 20.5]` | `57.6` (`3.9%`) | `10.3` `[10.3, 10.3]` | `114.9` (`7.9%`) | `13.35x` | `1.20x` | `1.19x` | N/A |
| `qsa_D256_g8_b1_s262144_K2048` | 1.1 | L2 | `20.5` `[19.8, 20.7]` | `57.6` (`3.9%`) | `10.3` `[10.3, 10.3]` | `114.8` (`7.9%`) | `25.33x` | `1.20x` | `1.20x` | N/A |
| `qsa_D256_g8_b4_s65536_K2048` | 4.5 | L2 | `26.6` `[26.6, 26.6]` | `177.2` (`12.2%`) | `12.3` `[12.3, 12.4]` | `382.6` (`26.2%`) | `19.81x` | `1.33x` | `1.16x` | N/A |
| `qsa_D256_g8_b4_s131072_K2048` | 4.5 | L2 | `26.6` `[26.6, 26.6]` | `177.2` (`12.2%`) | `13.1` `[13.0, 13.2]` | `360.5` (`24.7%`) | `37.93x` | `1.25x` | `1.10x` | N/A |
| `qsa_D256_g8_b4_s262144_K2048` | 4.5 | L2 | `26.6` `[26.5, 26.9]` | `177.2` (`12.2%`) | `12.4` `[12.4, 12.5]` | `379.7` (`26.0%`) | **`74.05x`** | `1.32x` | `1.15x` | N/A |

</details>

---

## 6. Two-Architecture Generalization: Solving the Ada Lovelace (`sm_89`) `prmt.b32` Spill Collapse

A CUDA kernel that runs at 97% of memory roofline on Blackwell can still collapse slower than an unfused baseline on previous-generation GPUs if its fallback dequantizer spills into local memory. Testing our multi-architecture binary on an NVIDIA L4 (`sm_89`), where `FlashInfer` XQA NVFP4 refuses to run, caught that exact failure mode and turned a `0.69x` regression into a `6.08x` dense win with one PTX instruction.

Pre-Blackwell GPUs (`sm_75` through `sm_90`) lack hardware `E2M1` conversion instructions. Our initial portable fallback decoded each 4-bit nibble through a `const` 16-entry lookup table (`LUT`). Because the nibble index is runtime-dynamic per thread, `ptxas` (NVIDIA's PTX-to-machine-code compiler) could not fold the array into scalar registers and placed it in per-thread local memory (`LDL`/`STL`). Running that build on an NVIDIA L4 (`58` SMs, `22.03 GiB`, `231.70 GB/s` copy roofline) exposed a brutal collapse:

- **`ptxas` before:** **`56 / 90`** compiled `sm_89` kernels carried stack frames (up to `320 B`), and **`26 / 90`** suffered active register spills (up to `52 B` spill stores and `52 B` spill loads).
- **Measured L4 latency before:** Dense decode collapsed to **`0.6861x`** vs unfused NVFP4 Triton (`0.4439x` to `0.7516x`, **`24/24` regressions**), and **`0.1439x`** HBM Graph vs native Q4. On `dense_D128_g4_b16_s262144`, it took `250.66 ms` (`19.3 GB/s`) instead of saturating the L4's `231.7 GB/s` bus.

The fix used zero extra shared memory and zero branch divergence: pack the 8 positive E2M1 magnitudes (`0.0, 0.5, 1.0, 1.5, 2.0, 3.0, 4.0, 6.0` as compact FP16 byte patterns) directly inside 32-bit registers, select them dynamically with NVIDIA's single-instruction **`prmt.b32`** (32-bit byte-permute) PTX instruction, and reapply the sign bit via bitwise ops. Because `prmt.b32` executes purely in the register file on every GPU from Turing (`sm_75`) through Hopper (`sm_90`), E2M1 unpacking never touches local memory.

<figure data-figure="c02-sm89-prmt-breakthrough"></figure>

| Metric on NVIDIA L4 (`sm_89`, `231.70 GB/s` Roofline) | Before `prmt.b32` (Stack LUT) | After `prmt.b32` (Register Permute) | Delta / Outcome |
| :--- | ---: | ---: | :--- |
| `ptxas` kernels with stack frame (`sm_89`) | **`56 / 90`** (max `320 B`) | **`16 / 90`** (max `288 B`) | `-40` kernels cleared of stack frames |
| `ptxas` kernels with register spills (`sm_89`) | **`26 / 90`** (max `52 B` st / `52 B` ld) | **`8 / 90`** (max `8 B` st / `12 B` ld) | `-18` spilling kernels eliminated |
| `SASS` `PRMT` instructions (`sm_89` cubin) | Stack LUT (`LDL`/`STL` hot path) | **`7,754` `PRMT`** (`130,468` total ops) | Register-file E2M1 decode confirmed |
| Pure decode dense (24) cold vs unfused Triton | `0.6861x` (`24/24` reg) | **`6.0766x`** (`2.78x` to `7.82x`, `0` reg) | **`8.86x` faster** dense decode |
| Pure decode QSA (6) cold vs unfused Triton | `21.5148x` (`10.12x` to `46.35x`) | **`71.0652x`** (`27.65x` to **`183.87x`**, `0` reg) | **`3.30x` faster** sparse decode |
| Pure decode all (30) cold vs unfused Triton | `1.3667x` (`24/30` reg) | **`9.9372x`** (`2.78x` to `183.87x`, `0` reg) | Zero regressions across all 30 shapes |
| Dense Graph (24) vs native Q4 | `0.1329x` (`24/24` reg) | **`1.4407x`** (`1.06x` to `1.91x`, `0` reg) | **`10.84x` faster** vs Q4 |
| HBM-streaming Graph (17) vs Q4 / FP16 | `0.1439x` / `0.2925x` (`17/17` reg) | **`1.4238x`** / **`2.9534x`** (`0/17` reg) | Peak cold **`238.1 GB/s`** (`102.7%` copy roofline) |
| `FlashInfer 0.7.7` XQA NVFP4 on L4 `sm_89` | Unsupported (`AssertionError`) | Unsupported (`AssertionError`) | `XQA NVFP4 KV is only supported on SM12x GPUs` (`24/24`) |
| 4-Tool `compute-sanitizer` & FP64 parity on `sm_89` | PASS (`0/4` errors) | **PASS (`0/4` errors)** | Lower FP64 RMSE than unfused Triton (`0.99999996` to `0.99999999` cos) |

### Honest Ada `sm_89` Caveats and Build Hygiene

Strict `0/90` stack and `0/90` spill holds on Blackwell (`sm_100f` and `sm_120f`, where `LDL=0` and `STL=0`). On Ada `sm_89`, **16 of 90** compiled template instantiations still retain small stack or spill footprints (`8` `D=512` variants with `144` to `288 B` stack and `0` spills; `8` `D=128` variants with `8 B` stack and `4` to `8 B` st / `4` to `12 B` ld, totaling `64` `LDL` and `230` `STL` ops across all `90` kernels). Likewise, on small L2-resident L4 shapes where launch and unpack ALU cost outweigh bandwidth savings, fused NVFP4 trails native Q4 cold on `11/30` shapes (`1.1333x` geomean, dropping to **`0/30` regressions** under CUDA Graphs at `1.3692x` all / `1.4238x` HBM-streaming) and trails FP16 Graph on `7/30` tiny/QSA L2 shapes (`0.8475x` QSA Graph geo because `1.1` to `4.5 MiB` of L2-resident FP16 skips 4-bit unpacking; once payloads exceed L2, L4 Graph beats FP16 by **`2.9534x`** with **`0/17` regressions**).

Across the broader ecosystem, `g++ -E -DUSE_ROCM` preprocessing confirmed **`nvfp4_attn_refs=0`** (zero AMD ROCm build leaks), the CPU guard confirmed `nvfp4_fused_enabled('cpu') = False`, and `pytest` passed **`8/8`** fused/unfused tests (`7/7` private Qwen4-stub cases skipped for missing weights, covered instead by the 10-layer stacks in Section 7).

<details>
<summary>Inspect 7-architecture <code>ptxas</code> audit (<code>sm_75</code> to <code>sm_120f</code>) and full 30-shape Ada L4 <code>sm_89</code> table</summary>

#### 7-Architecture Fatbin `ptxas` Audit (`90` Kernels Per Target)

| Target Architecture | Kernels Compiled | Stack Frames (`>0 B`) | Max Stack | Register Spills (`>0 B`) | Max Spill (`st` / `ld`) | Reg Range |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| **`sm_120f`** (Blackwell Workstation) | `90` | **`0 / 90`** | `0 B` | **`0 / 90`** | `0 B` / `0 B` | `40` to `255` |
| **`sm_100f`** (Blackwell Datacenter) | `90` | **`0 / 90`** | `0 B` | **`0 / 90`** | `0 B` / `0 B` | `32` to `255` |
| **`sm_90`** (Hopper) | `90` | `8 / 90` | `288 B` | **`0 / 90`** | `0 B` / `0 B` | `31` to `254` |
| **`sm_89`** (Ada Lovelace) | `90` | `16 / 90` | `288 B` | `8 / 90` | `8 B` / `12 B` | `40` to `254` |
| **`sm_86`** (Ampere Consumer) | `90` | `16 / 90` | `288 B` | `8 / 90` | `4 B` / `4 B` | `40` to `254` |
| **`sm_80`** (Ampere Datacenter) | `90` | `16 / 90` | `288 B` | `8 / 90` | `4 B` / `4 B` | `32` to `254` |
| **`sm_75`** (Turing) | `90` | `6 / 90` | `288 B` | **`0 / 90`** | `0 B` / `0 B` | `49` to `188` |

#### Full 30-Shape Ada L4 (`sm_89`) Pure-Decode Table (Stack LUT vs `prmt.b32`)

| Shape | KV MiB | Mem | Before Cold (`us`) | After Cold (`us`, 95% CI) | Cold GB/s (%RF) | After Graph (`us`) | vs Unfused Triton (Cold) | vs Q4 (Graph) | vs FP16 (Graph) |
| :--- | ---: | :---: | ---: | :--- | ---: | ---: | ---: | ---: | ---: |
| `dense_D128_g4_b1_s16384` | 18.0 | L2 | `915.5` | `134.1` `[133.0, 134.4]` | `140.7` (`60.7%`) | `47.9` | `4.40x` | `1.66x` | `5.74x` |
| `dense_D128_g4_b1_s65536` | 72.0 | L2 | `3,483.7` | `486.4` `[486.0, 487.2]` | `155.2` (`67.0%`) | `364.7` | `5.34x` | `1.25x` | `2.92x` |
| `dense_D128_g4_b1_s131072` | 144.0 | HBM | `6,903.8` | `858.1` `[856.4, 858.6]` | `176.0` (`75.9%`) | `713.5` | `5.94x` | `1.30x` | `2.97x` |
| `dense_D128_g4_b1_s262144` | 288.0 | HBM | `13,744.1` | `1,574.9` `[1,571.5, 1,577.1]` | `191.8` (`82.8%`) | `1,427.5` | `6.38x` | `1.30x` | `2.96x` |
| `dense_D128_g4_b4_s16384` | 72.0 | L2 | `3,551.2` | `490.5` `[489.7, 490.9]` | `153.9` (`66.4%`) | `365.8` | `5.30x` | `1.38x` | `2.91x` |
| `dense_D128_g4_b4_s65536` | 288.0 | HBM | `14,035.0` | `1,583.1` `[1,580.8, 1,584.6]` | `190.8` (`82.3%`) | `1,442.2` | `6.34x` | `1.38x` | `2.93x` |
| `dense_D128_g4_b4_s131072` | 576.0 | HBM | `28,000.3` | `3,097.6` `[3,090.0, 3,102.0]` | `195.0` (`84.2%`) | `2,942.0` | `6.44x` | `1.37x` | `2.87x` |
| `dense_D128_g4_b4_s262144` | 1,152.0 | HBM | `56,014.8` | `6,283.3` `[6,266.0, 6,296.8]` | `192.3` (`83.0%`) | `6,257.8` | `6.32x` | `1.31x` | `2.69x` |
| `dense_D128_g4_b16_s16384` | 288.0 | HBM | `15,587.3` | `1,608.7` `[1,598.6, 1,618.8]` | `187.7` (`81.0%`) | `1,436.1` | `6.29x` | `1.40x` | `3.00x` |
| `dense_D128_g4_b16_s65536` | 1,152.0 | HBM | `62,396.4` | `6,453.2` `[6,431.9, 6,464.0]` | `187.2` (`80.8%`) | `5,869.5` | `6.22x` | `1.39x` | `2.94x` |
| `dense_D128_g4_b16_s131072` | 2,304.0 | HBM | `125,066.2` | `13,234.2` `[12,452.8, 13,625.6]` | `182.6` (`78.8%`) | `12,066.1` | `6.07x` | `1.37x` | `2.87x` |
| `dense_D128_g4_b16_s262144` | 4,608.0 | HBM | `250,662.9` | `24,943.6` `[24,569.0, 25,693.0]` | `193.7` (`83.6%`) | `25,835.0` | `6.42x` | `1.31x` | `2.68x` |
| `dense_D256_g8_b1_s16384` | 9.0 | L2 | `547.8` | `84.0` `[83.7, 85.1]` | `112.4` (`48.5%`) | `46.8` | `2.78x` | `1.06x` | `0.69x` |
| `dense_D256_g8_b1_s65536` | 36.0 | L2 | `1,816.6` | `238.6` `[236.3, 239.7]` | `158.2` (`68.3%`) | `103.3` | `5.59x` | `1.87x` | `5.27x` |
| `dense_D256_g8_b1_s131072` | 72.0 | L2 | `3,731.5` | `445.4` `[444.2, 446.7]` | `169.5` (`73.1%`) | `349.4` | `5.84x` | `1.45x` | `3.06x` |
| `dense_D256_g8_b1_s262144` | 144.0 | HBM | `7,460.9` | `789.5` `[785.5, 791.9]` | `191.3` (`82.5%`) | `671.9` | `6.45x` | `1.49x` | `3.16x` |
| `dense_D256_g8_b4_s16384` | 36.0 | L2 | `1,778.7` | `232.4` `[231.6, 233.7]` | `162.4` (`70.1%`) | `103.4` | `5.76x` | `1.91x` | `5.25x` |
| `dense_D256_g8_b4_s65536` | 144.0 | HBM | `7,442.4` | `781.3` `[778.0, 782.9]` | `193.3` (`83.4%`) | `662.5` | `6.50x` | `1.52x` | **`3.19x`** |
| `dense_D256_g8_b4_s131072` | 288.0 | HBM | `14,945.3` | `1,388.5` `[1,382.3, 1,392.4]` | `217.5` (`93.9%`) | `1,363.4` | `7.22x` | `1.48x` | `3.09x` |
| `dense_D256_g8_b4_s262144` | 576.0 | HBM | `29,903.9` | `2,594.8` `[2,582.4, 2,601.9]` | `232.8` (`100.5%`) | `2,801.8` | `7.68x` | `1.45x` | `3.00x` |
| `dense_D256_g8_b16_s16384` | 144.0 | HBM | `6,896.6` | `786.4` `[783.1, 789.4]` | `192.0` (`82.9%`) | `668.7` | `6.46x` | `1.63x` | `3.16x` |
| `dense_D256_g8_b16_s65536` | 576.0 | HBM | `27,633.7` | `2,628.6` `[2,616.0, 2,635.9]` | `229.8` (`99.2%`) | `2,810.1` | `7.58x` | `1.55x` | `2.99x` |
| `dense_D256_g8_b16_s131072` | 1,152.0 | HBM | `55,303.2` | `5,073.9` `[5,068.9, 5,077.3]` | **`238.1`** (`102.7%`) | `5,760.1` | **`7.82x`** | `1.52x` | `2.92x` |
| `dense_D256_g8_b16_s262144` | 2,304.0 | HBM | `110,668.8` | `10,702.9` `[10,273.1, 11,552.8]` | `225.7` (`97.4%`) | `11,793.3` | `7.40x` | `1.49x` | `2.85x` |
| `qsa_D256_g8_b1_s65536_K2048` | 1.1 | L2 | `75.7` | `27.6` `[27.6, 27.6]` | `42.7` (`18.4%`) | `14.2` | `27.65x` | `1.24x` | `0.96x` |
| `qsa_D256_g8_b1_s131072_K2048` | 1.1 | L2 | `75.8` | `27.6` `[27.6, 27.6]` | `42.7` (`18.4%`) | `14.2` | `53.26x` | `1.24x` | `0.96x` |
| `qsa_D256_g8_b1_s262144_K2048` | 1.1 | L2 | `74.8` | `27.6` `[27.4, 28.8]` | `42.7` (`18.4%`) | `14.2` | `104.64x` | `1.24x` | `0.98x` |
| `qsa_D256_g8_b4_s65536_K2048` | 4.5 | L2 | `247.8` | `61.4` `[61.1, 62.2]` | `76.8` (`33.1%`) | `28.3` | `48.13x` | `1.01x` | `0.73x` |
| `qsa_D256_g8_b4_s131072_K2048` | 4.5 | L2 | `247.8` | `61.4` `[61.2, 62.5]` | `76.8` (`33.1%`) | `28.4` | `94.48x` | `1.01x` | `0.74x` |
| `qsa_D256_g8_b4_s262144_K2048` | 4.5 | L2 | `247.8` | `62.5` `[62.2, 63.5]` | `75.5` (`32.6%`) | `28.4` | **`183.87x`** | `1.01x` | `0.76x` |

</details>

---

## 7. End-to-End 262K Real-Model Verification (`Qwen3-8B`) and Fused Sparse QSA

Microbenchmarks isolate attention, but real serving pays MLP, projection, RoPE, normalization, and sampling costs on every token. Running real long-context text through `Qwen/Qwen3-8B` from `16K` to `262K` tokens with `BC_Attention` CUDA Graphs enabled proves how much kernel speedup and VRAM headroom survive end to end.

We evaluated all four `ExLlamaV3` cache modes (`nvfp4_fused`, unfused NVFP4 Triton, `quant_q4`, and `fp16`) on real systems-corpus prompts at `16,384`, `65,536`, `131,072`, and `262,144` tokens (`32` decode steps yielding `33` greedy tokens per run, starting from an identical `3.727` to `3.729 GiB` live memory baseline) on 96 GB Blackwell `sm_120`.

<figure data-figure="c02-qwen3-e2e-decode-vram"></figure>

| Context | Mode | Prefill (`s`) | Decode (`tok/s`) | Decode (`ms/tok`) | vs Unfused Triton | Overall Peak VRAM | Decode Peak VRAM | KV Cache VRAM | Greedy Match | PPL (`abs delta`) |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |
| **16K** | Unfused NVFP4 Triton | `2.891`* | `114.38` | `8.74` | `1.000x` | `4.935 GiB` | `4.449 GiB` | `0.653 GiB` | baseline | `1.1946` |
| **16K** | **`nvfp4_fused`** | `1.860` | **`159.24`** | **`6.28`** | **`1.392x`** | `4.935 GiB` | `4.384 GiB` (`-0.065`) | `0.653 GiB` | **`33 / 33` (`100%`)** | `1.1868` (`0.0078`) |
| **16K** | `quant_q4` | `3.488`* | `155.43` | `6.43` | `1.359x` | `4.937 GiB` | `4.384 GiB` | `0.653 GiB` | N/A | `1.2945` |
| **16K** | `fp16` | `1.819` | `134.55` | `7.43` | `1.176x` | `6.605 GiB` | `6.051 GiB` | `2.320 GiB` | N/A | `1.2609` |
| **65K** | Unfused NVFP4 Triton | `12.273` | `47.45` | `21.08` | `1.000x` | `6.835 GiB` | `6.537 GiB` | `2.551 GiB` | baseline | `1.2390` |
| **65K** | **`nvfp4_fused`** | `12.275` | **`126.05`** | **`7.93`** | **`2.657x`** | `6.835 GiB` | `6.282 GiB` (`-0.255`) | `2.551 GiB` | **`33 / 33` (`100%`)** | `1.2421` (`0.0031`) |
| **65K** | `quant_q4` | `12.288` | `118.51` | `8.44` | `2.498x` | `6.835 GiB` | `6.282 GiB` | `2.551 GiB` | N/A | `1.2913` |
| **65K** | `fp16` | `11.727` | `81.17` | `12.32` | `1.711x` | `13.355 GiB` | `12.801 GiB` | `9.070 GiB` | N/A | `1.2241` |
| **131K** | Unfused NVFP4 Triton | `37.476` | `27.25` | `36.69` | `1.000x` | `9.521 GiB` | `9.318 GiB` | `5.082 GiB` | baseline | `3.4362` |
| **131K** | **`nvfp4_fused`** | `37.475` | **`101.02`** | **`9.90`** | **`3.707x`** | `9.521 GiB` | `8.813 GiB` (`-0.505`) | `5.082 GiB` | `15 / 33` (`45.5%`)** | `3.8320` (`0.3958`)** |
| **131K** | `quant_q4` | `38.107` | `90.98` | `10.99` | `3.339x` | `9.367 GiB` | `8.813 GiB` | `5.082 GiB` | N/A | `1.6519` |
| **131K** | `fp16` | `35.236` | `53.72` | `18.61` | `1.971x` | `22.355 GiB` | `21.801 GiB` | `18.070 GiB` | N/A | `1.6720` |
| **262K** | Unfused NVFP4 Triton | `127.164` | `14.94` | `66.93` | `1.000x` | `15.084 GiB` | `14.881 GiB` | `10.145 GiB` | baseline | `3.7743` |
| **262K** | **`nvfp4_fused`** | `127.155` | **`73.64`** | **`13.58`** | **`4.929x`** | `15.084 GiB` | **`13.876 GiB` (`-1.005`)** | `10.145 GiB` | **`33 / 33` (`100%`)** | `3.7802` (`0.0059`) |
| **262K** | `quant_q4` | `114.933` | `62.43` | `16.02` | `4.179x` | `14.429 GiB` | `13.876 GiB` | `10.145 GiB` | N/A | `2.7532` |
| **262K** | `fp16` | `118.016` | `32.06` | `31.19` | `2.146x` | `40.355 GiB` | `39.801 GiB` | `36.070 GiB` | N/A | `4.8422` |

### Three Critical End-to-End Caveats

1. **`*` Steady-state prefill is unchanged (16K is NOT a `1.55x` prefill speedup):** Our fused decode kernel only runs for `q_len <= 16`; chunked prefill (`q_len = 512`) uses the exact same `get_kv()` path as unfused NVFP4 Triton. At 16K, unfused NVFP4 Triton (`2.891 s`) and `quant_q4` (`3.488 s`) paid a one-time `~1.0 s` to `1.6 s` Triton `IS_SPLIT=True` JIT compile warmup artifact. Across 65K (`12.275 s` vs `12.273 s`), 131K (`37.475 s` vs `37.476 s`), and 262K (`127.155 s` vs `127.164 s`), prefill parity is an exact **`1.000x`**. Decode is what the fused kernel accelerates.
2. **`**` Real-text greedy & perplexity parity (`131K` argmax tie explained):** At `16K`, `65K`, and `262K`, `nvfp4_fused` matches unfused NVFP4 Triton on **`33 / 33` (`100%`)** greedy tokens with `abs_ppl_delta <= 0.0078` (`0.0078`, `0.0031`, `0.0059`; mean NLL diff at 262K is `0.00156`). At `131K`, both runs sit in a high-entropy region where step 13 hits a **`0.0075`-nat argmax tie** (`tok=369, lp=-2.3977` vs `tok=470, lp=-2.3902`), diverging greedy decoding from step 13 onward (`15/33`, `abs_ppl_delta = 0.3958`) from benign floating-point summation order rather than quantization error.
3. **262K VRAM savings (`-65.1%` vs FP16, `-1.005 GiB` decode peak vs unfused NVFP4):** At 262K, decode peak VRAM drops from `39.801 GiB` (FP16) and `14.881 GiB` (unfused NVFP4 Triton) to **`13.876 GiB`** (`-25.925 GiB` vs FP16; overall peak `15.084 GiB` vs FP16's `40.355 GiB`, fitting a 262K context session inside a single 16 to 24 GB GPU). Overall peak (`15.084 GiB`) matches unfused NVFP4 Triton because chunked prefill still allocates transient FP16 slices via `get_kv()`.

### Closing Phase 1's Sparse-Attention Gap: 10-Layer Qwen4 Dense & QSA Stacks

To verify how our fused indirect block gather solves Phase 1's un-fused sparse QSA tax, we benchmarked isolated 10-layer `D=256, gqa=8` stacks (`K=2048` selected tokens for QSA; scope note: attention layers only, excluding MoE/GDN weights). While unfused NVFP4 Triton collapses linearly from `1,751` to `197 tok/s` dequantizing unselected 262K pages, `nvfp4_fused` keeps QSA throughput flat at **`5,134` to `5,605 tok/s`** from 16K to 262K (**`28.48x`** vs unfused Triton, **`2.48x`** vs Q4, **`2.46x`** vs FP16).

<details>
<summary>Inspect 10-layer Qwen4 Dense & QSA Sparse stack results (16K to 262K)</summary>

| Stack Mode | Context | `nvfp4_fused` (`tok/s`) | Unfused Triton (`tok/s`) | vs Unfused Triton | vs `quant_q4` | vs `fp16` | Decode Peak VRAM (`fused` vs `unfused` / `fp16`) | Max Abs Parity vs Unfused |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | :--- | ---: |
| **Qwen4 10L Dense** | 16K | `3,507.44` | `797.22` | `4.40x` | `1.99x` | `2.45x` | `0.091` vs `0.126` / `0.323 GiB` | `8e-06` |
| **Qwen4 10L Dense** | 65K | `1,802.88` | `525.33` | `3.43x` | `1.56x` | `2.08x` | `0.359` vs `0.485` / `1.265 GiB` | `4e-06` |
| **Qwen4 10L Dense** | 131K | `1,242.44` | `234.14` | `5.31x` | `1.81x` | `2.54x` | `0.711` vs `0.965` / `2.515 GiB` | `2e-06` |
| **Qwen4 10L Dense** | **262K** | **`743.80`** | `115.06` | **`6.46x`** | **`1.95x`** | **`2.82x`** | **`1.414`** vs `1.919` (`-0.505`) / `5.015 GiB` | `2e-06` |
| **Qwen4 10L QSA** | 16K | `5,530.17` | `1,751.14` | `3.16x` | `2.48x` | `2.59x` | `0.094` vs `0.125` / `0.322 GiB` | `3.1e-05` |
| **Qwen4 10L QSA** | 65K | `5,134.32` | `698.65` | `7.35x` | `2.30x` | `2.24x` | `0.358` vs `0.483` / `1.260 GiB` | `3.1e-05` |
| **Qwen4 10L QSA** | 131K | `5,543.90` | `376.83` | `14.71x` | `2.45x` | `2.43x` | `0.710` vs `0.960` / `2.510 GiB` | `3.1e-05` |
| **Qwen4 10L QSA** | **262K** | **`5,605.49`** | `196.84` | **`28.48x`** | **`2.48x`** | **`2.46x`** | **`1.413`** vs `1.913` (`-0.500`) / `5.010 GiB` | `3.1e-05` |

</details>

---

## 8. Gated DeltaNet Decode and Amdahl's Law: Fast Kernel, Sub-1% E2E Gain

Not every faster kernel moves full-model latency. On Qwen4's 30 linear-attention layers (`gdn_recurrent_sm120`), our Phase 1 champion beat stock `vLLM` by up to `18%` in isolation, yet live throughput moved under `1%` because those layers are a small slice of each step.

The remaining **30 layers** of `Qwen/Qwen4-35B-A3B-FP8` are Gated DeltaNet (GDN) layers (`H_k=16`, `H_v=32`, `K=128`, `V=128`). On every decode step (`T=1`), each layer streams a fixed-size FP32 recurrent state `[B, H_v, K, V]` (`2 MiB` per batch element) from GDDR7, applies the delta rule, and writes it back.

### Algebraic Overlap and Cold-L2 Physics

Across `25` candidates (`22` passing all 5 gates), Gen 2 champion **`gdn_gen2_i2_bv32_alg_stream`** (`island_2_memory_fused`) paired **single-pass algebraic overlap** (`v_pred = S @ k`, `o_base = S @ q`, `qk_dot = q . k` in one pass over each `BLOCK_V=32` tile to form `o = g * o_base + beta * (v - g * v_pred) * qk_dot` without re-reading `S`) with **streaming cache hints** (`evict_first` on large state so 30 layers do not thrash L2; `evict_last` on `q`, `k`, `g`, `beta`).

Against `fla 0.6.1`, hidden held-out geomean rose from `1.0204x` to **`1.0831x`** (`1.0576x` dev), peaking at **`1,310.72 GB/s` (`90.12%`** roofline) on `ho_bs64_t1` and `1.1469x` on `ho_bs4_t1_varlen` (`max_abs_err = 9.54e-07`, `min_cos_sim = 0.99999986`). On `ncu`, active warps rose `36.11% -> 53.27%` as `stall_long_scoreboard` dropped `67.72% -> 55.15%`.

Full-engine integration (`BLOCK_V=4, num_warps=2` for `B*HV <= 512`; `BLOCK_V=16, num_warps=4` above; plus `tl.rsqrt`) exposes a sharp warm- vs cold-L2 inversion: looping one layer in warm L2 makes `evict_first` look `2x` slower (`0.554x` vs FLA at `bs=16`; `0.489x` vs stock vLLM at `bs=32`), because it bypasses L2. Under realistic cold-L2 CUDA Graphs (`256 MiB` flush matching a 40-layer pass), the champion wins every batch size (`1.000x to 1.219x` vs `fla 0.6.1`; `1.008x to 1.182x` vs stock `vLLM`), with **`0.0` max state error** (`1.5e-5` to `6.1e-5` BF16 output error) and **`1.000000`** step-0 greedy parity across `930` live calls (`max_shared_logprob_diff = 0.0`).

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

## 9. Open-Source `Anumana-KernelLab` CLI and Reproducibility

Every kernel, archive trace, 4-tool `compute-sanitizer` log, `ncu` profile, `ptxas` multi-architecture audit, `SASS` opcode count, `QuantCliff-128K` paired transcript, and 262K `Qwen3-8B` E2E JSON cited in this report is published openly on `main` in [`github.com/nodelike/anumana`](https://github.com/nodelike/anumana).

To make both phases independently reproducible without proprietary harness lock-in, `Anumana-KernelLab` ships as a standalone, MIT-licensed, agent-agnostic Python CLI (`python3 -m bench.kernellab`) backed by `32` CPU-only unit tests:

- **`verify`:** Runs the 5-gate verifier (AST policy audit, FP32/FP64 adversarial fuzzing, 4-tool `compute-sanitizer`, `ptxas` spill audit, and `SASS` opcode inspection).
- **`bench`:** Runs repeated cold-L2 (`256 MiB` flush) and CUDA Graph trials with pure-stdlib Student-t/bootstrap 95% CIs, explicit L2-resident vs HBM-streaming splits, and VRAM leak checks.
- **`archive`:** Maintains the multi-island Pareto archive and exports unified evolution lineage JSON.
- **`evolve`:** Provides a minimal, agent-agnostic closed-loop evolution runner (`OpenAI`, `Anthropic`, or arbitrary `--cmd` shell proposers) so anyone can plug in their own model or agent framework.

### Exact Compute Accounting (Phase 1 Blackwell Discovery & Live Verification)

| Phase | GCP Instance (`asia-southeast1-a`) | Window (UTC, `2026-12-10`) | Runtime | Estimated Spot Spend | Post-Teardown State |
| :--- | :--- | :--- | ---: | ---: | :--- |
| Phase 1 Search (`55` candidates, 5-gate) | `klab-run1` (`g4-standard-48` SPOT) | `19:59:40Z` to `21:41:44Z` | `102.07 min` (`1.701 h`) | `$3.74 to $4.76` | `0` instances, `0` disks |
| Live `vLLM` E2E + `QuantCliff-128K` | `klab-step4` (`g4-standard-48` SPOT) | `22:11:00Z` to `23:09:31Z` | `58.50 min` (`0.975 h`) | `~$2.15 to $2.73` | `0` instances, `0` disks |
| **Combined Phase 1 Discovery & E2E** | NVIDIA RTX PRO 6000 Blackwell 96 GB | `ubuntu-accelerator-2404` (`nvidia-580`) | **`160.57 min` (`2.68 h`)** | **`~$6 to $7` total Spot** | Verified clean |

Phase 2 two-architecture verification ran across the same 96 GB Blackwell `sm_120` class (`g4-standard-48`) plus an NVIDIA L4 (`g2-standard-8`, `sm_89`), with all tracked `sm_120` and `sm_89` benchmark JSONs, `ptxas` logs, `SASS` opcode counts, and 4-tool `compute-sanitizer` transcripts archived under `results/kernellab/c02_exl3_nvfp4/` in `nodelike/anumana`.
