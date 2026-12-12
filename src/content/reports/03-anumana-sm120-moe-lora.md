---
number: 3
track: kernels
title: "Native SM120 Block-Scaled Fused MoE + Multi-LoRA Kernels on Blackwell (Eliminating dequantization and multi-adapter launch overhead in 99 KB SMEM)"
shortTitle: "Native SM120 Block-Scaled MoE + Multi-LoRA"
description: "Native Blackwell sm_120 CuTeDSL grouped-GEMM kernels fusing LoRA B into block-scaled NVFP4, MXFP4, and MXFP8 Mixture-of-Experts inside SM120's 99 KB shared-memory cap: 1.60x live SGLang decode speedup over Marlin at 8 concurrent adapters on Qwen3-30B-A3B-NVFP4 (5,465.5 vs 3,423.1 tok/s, beating stock no-LoRA FlashInfer/TRT-LLM by +10.8%), up to 7.73x L2-flushed microbenchmark speedup (1,407.01 TFLOP/s, 1,529.9 GB/s), 0 bytes local register spill across all 15 cubins, 0 device compute-sanitizer errors, and 3 real SM120 silicon bring-up findings."
summary: "Serving multi-tenant LoRA adapters on block-scaled 4-bit Mixture-of-Experts models usually forces a painful detour on workstation Blackwell (sm_120): engines either fall back to Marlin software dequantization or pay extra global-memory round trips for every unfused LoRA B pass. We built native sm_120a CuTeDSL grouped-GEMM kernels for NVFP4, MXFP4, MXFP8, FP8, and BF16 that fuse LoRA B directly into the FP32 Tensor Core accumulator inside SM120's 99 KB per-CTA dynamic shared-memory cap. On one 96 GB RTX PRO 6000 Blackwell Server Edition, the kernels achieve 0 bytes of local register spill across all 15 compiled cubins (37 to 162 regs/thread, 36,864 to 97,280 B SMEM), pass 24/24 smoke cases, 0 device errors across all 4 compute-sanitizer tools, and 298/298 pytest checks. Across 448 L2-flushed microbenchmarks (4 formats x 4 MoE architectures x T=1..8192 x r=8..64), fused block-scaled kernels beat unfused CuTeDSL with 0/336 regressions (up to 2.14x), beat Marlin by up to 7.73x (1,407.01 TFLOP/s fused, 1,529.9 GB/s base), and hold strictly lower rel_l2 error than Marlin on all 336 block-scaled rows. In live SGLang serving on Qwen3-30B-A3B-NVFP4 at B=32, native SM120 CuTeDSL reaches 5,591.0 tok/s (1 adapter, 1.39x vs Marlin) and 5,465.5 tok/s (8 adapters, 1.60x vs Marlin), surpassing stock no-LoRA FlashInfer/TRT-LLM decode (4,931.0 tok/s) because the underlying SM120 CuTeDSL base path already hits 5,417.3 tok/s (+9.9%)."
deck: "We built native Blackwell sm_120 CuTeDSL grouped-GEMM kernels that fuse Multi-LoRA directly into block-scaled NVFP4, MXFP4, and MXFP8 Mixture-of-Experts inside SM120's 99 KB shared-memory ceiling. Here are the three silicon bring-up bugs real hardware caught, all 448 cold-L2 microbenchmarks, where Marlin still ties or wins prefill TTFT, and how live 8-adapter Qwen3-30B-A3B-NVFP4 serving hit 5,465.5 tok/s."
highlights:
  - metric: "5,465.5 tok/s"
    label: "live Qwen3-30B-A3B-NVFP4 decode at 8 adapters (1.60x vs Marlin)"
  - metric: "7.73x / 1,407 TF"
    label: "peak L2-flushed NVFP4 speedup vs Marlin (0/336 unfused regressions)"
  - metric: "0 B spill"
    label: "across all 15 sm_120a cubins (36.9 to 97.3 KB inside 99 KB cap)"
  - metric: "0 / 4 tools"
    label: "SM120 device errors on compute-sanitizer + 298/298 pytest"
publishedAt: 2026-12-13
model: "nvidia/Qwen3-30B-A3B-NVFP4 + Qwen3.5-35B-A3B + Mixtral-8x7B + DeepSeek-V3"
tasksRun: "24 smoke + 4-tool compute-sanitizer + 298 pytest + 15 cubin/NCU profiles + 448 L2-flushed microbenchmarks + 28 live E2E serving points"
engines: ["SGLang (SM120 CuTeDSL MoE-LoRA)", "Marlin LoRA (sgl-kernel 0.3.21)", "FlashInfer / TensorRT-LLM (trtllm::fused_moe)", "CuTeDSL 4.9 / CUTLASS", "Triton 3.9"]
hardware: ["NVIDIA RTX PRO 6000 Blackwell Server Edition 96GB (sm_120)"]
benchmark: "448-Config Cold-L2 MoE-LoRA Suite + Live SGLang Multi-LoRA Serving (B=1/8/32)"
figure: "sm120-e2e-multilora"
ogImage: "/images/og-report-03.jpg"
ogImageAlt: "Nodelike Report No. 3. Native SM120 Block-Scaled Fused MoE + Multi-LoRA Kernels on Blackwell. 5,465.5 tok/s live Qwen3-30B-A3B-NVFP4 decode at 8 concurrent adapters (1.60x vs Marlin), up to 7.73x cold-L2 microbenchmark speedup, 0 bytes local register spill across all 15 cubins inside SM120's 99 KB SMEM cap."
ogImageWidth: 1200
ogImageHeight: 630
ogTitle: "Native SM120 Block-Scaled Fused MoE + Multi-LoRA on Blackwell | Nodelike"
ogDescription: "Native Blackwell sm_120 CuTeDSL fused MoE + Multi-LoRA kernels in 99 KB SMEM: 5,465.5 tok/s live 8-adapter Qwen3-30B-A3B-NVFP4 decode (1.60x vs Marlin), up to 7.73x cold-L2 speedup, 0 B register spills across 15 cubins, and 3 real SM120 silicon findings."
findings:
  - metric: "1.60x / +10.8%"
    label: "Live 8-adapter Qwen3-30B-A3B-NVFP4 decode beats Marlin and stock no-LoRA"
    detail: "At B=32 on nvidia/Qwen3-30B-A3B-NVFP4, native SM120 CuTeDSL hits 5,591.0 tok/s with 1 rank-16 adapter (1.39x vs Marlin 4,010.5) and 5,465.5 tok/s with 8 concurrent adapters (1.60x vs Marlin 3,423.1, ITL p50 5.82 vs 9.42 ms). Both exceed stock enable_lora=False FlashInfer/TRT-LLM decode (4,931.0 tok/s) because the underlying SM120 CuTeDSL base path already reaches 5,417.3 tok/s (+9.9% decode), while stock no-LoRA retains faster prefill TTFT (148.05 vs 213.26 ms)."
    tone: pass
  - metric: "7.73x / 2.14x"
    label: "448 cold-L2 microbenchmarks: 0/336 unfused regressions, strictly tighter error"
    detail: "Across NVFP4, MXFP4, and MXFP8 (336 block-scaled configs across 4 MoE models, T=1..8192, r=8..64), fused SM120 CuTeDSL beats unfused LoRA on every single row (0/336 regressions, up to 2.14x), reaches 7.73x vs Marlin (1,407.01 TFLOP/s fused NVFP4, 1,486.0 GB/s fused MXFP8, 1,529.9 GB/s base FP8), and achieves strictly lower rel_l2 than Marlin on all 336/336 block-scaled rows by accumulating LoRA B inside FP32 registers."
    tone: accent
  - metric: "0 B / 99 KB"
    label: "All 15 sm_120a cubins fit SM120's 99 KB SMEM cap with zero register spills"
    detail: "Removing a deadlocking 9-warp nvvm.setmaxregister call left every compiled cubin across NVFP4, MXFP4, MXFP8, FP8, and BF16 (cta_n=8, 64, 128) at STACK=0, LOCAL=0, LocalLD=0, LocalST=0 (37 to 53 regs at N=8, 93 to 135 at N=64, 128 to 162 at N=128) and dynamic SMEM from 36,864 B to 97,280 B inside SM120's 101,376 B (99 KB) ceiling."
    tone: pass
  - metric: "3 silicon bugs"
    label: "Real SM120 hardware bring-up caught deadlocks, swizzles, and TTFT trade-offs"
    detail: "Hardware bring-up uncovered a partial-warpgroup setmaxregister deadlock on warp 8, a narrow cta_n=8 K_SW32 TMA/ldmatrix swizzle mismatch on sLP (fixed via K_INTER), and CuTeDSL 4.9 TYPE_UNSTABLE_JOIN epilogue errors. Honest trade-offs remain: Marlin is faster on E2E TTFT at B=1 (61.5 vs 70.1 ms) and B=8 (126.9 vs 142.4 ms), FP8 runs unfused LoRA (with Marlin capped at block_size_m<=32), and Mixtral T=1 / Qwen3.5 FP8 T=512 show 1% to 8% ties."
    tone: warn
links:
  - { label: "Nodelike / Anumana Research Repository", href: "https://github.com/nodelike/anumana" }
  - { label: "SGLang Open-Source Serving Engine", href: "https://github.com/sgl-project/sglang" }
  - { label: "NVIDIA CUTLASS & CuTeDSL", href: "https://github.com/NVIDIA/cutlass" }
  - { label: "NVIDIA Qwen3-30B-A3B-NVFP4 Weights", href: "https://huggingface.co/nvidia/Qwen3-30B-A3B-NVFP4" }
tags: ["blackwell", "sm120", "cutedsl", "cutlass", "moe", "lora", "multi-lora", "nvfp4", "mxfp4", "mxfp8", "fp8", "sglang", "compute-sanitizer", "grouped-gemm"]
draft: false
---

A **Mixture-of-Experts (MoE)** model activates only a small subset of feed-forward expert networks for each token (for example, 8 out of 128 experts in `Qwen3-30B-A3B`), turning dense matrix multiplications into ragged **grouped GEMMs** where different experts process wildly different token counts. **Block-scaled 4-bit formats** such as **NVFP4** (4-bit `E2M1` values with FP8 `E4M3` per-16 scales) and **MXFP4** (`E2M1` with `UE8M0` per-32 scales) shrink those expert weights to roughly a quarter of BF16 memory so a 30B-parameter MoE fits comfortably on one workstation GPU. **Multi-LoRA** serves dozens of small low-rank tenant adapters (`A` down-projection followed by `B` up-projection, typically rank `r=8` to `r=64`) concurrently on top of one shared quantized base model.

Combining all three on workstation Blackwell (`sm_120`, RTX PRO 6000 Blackwell Server Edition and RTX 5090) exposes a sharp architectural cliff. Datacenter Blackwell (`sm_100`, B200/GB200) exposes 5th-generation Tensor Core UMMA instructions (`tcgen05.mma`), Tensor Memory (`TMEM`), and `228 KB` of shared memory per streaming multiprocessor. Workstation Blackwell (`sm_120`) has **no `tcgen05`**, **no `TMEM`**, and a hard **`99 KB` (`101,376 B`)** per-CTA dynamic shared-memory cap. It executes block-scaled FP4/FP8 math through warp-level `mma.sync.aligned.kind::mxf4nvf4` / `mxf8f6f4` instructions instead. When Multi-LoRA is turned on in stock serving engines on `sm_120`, the engine either drops down to Marlin software dequantization (unpacking 4-bit weights back to FP16/BF16 in registers on every layer) or launches separate unfused LoRA `B` kernels that re-read and rewrite the entire MoE output buffer across GDDR7.

This report documents the design, silicon bring-up, safety verification, 448-point cold-L2 microbenchmarking, and live `SGLang` Multi-LoRA serving evaluation of native `sm_120a` CuTeDSL grouped-GEMM kernels that fuse the LoRA `B` projection directly into the Tensor Core FP32 accumulator before the final BF16 store, across five precision families (`nvfp4`, `mxfp4`, `mxfp8`, `fp8`, and `bf16`), all fitting inside SM120's `99 KB` shared-memory ceiling with zero bytes of local register spill.

### The 30-Second Takeaway

- **Live Multi-LoRA serving beats both Marlin and the stock no-LoRA decode baseline.** On `nvidia/Qwen3-30B-A3B-NVFP4` at `B=32` on one 96 GB RTX PRO 6000 Blackwell (`sm_120`), native SM120 CuTeDSL hits **`5,591.0 tok/s`** at `r=16, 1 adapter` (**`1.39x`** vs Marlin's `4,010.5 tok/s`) and **`5,465.5 tok/s`** at `r=16, 8 concurrent adapters` (**`1.60x`** vs Marlin's `3,423.1 tok/s`, cutting median ITL from `9.42 ms` to `5.82 ms`). Both surpass stock `enable_lora=False` FlashInfer/TRT-LLM decode (`4,931.0 tok/s`) by **`+13.4%`** and **`+10.8%`** because the underlying SM120 CuTeDSL base path (`cutedsl_base_nolora_req`) already runs at **`5,417.3 tok/s`** (`+9.9%` faster decode than stock `trtllm::fused_moe`, though stock keeps faster prefill TTFT at `148.05 ms` vs `213.26 ms`).
- **Zero unfused regressions and strictly tighter accuracy across 336 block-scaled microbenchmarks.** Across `448` L2-flushed microbenchmarks (`nvfp4`, `mxfp4`, `mxfp8`, `fp8` x `4` MoE architectures x `T=1..8192` x `r=8..64`), fused SM120 CuTeDSL beats unfused LoRA on **`336/336`** block-scaled rows (`0` regressions, up to **`2.14x`**), hits up to **`7.73x`** vs Marlin (`1,407.01 TFLOP/s` fused NVFP4, `1,486.0 GB/s` fused MXFP8, `1,529.9 GB/s` base FP8), and achieves strictly lower `rel_l2` numerical error than Marlin on all **`336/336`** block-scaled configurations.
- **Zero register spills across all 15 cubins inside 99 KB SMEM.** Every compiled `.sm_120a.cubin` (`nvfp4`, `mxfp4`, `mxfp8`, `fp8`, `bf16` x `cta_n={8, 64, 128}`) compiles with **`STACK:0`**, **`LOCAL:0`**, **`LocalLD=0`**, and **`LocalST=0`**, using `37` to `162` registers/thread and `36,864 B` to `97,280 B` of dynamic shared memory (peak `95.96%` of SM120's `101,376 B` ceiling on `mxfp4_n128`).
- **Three real SM120 silicon findings and full baseline caveats.** Real hardware bring-up caught a 9-warp `nvvm.setmaxregister` deadlock on partial warpgroup warp 8, a narrow `cta_n=8` `sLP` `K_SW32` TMA/`ldmatrix.x2` swizzle mismatch (fixed with `K_INTER`), and CuTeDSL 4.9 `TYPE_UNSTABLE_JOIN` epilogue errors. Every trade-off is disclosed verbatim: Marlin still holds lower prefill TTFT at `B=1` (`61.5` vs `70.1 ms`) and `B=8` (`126.9` vs `142.4 ms`), `fp8` currently runs base CuTeDSL + unfused LoRA (`fused_lora_median_us: null`) against a Marlin baseline capped at `block_size_m <= 32` to avoid a `sgl-kernel 0.3.21` illegal memory access, and isolated small-batch shapes (`Mixtral-8x7B` `T=1` and `Qwen3.5-35B-A3B` `fp8` `T=512`) sit `1%` to `8%` behind Marlin.

---

## 1. Why SM120 Block-Scaled MoE + Multi-LoRA Breaks Existing Serving Paths

Workstation Blackwell (`sm_120`) occupies an awkward middle ground in the GPU kernel ecosystem: it has native hardware block-scaled FP4 (`E2M1`) and FP8 (`E4M3`/`E5M2`) Tensor Core instructions, but it does not share `sm_100`'s Tensor Core ISA (`tcgen05.mma`), its on-chip Tensor Memory (`TMEM`), or its `228 KB` per-SM shared memory.

| Hardware & Kernel Parameter | Datacenter Blackwell (`sm_100`) | Workstation Blackwell (`sm_120`) | Design Consequence for MoE + LoRA |
| :--- | :--- | :--- | :--- |
| Verified Test GPU | B200 / GB200 (reference) | NVIDIA RTX PRO 6000 Blackwell Server Edition | `188` SMs, `96 GB` GDDR7, `sm_120a` target |
| Block-Scaled MMA ISA | `tcgen05.mma` (UMMA + `TMEM`) | Warp-level `mma.sync.aligned` block-scaled | Needs dedicated `sm_120` warp-group MMA schedules |
| Per-CTA Dynamic SMEM Cap | `228 KB` | **`99 KB` (`101,376 B`)** | Mainloop `A/B` + scale factors + LoRA `sLP` must all co-exist under `101,376 B` |
| CTA Warp Topology | 4-warp TMA + UMMA consumer groups | `9` warps (`288` threads): `8` math/epilogue + `1` TMA producer | Warp 8 is a partial 1-warp warpgroup (breaks `setmaxregister`) |
| Native Formats Covered | Block-scaled FP4/FP8 | `nvfp4`, `mxfp4`, `mxfp8`, `fp8`, `bf16` | Three tile widths per format: `cta_n in {8, 64, 128}` |

In a standard unfused Multi-LoRA MoE layer, each routed expert projection computes:

<math display="block" class="formula"><mrow><mi>Y</mi><mo>=</mo><mi>X</mi><msubsup><mi>W</mi><mtext>base</mtext><mo>&#x22A4;</mo></msubsup><mo>+</mo><mo>(</mo><mi>X</mi><msubsup><mi>A</mi><mtext>lora</mtext><mo>&#x22A4;</mo></msubsup><mo>)</mo><msubsup><mi>B</mi><mtext>lora</mtext><mo>&#x22A4;</mo></msubsup></mrow></math>

Because `r` (`8` to `64`) is tiny compared to `H` (`2,048` to `7,168`) and `I` (`512` to `14,336`), the `A` projection (`P = X A_lora^T`) is cheap and produces a compact `[M_tokens, r]` intermediate tensor (`sLP` when staged into shared memory). The bottleneck is the `B` projection (`P B_lora^T`):

1. **The unfused memory penalty.** Running `Y_base = X W_base^T` in one kernel and `Y += P B_lora^T` in a second kernel forces the GPU to materialize the full `[M_tokens, N_out]` output tensor to GDDR7, then read it back and rewrite it (plus extra kernel launch and MoE routing scatter overhead per active adapter). At large batch/prefill token counts (`T=2048..8192`) or high concurrent adapter counts (`8` to `32` adapters), that extra read-modify-write traffic plus multi-adapter dispatch overhead consumes up to `2.14x` of the kernel time.
2. **The Marlin dequantization penalty.** Stock SGLang's Multi-LoRA path on quantized MoE falls back to Marlin (`lora_marlin`), which dequantizes 4-bit weights into FP16/BF16 registers in software instead of issuing native SM120 block-scaled `mma.sync` instructions, and runs separate adapter kernels. At `T=8192` on `Mixtral-8x7B`, Marlin runs `7.73x` slower than native SM120 block-scaled Tensor Cores; in live `B=32` `Qwen3-30B-A3B-NVFP4` serving with `8` concurrent adapters, Marlin drops to `3,423.1 tok/s` (`9.42 ms` ITL).

### Swap-AB Fused Epilogue Architecture

Our native SM120 kernels (`GroupedGemmKernelSm120BlockScaled`, `GroupedGemmKernelSm120Fp8`, and `GroupedGemmKernelSm120Bf16`) use a **swap-AB** grouped-GEMM layout where weights occupy the `M` dimension (`tile_m = 128`) and routed tokens occupy the `N` dimension (`cta_n in {8, 64, 128}`). This choice solves two MoE problems simultaneously:

- **Decode granularity (`cta_n = 8`).** In masked decode (`B=1` to `B=32` across `128` to `256` experts), most active experts receive only `1` to `8` tokens. Putting tokens along `N` with `cta_n = 8` avoids wasting `87.5%` to `93.75%` of a `64`-row or `128`-row tile on zero padding.
- **In-register FP32 LoRA `B` fusion.** Once the block-scaled base mainloop finishes accumulating `X W_base^T` inside the 8 math warps' FP32 Tensor Core accumulators (`acc`), the kernel does **not** flush to global memory. Instead, it stages the small `[cta_n, lora_tile_k]` BF16 LoRA intermediate `P` (`sLP`) and the per-expert LoRA `B` slice into shared memory, runs BF16 `mma.sync` directly into the **same FP32 accumulator registers**, applies per-token or static output scaling to the base term before adding the LoRA delta, and writes BF16 out to global memory once.

In live SGLang serving on `nvidia/Qwen3-30B-A3B-NVFP4` (verified in `stage6_smoke.log`), the planner dispatches two specialized native SM120 providers automatically:
- **Decode (`expert_major`):** `CuteDslNvFp4MaskedProvider` (`decode.per_expert`) using masked tiles (`cta_n=8`) captured cleanly inside CUDA Graphs (`bs=[1, 8, 32]`).
- **Prefill (`route_major`):** `CuteDslNvFp4ContiguousProvider` (`prefill.per_expert.cutedsl_blockscaled`) scaling dynamically across `cta_n in {8, 64, 128}` with a `26 MiB` staging slab.

---

## 2. Three SM120 Silicon Bring-Up Findings (What Only Real Hardware Caught)

Static layout checks, unit tests on host shapes, and PTX emission all looked clean before the first run on physical `sm_120` silicon. Real Blackwell hardware exposed three distinct bugs, all isolated and fixed in `remote_gpu_fixes.patch` (`179` lines across `kernel_sm120_blockscaled.py`, `kernel_sm120_fp8.py`, and `kernel_sm120_bf16.py`).

### Finding 1: 9-Warp CTA `nvvm.setmaxregister` Deadlock on Partial Warpgroup (Warp 8)

Each CTA launches `288` threads (`9` warps): warps `0..7` (`256` threads, two complete 4-warp warpgroups) execute Tensor Core MMA and epilogue stores, while warp `8` (`tma_load_warp_id`, `32` threads) acts as the dedicated asynchronous TMA producer.

Following standard Hopper/Blackwell warp-specialized templates, our initial kernels issued `cute.arch.setmaxregister_decrease(self.load_register_requirement)` on warp `8` and `cute.arch.setmaxregister_increase(self.mma_register_requirement)` on warps `0..7`. On physical `sm_120` silicon, **every kernel deadlocked immediately on launch**.

The root cause is hardware warpgroup granularity in `setmaxnreg` (`nvvm.setmaxregister`): dynamic register reallocation operates on full `128`-thread (4-warp) warpgroups. With `288` threads (`9` warps), warp `8` forms a **partial 1-warp warpgroup** (`32` of `128` threads). When warp `8` executed `setmaxregister_decrease` without the other three warps of its warpgroup present to complete the reallocation barrier, warps `0..7` hung indefinitely waiting on `setmaxregister_increase`.

Removing both `setmaxregister_decrease` and `setmaxregister_increase` across all three kernel classes (`GroupedGemmKernelSm120BlockScaled`, `GroupedGemmKernelSm120Fp8`, and `GroupedGemmKernelSm120Bf16`) cleared the deadlock completely. More importantly, `cuobjdump` and Nsight Compute (`roofline_spills.txt`) proved that **dynamic register reallocation was unnecessary anyway**: `ptxas` naturally allocated `37` to `53` registers/thread at `cta_n=8`, `93` to `135` at `cta_n=64`, and `128` to `162` at `cta_n=128`, with **zero bytes of local spill (`STACK:0`, `LOCAL:0`, `LocalLD=0`, `LocalST=0`) across all 15 compiled cubins**.

### Finding 2: Narrow `cta_n=8` + `lora_tile_k=16` `sLP` `K_SW32` Swizzle Mismatch

Once the kernels ran cleanly, Stage 1 smoke tests immediately caught a subtle numerical error exclusively on narrow decode tiles (`cta_n = 8`) with `lora_tile_k = 16` (`32` bytes per BF16 row).

`sm90_utils.get_smem_layout_atom(LayoutEnum.ROW_MAJOR, BFloat16, 16)` selected `SmemLayoutAtomKind.K_SW32` (32-byte swizzle) for the shared-memory LoRA intermediate buffer `sLP`. For a `cta_n=8` tile whose row stride is exactly `32` bytes (`16` BF16 elements), TMA's `K_SW32` swizzle pattern disagreed with `ldmatrix.x2`'s address calculation on rows `4..7`, silently swapping the lower half `k[0:8]` and upper half `k[8:16]` of those four rows. Larger tiles (`cta_n=64, 128`) or wider `K` atoms did not hit the mismatch.

The fix in `GroupedGemmKernelSm120BlockScaled` (`kernel_sm120_blockscaled.py`, lines 57 to 68 of `remote_gpu_fixes.patch`) explicitly selects unswizzled interleaved layout `SmemLayoutAtomKind.K_INTER` for narrow `cta_n < 16` and `lora_tile_k == 16`:

```python
lp_atom_kind = (
    cute.nvgpu.warpgroup.SmemLayoutAtomKind.K_INTER
    if (cta_n < 16 and self.lora_tile_k == 16)
    else sm90_utils.get_smem_layout_atom(
        utils.LayoutEnum.ROW_MAJOR, cutlass.BFloat16, self.lora_tile_k
    )
)
```

With that six-line guard, all `24/24` Stage 1 smoke cases (`nvfp4`, `mxfp4`, `mxfp8`, `fp8`, `fp8_rowwise`, `bf16` across `n8`, `n64`, `n128`) converged to `rel_l2 = 0.001651..0.001758`.

### Finding 3: CuTeDSL 4.9 `TYPE_UNSTABLE_JOIN` & PyTorch ABI Portability

Compiling on live CuTeDSL `4.9` surfaced a strict MLIR/Python AST lowering rule inside our direct-store epilogue branches (`elif live_cols > 0:` / `else:`). Binding temporary branch-local variables (`coord = coord_flat[elem_i]` across all three kernels, plus `m_base` and `n_base` in `kernel_sm120_fp8.py`) inside conditional epilogue blocks triggered `TYPE_UNSTABLE_JOIN` because the loop-carried SSA join inferred conflicting static/dynamic integer types across branches. Inlining `coord_flat[elem_i][0]` and `coord_flat[elem_i][1]` directly into the index expressions resolved the compiler error across all three files cleanly.

One practical deployment note also surfaced during host-to-device dispatch: on PyTorch `2.9`, CuTeDSL tensor bridging requires `CUTE_DSL_ENABLE_TVM_FFI=1` for clean zero-overhead argument marshaling, whereas PyTorch `2.15+` supports native DLPack marshaling directly without that environment flag.

---

## 3. Fitting 5 Precision Formats Inside SM120's 99 KB Shared Memory Cap

Fitting a multi-stage TMA pipeline for block-scaled `A`/`B` weights, `E4M3`/`UE8M0` scale factor tiles, barrier arrays, and the fused BF16 LoRA `sLP` staging buffer into `101,376 B` (`99 KB`) without spilling registers to local memory is the central systems constraint on `sm_120`.

We inspected every compiled `.sm_120a.cubin` via `cuobjdump --dump-resource-usage` and profiled all `15` configurations (`5` formats x `3` tile widths `cta_n={8, 64, 128}`) under NVIDIA Nsight Compute (`ncu`) in `roofline_spills.txt`.

<figure data-figure="sm120-smem-register-profile"></figure>

Every single configuration satisfies both hardware invariants simultaneously:

1. **Hard 99 KB SMEM compliance (`15/15`).** Dynamic shared memory spans `36,864 B` (`36.0 KB`, `fp8_n8` and `bf16_n8`) up to `97,280 B` (`95.0 KB`, `mxfp4_n128`, sitting at `95.96%` of the `101,376 B` ceiling with `4,096 B` of headroom).
2. **Zero register spills (`15/15`).** Across all `15` cubins, `STACK` is `0 B`, `LOCAL` is `0 B`, and Nsight Compute reports `LocalLD = 0` and `LocalST = 0` instructions executed. Decode tiles (`cta_n=8`) stay extraordinarily lean at `37` to `53` registers/thread; mid-batch (`cta_n=64`) uses `93` to `135`; wide prefill (`cta_n=128`) uses `128` to `162` while pushing Tensor Core utilization up to `69.52%` (`bf16_n128`), `48.48%` (`mxfp8_n128`), `42.94%` (`fp8_n128`), `37.69%` (`nvfp4_n128`), and `37.05%` (`mxfp4_n128`) on small Stage 4 NCU validation shapes.

<details>
<summary>Complete Stage 4 cubin resource usage & NCU hardware counters (all 15 sm_120a cubins, verbatim from roofline_spills.txt)</summary>

| Config | Regs / Thr | Dynamic SMEM (B) | % of 99 KB Cap | Stack / Local (B) | LocalLD / LocalST | Warps% | DRAM% | Tensor% | Stage 4 `rel_l2` |
| :--- | ---: | ---: | ---: | :---: | :---: | ---: | ---: | ---: | ---: |
| `nvfp4_n8` | `40` | `45,056` | `44.44%` | `0 / 0` | `0 / 0` | `18.70%` | `0.91%` | `8.75%` | `0.001682` |
| `nvfp4_n64` | `96` | `81,920` | `80.81%` | `0 / 0` | `0 / 0` | `18.51%` | `2.23%` | `32.18%` | `0.001682` |
| `nvfp4_n128` | `134` | `83,968` | `82.83%` | `0 / 0` | `0 / 0` | `18.29%` | `1.73%` | `37.69%` | `0.001682` |
| `mxfp4_n8` | `38` | `40,960` | `40.40%` | `0 / 0` | `0 / 0` | `18.71%` | `0.89%` | `9.00%` | `0.001717` |
| `mxfp4_n64` | `102` | `76,800` | `75.76%` | `0 / 0` | `0 / 0` | `18.41%` | `2.11%` | `32.22%` | `0.001717` |
| `mxfp4_n128` | `146` | `97,280` | `95.96%` | `0 / 0` | `0 / 0` | `18.41%` | `1.61%` | `37.05%` | `0.001717` |
| `mxfp8_n8` | `41` | `38,912` | `38.38%` | `0 / 0` | `0 / 0` | `18.72%` | `0.98%` | `9.87%` | `0.001676` |
| `mxfp8_n64` | `112` | `87,040` | `85.86%` | `0 / 0` | `0 / 0` | `18.54%` | `2.96%` | `45.94%` | `0.001676` |
| `mxfp8_n128` | `162` | `77,824` | `76.77%` | `0 / 0` | `0 / 0` | `18.44%` | `2.05%` | `48.48%` | `0.001676` |
| `fp8_n8` | `53` | `36,864` | `36.36%` | `0 / 0` | `0 / 0` | `18.70%` | `1.06%` | `10.32%` | `0.001660` |
| `fp8_n64` | `135` | `83,968` | `82.83%` | `0 / 0` | `0 / 0` | `18.58%` | `2.35%` | `36.03%` | `0.001660` |
| `fp8_n128` | `162` | `75,776` | `74.75%` | `0 / 0` | `0 / 0` | `18.54%` | `1.77%` | `42.94%` | `0.001660` |
| `bf16_n8` | `37` | `36,864` | `36.36%` | `0 / 0` | `0 / 0` | `18.72%` | `1.38%` | `13.22%` | `0.001666` |
| `bf16_n64` | `93` | `83,968` | `82.83%` | `0 / 0` | `0 / 0` | `18.58%` | `3.97%` | `60.49%` | `0.001666` |
| `bf16_n128` | `128` | `75,776` | `74.75%` | `0 / 0` | `0 / 0` | `18.63%` | `2.83%` | `69.52%` | `0.001666` |

</details>

---

## 4. L2-Flushed Microbenchmarks Across 448 Configs (4 Formats x 4 Models)

To isolate real GDDR7 memory bandwidth and Tensor Core throughput without L2 cache residency illusions, Stage 5 ran `448` L2-flushed microbenchmarks (`microbench.json`, `stage5_bench.log`) covering `4` quantization formats (`nvfp4`, `mxfp4`, `mxfp8`, `fp8`), `4` production MoE architectures (`Qwen3-30B-A3B` 128E/top-8 `H=2048 I=768`, `Qwen3.5-35B-A3B` 256E/top-8 `H=2048 I=512`, `Mixtral-8x7B` 8E/top-2 `H=4096 I=14336`, `DeepSeek-V3` 256E/top-8 `H=7168 I=2048`), `7` token counts (`T in {1, 8, 32, 128, 512, 2048, 8192}` spanning `masked` decode `T=1..32` and `contiguous` prefill `T=128..8192`), and `4` LoRA ranks (`r in {8, 16, 32, 64}`).

<figure data-figure="sm120-microbench-scaling"></figure>

Across all four formats, the scaling signature follows Blackwell's physical roofline cleanly:

| Format | Rows | Fused LoRA Path | Geomean vs Base | Geomean vs Unfused (`<1.0x`) | Geomean vs Marlin (`<1.0x`) | Peak vs Marlin (Case) | Peak TFLOP/s | Peak GB/s | `rel_l2` vs Marlin |
| :--- | ---: | :---: | ---: | ---: | ---: | :--- | ---: | ---: | :--- |
| **`nvfp4`** | `112` | Fused | `1.0648x` | **`1.1555x`** (`0/112`) | **`1.4939x`** (`2/112`) | **`7.7350x`** (Mixtral `T=8192, r=16`) | **`1,407.01`** | `1,451.5` | `0.001644..0.002522` vs `0.002926..0.004915` |
| **`mxfp4`** | `112` | Fused | `1.0549x` | **`1.1505x`** (`0/112`) | **`1.5011x`** (`0/112`) | **`7.3142x`** (Mixtral `T=8192, r=8`) | **`1,368.84`** | `1,449.5` | `0.001606..0.001711` vs `0.002132..0.002416` |
| **`mxfp8`** | `112` | Fused | `1.0406x` | **`1.1103x`** (`0/112`) | **`1.4633x`** (`12/112`) | **`7.5102x`** (Mixtral `T=8192, r=64`) | **`702.43`** | **`1,486.0`** | `0.001590..0.001704` vs `0.002179..0.004282` |
| **`fp8`** | `112` | Unfused (`null`) | N/A | N/A | **`1.4922x`** (`13/112`) | **`7.1425x`** (Mixtral `T=8192, r=8`) | `569.84` (base) | **`1,529.9`** (base) | `0.002526..0.002947` vs `0.002965..0.004811` |

Two structural insights jump directly out of the `448`-row matrix:

1. **Decode hits the GDDR7 memory ceiling; prefill hits Tensor Core compute.** On `DeepSeek-V3` (`256` experts, `H=7168, I=2048`) at `T=32`, our kernels saturate SM120's GDDR7 bus at **`1,451.5 GB/s`** (`nvfp4` fused), **`1,449.5 GB/s`** (`mxfp4` fused), **`1,486.0 GB/s`** (`mxfp8` fused), and **`1,529.9 GB/s`** (`fp8` base). Once `T` climbs into the compute-bound prefill regime (`T=2048..8192`) on wide-intermediate `Mixtral-8x7B` (`I=14336`), native SM120 block-scaled Tensor Cores pull away cleanly from Marlin software dequantization, peaking at **`1,407.01 TFLOP/s`** (`1,369.07 us` vs Marlin's `10,589.70 us`, **`7.7350x`**) on `nvfp4` and **`1,368.84 TFLOP/s`** (`7.3142x`) on `mxfp4`.
2. **Even the base GEMM schedule beats standalone base on wide tiles.** On `Mixtral-8x7B` `nvfp4` `T=8192`, the fused kernel runs in `1,369.07 us` (`r=16`) versus `1,525.76 us` for the standalone base path (`0.8973x`), and on `mxfp4` `T=1`, `75.74 us` fused vs `112.88 us` base (`0.6710x`). That same base-GEMM advantage shows up again in live Stage 6 serving when `cutedsl_base_nolora_req` outperforms stock `no_lora_ceiling`.

### Honest Microbenchmark Caveats and Ties

Every non-win and baseline constraint in `microbench.json` is disclosed directly:

- **`fp8` runs unfused LoRA and requires a Marlin `block_size_m <= 32` cap.** In `microbench.json`, all `112` `fp8` rows have `fused_lora_median_us: null`: `fp8` compares our native SM120 CuTeDSL FP8 base GEMM plus unfused LoRA against Marlin FP8 LoRA (`1.4922x` geomean, peak `7.1425x`). In addition, `sgl-kernel 0.3.21`'s FP8 Marlin kernel hits an illegal memory access when `block_size_m = 64`, so the Marlin FP8 baseline was capped at `block_size_m <= 32` to keep the comparison running cleanly without crashing.
- **Small-batch marginal ties against Marlin.** Across all `336` block-scaled rows, **`mxfp4` has `0/112` regressions vs Marlin** (`min = 1.0002x`). On `nvfp4`, exactly **`2/112`** rows dip `1.3%` below Marlin: `Mixtral-8x7B` `T=1` at `r=8` and `r=16` (`78.82 us` vs `77.82 us`, `0.9873x`). On `mxfp8`, `12/112` rows on `Mixtral-8x7B` `T=1..128` sit in a tight `0.1%` to `1.5%` tie band (`0.9846x` to `0.9988x`, e.g. `133.12 us` vs `131.07 us` at `T=1, r=8`). On unfused `fp8`, `13/112` rows sit below Marlin: `Qwen3.5-35B-A3B` `T=512` across `r=8..64` (`300.51 us` vs `284.64 us` at `r=16`, `0.9472x`; full range `0.9206x..0.9547x`) plus `Mixtral-8x7B` `T=1, 8(r=64), 128` (`0.9697x..0.9961x`).

<details>
<summary>Verbatim NVFP4 r=16 microbenchmark table across all 4 MoE architectures and T=1..8192 (from microbench.json)</summary>

| Model | `T` | Mode (`cta_n`) | Base (`us`) | Fused (`us`) | Unfused (`us`) | Marlin (`us`) | Fused / Base | vs Unfused | vs Marlin | Fused TFLOP/s | Fused GB/s |
| :--- | ---: | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `Qwen3-30B-A3B` | `1` | `masked` (`8`) | `17.92` | `18.94` | `24.54` | `24.58` | `1.0571x` | `1.2956x` | `1.2973x` | `1.36` | `403.2` |
| `Qwen3-30B-A3B` | `8` | `masked` (`8`) | `62.46` | `67.57` | `69.60` | `74.21` | `1.0817x` | `1.0301x` | `1.0983x` | `3.04` | `904.4` |
| `Qwen3-30B-A3B` | `32` | `masked` (`8`) | `115.68` | `123.90` | `124.90` | `128.48` | `1.0711x` | `1.0080x` | `1.0369x` | `6.63` | `991.1` |
| `Qwen3-30B-A3B` | `128` | `contiguous` (`8`) | `115.68` | `123.87` | `126.94` | `135.14` | `1.0708x` | `1.0248x` | `1.0909x` | `26.55` | `1,019.6` |
| `Qwen3-30B-A3B` | `512` | `contiguous` (`64`) | `123.90` | `132.08` | `137.18` | `149.47` | `1.0660x` | `1.0386x` | `1.1317x` | `99.59` | `1,062.3` |
| `Qwen3-30B-A3B` | `2048` | `contiguous` (`128`) | `140.80` | `148.46` | `194.02` | `313.33` | `1.0544x` | `1.3068x` | `2.1105x` | `354.38` | `1,322.5` |
| `Qwen3-30B-A3B` | `8192` | `contiguous` (`128`) | `312.29` | `324.58` | `669.70` | `1,175.52` | `1.0393x` | `2.0633x` | `3.6217x` | `648.39` | `1,295.5` |
| `Qwen3.5-35B-A3B` | `1` | `masked` (`8`) | `16.38` | `16.38` | `20.48` | `20.48` | `1.0000x` | `1.2500x` | `1.2500x` | `1.06` | `322.2` |
| `Qwen3.5-35B-A3B` | `32` | `masked` (`8`) | `152.58` | `168.94` | `172.53` | `174.05` | `1.1073x` | `1.0212x` | `1.0302x` | `3.28` | `999.8` |
| `Qwen3.5-35B-A3B` | `512` | `contiguous` (`64`) | `160.77` | `178.18` | `182.24` | `184.29` | `1.1083x` | `1.0228x` | `1.0343x` | `49.72` | `1,043.1` |
| `Qwen3.5-35B-A3B` | `8192` | `contiguous` (`128`) | `315.36` | `324.58` | `688.13` | `1,041.90` | `1.0292x` | `2.1201x` | `3.2100x` | `436.67` | `1,408.5` |
| `Mixtral-8x7B` | `1` | `masked` (`8`) | `78.82` | `78.82` | `82.94` | `77.82` | `1.0000x` | `1.0524x` | `0.9874x` | `2.98` | `841.9` |
| `Mixtral-8x7B` | `128` | `contiguous` (`64`) | `253.92` | `253.95` | `260.06` | `265.71` | `1.0001x` | `1.0241x` | `1.0463x` | `118.52` | `1,061.1` |
| `Mixtral-8x7B` | `512` | `contiguous` (`128`) | `268.29` | `267.28` | `276.48` | `483.33` | `0.9962x` | `1.0344x` | `1.8083x` | `450.44` | `1,055.0` |
| `Mixtral-8x7B` | `2048` | `contiguous` (`128`) | `446.46` | `437.25` | `471.01` | `2,488.29` | `0.9794x` | `1.0772x` | `5.6908x` | `1,101.37` | `759.3` |
| `Mixtral-8x7B` | `8192` | `contiguous` (`128`) | `1,525.76` | `1,369.07` | `1,584.62` | `10,589.70` | `0.8973x` | `1.1574x` | **`7.7349x`** | **`1,407.01`** | `388.7` |
| `DeepSeek-V3` | `1` | `masked` (`8`) | `72.66` | `74.72` | `77.79` | `79.87` | `1.0284x` | `1.0411x` | `1.0690x` | `3.17` | `910.3` |
| `DeepSeek-V3` | `32` | `masked` (`8`) | `1,466.86` | `1,506.30` | `1,513.44` | `1,548.26` | `1.0269x` | `1.0047x` | `1.0279x` | `5.03` | `1,445.0` |
| `DeepSeek-V3` | `512` | `contiguous` (`64`) | `1,556.48` | `1,596.42` | `1,648.64` | `1,697.76` | `1.0257x` | `1.0327x` | `1.0635x` | `75.92` | `1,400.8` |
| `DeepSeek-V3` | `2048` | `contiguous` (`64`) | `1,649.66` | `1,690.62` | `1,968.62` | `2,354.14` | `1.0248x` | `1.1644x` | `1.3925x` | `286.75` | `1,435.5` |
| `DeepSeek-V3` | `8192` | `contiguous` (`128`) | `2,168.32` | `2,203.14` | `3,461.12` | `9,540.06` | `1.0161x` | `1.5710x` | `4.3302x` | `880.19` | `1,447.8` |

</details>

---

## 5. LoRA Rank Scaling, Fusion Savings, and FP32-Accumulator Accuracy

Separating the LoRA fusion win from the base GEMM win matters scientifically: even if you already have a fast SM120 base GEMM, how much does fusing `B_lora` into the epilogue actually buy across ranks `r=8, 16, 32, 64`?

<figure data-figure="sm120-lora-rank-overhead"></figure>

Comparing `fused_lora_median_us` directly against `unfused_lora_median_us` (which uses the **exact same SM120 CuTeDSL base GEMM** followed by a separate LoRA `B` pass) isolates pure epilogue fusion:

- **Zero regressions across all `336` block-scaled configs (`nvfp4`, `mxfp4`, `mxfp8`).** The minimum speedup of fused over unfused across all `336` rows is `1.0021x` (`0` regressions).
- **Fusion pays off most at both ends of the batch spectrum.** At `T=1` decode (`Qwen3-30B-A3B` `nvfp4` `r=16`), eliminating the second kernel launch cuts latency from `24.54 us` to `18.94 us` (`1.2956x`), keeping total LoRA overhead at just `5.7%` over base (`17.92 us`). At `T=8192` prefill, eliminating the global BF16 read-modify-write round trip lifts fusion speedup to **`2.1442x`** on `Qwen3-30B-A3B` `mxfp4` `r=64` (`340.96 us` vs `731.10 us`) and **`2.1415x`** on `Qwen3.5-35B-A3B` `nvfp4` `r=8` (`318.46 us` vs `681.98 us`).
- **Low rank tax across the entire `4x` rank sweep.** Across all `4` models and `7` token counts, the geometric-mean latency overhead of fused LoRA over the base MoE GEMM stays at `1.0648x` (`nvfp4`), `1.0549x` (`mxfp4`), and `1.0406x` (`mxfp8`).
- **Strictly better numerical precision on `336/336` block-scaled rows.** Because `P B_lora^T` accumulates directly into the FP32 Tensor Core accumulator before the single BF16 cast on store, `fused_rel_l2` is strictly lower than `marlin_rel_l2` on **every single one of the `336` block-scaled rows** (`nvfp4`: `0.001644..0.002522` vs `0.002926..0.004915`; `mxfp4`: `0.001606..0.001711` vs `0.002132..0.002416`; `mxfp8`: `0.001590..0.001704` vs `0.002179..0.004282`).

---

## 6. Live End-to-End Multi-LoRA Serving (`Qwen3-30B-A3B-NVFP4`)

Kernel microbenchmarks only matter if they survive CUDA Graph capture, attention, routing, and concurrent multi-tenant adapter scheduling inside a real serving engine. Stage 6 benchmarked live `SGLang` serving on `nvidia/Qwen3-30B-A3B-NVFP4` (`16.91 GB` weights, `128` experts, top-8 routing, `attention_backend=triton`, `cuda_graphs=True` for `bs=[1, 8, 32]`, `lora_backend=triton_v2`, targeting `gate_up_proj` and `down_proj`, `prompt_tokens_approx=256`, `gen_tokens=64`) across `28` live serving points (visualized in the lead figure at the top of this report).

At `B=32` concurrent requests (the primary multi-tenant serving regime), native SM120 CuTeDSL widens its lead over Marlin as concurrent adapters and LoRA rank scale up:

| Serving Config (`B=32`) | SM120 CuTeDSL Decode (`tok/s`) | Marlin Decode (`tok/s`) | Decode Speedup | CuTeDSL ITL p50 (`ms`) | Marlin ITL p50 (`ms`) | CuTeDSL TTFT p50 (`ms`) | Marlin TTFT p50 (`ms`) | CuTeDSL E2E (`tok/s`) | Marlin E2E (`tok/s`) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `no_lora_ceiling` (Stock FlashInfer/TRT-LLM) | `4,931.0` | N/A | baseline | `6.34` | N/A | **`148.05`** | N/A | **`3,677.5`** | N/A |
| `cutedsl_base_nolora_req` (LoRA server, 0 LoRA reqs) | `5,417.3` | N/A | `+9.86%` vs stock | `5.88` | N/A | `213.26` | N/A | `3,498.5` | N/A |
| **`r=16, 1 adapter`** | **`5,591.0`** | `4,010.5` | **`1.394x`** (`+13.38%` stock) | **`5.69`** | `8.05` | **`215.55`** | `270.84` | **`3,554.8`** | `2,647.6` |
| **`r=16, 8 adapters`** | **`5,465.5`** | `3,423.1` | **`1.597x`** (`+10.84%` stock) | **`5.82`** | `9.42` | **`215.83`** | `274.32` | **`3,502.7`** | `2,372.4` |
| **`r=16, 32 adapters`** (`mem_frac=0.9`) | **`4,198.7`** | `3,270.6` | **`1.284x`** | **`7.56`** | `9.58` | **`242.46`** | `292.01` | **`2,834.2`** | `2,254.5` |
| **`r=32, 1 adapter`** | **`5,297.9`** | `3,546.8` | **`1.494x`** (`+7.44%` stock) | **`6.00`** | `9.09` | **`214.81`** | `272.93` | **`3,440.1`** | `2,434.2` |
| **`r=32, 8 adapters`** (`mem_frac=0.88`) | **`4,923.2`** | `3,301.7` | **`1.491x`** (`-0.16%` stock) | **`6.40`** | `9.54` | **`224.74`** | `281.02` | **`3,229.1`** | `2,296.9` |

### Why LoRA-Enabled SM120 CuTeDSL Beats Stock No-LoRA Decode (And Where Stock Still Wins)

A critical reader should immediately ask: how can `sm120_cutedsl_r16_a1` (`5,591.0 tok/s`) and `sm120_cutedsl_r16_a8` (`5,465.5 tok/s`) decode faster than stock `enable_lora=False` (`no_lora_ceiling`, `4,931.0 tok/s`)?

`stage6_e2e.log` and `cutedsl_base_nolora_req` answer this cleanly without hand-waving:

1. **Stock `no_lora_ceiling` runs autotuned FlashInfer/TensorRT-LLM `trtllm::fused_moe` kernels** (`boot=227.5 s` due to `fp4_gemm` + `trtllm::fused_moe::gemm1` autotuning). On `sm_120`, our `cutedsl_base_nolora_req` configuration (sending base-only requests through the `lora_cutedsl` server, `boot=23.3 s`) **already beats stock `no_lora_ceiling` on decode throughput across every batch size**: `237.7` vs `207.7 tok/s` at `B=1` (`+14.44%`), `1,541.7` vs `1,437.5 tok/s` at `B=8` (`+7.25%`), and **`5,417.3` vs `4,931.0 tok/s` at `B=32` (`+9.86%`)**. Because our fused epilogue adds minimal incremental tax on top of that faster SM120 decode kernel, both `1`-adapter (`5,591.0 tok/s`) and `8`-adapter (`5,465.5 tok/s`) rank-16 serving stay above the `4,931.0 tok/s` stock decode ceiling, and even `8` concurrent rank-32 adapters (`4,923.2 tok/s`) match stock no-LoRA decode within `0.16%`. (The small `+3.2%` spread between `sm120_cutedsl_r16_a1` `5,591.0` and `cutedsl_base_nolora_req` `5,417.3` sits within the separate server-boot CUDA Graph dispatch difference between adapted and unadapted graph paths.)
2. **Stock `no_lora_ceiling` still wins prefill TTFT and combined short-output E2E tok/s.** On the `256`-token prompt, stock `no_lora_ceiling` achieves `148.05 ms` TTFT p50 at `B=32` (`80.02 ms` at `B=8`, `40.87 ms` at `B=1`), versus `213.26 ms` for `cutedsl_base_nolora_req` and `215.55 ms` for `sm120_cutedsl_r16_a1`. Because each request generates only `64` tokens, that `65 ms` prefill advantage gives stock `no_lora_ceiling` the highest combined `e2e_tok_s` (`3,677.5` vs `3,554.8` at `r=16, 1 adapter` and `3,502.7` at `r=16, 8 adapters`). On longer generation lengths (`256+` output tokens), the `5.69 ms` vs `6.34 ms` ITL advantage dominates total wall time.
3. **Marlin wins prefill TTFT at `B=1` and `B=8`, then loses TTFT and decode at `B=32`.** At `B=1` (`r=16, 1 adapter`), Marlin TTFT is `61.53 ms` vs CuTeDSL `70.08 ms` (decode ties at `227.6` vs `227.9 tok/s`, `4.40 ms` ITL). At `B=8`, Marlin TTFT is `126.93 ms` vs `142.42 ms` (`r=16, 1 adapter`) and `129.93 ms` vs `145.06 ms` (`r=16, 8 adapters`), while CuTeDSL already wins decode across every `B=8` configuration (`1,683.7` vs `1,600.8` at `r16_a1`, `1,568.4` vs `1,359.2` at `r16_a8` `1.154x`, `1,631.8` vs `1,399.9` at `r32_a1` `1.166x`, `1,429.1` vs `1,287.5` at `r32_a8` `1.110x`). At `B=32`, CuTeDSL wins **both** prefill TTFT (`215.55` vs `270.84 ms`, `20.4%` lower) and decode throughput (`1.284x` to `1.597x`).
4. **High-adapter-pool memory note (`r16_a32` and `r32_a8`).** Holding `32` rank-16 or `8` rank-32 per-expert MoE adapter pools in VRAM alongside KV cache exceeded default `mem_fraction_static` (`rc=-9` OOM for both CuTeDSL and Marlin equally). Setting `mem_fraction_static=0.9` for `r16_a32` (`87.32 GB` CuTeDSL vs `87.26 GB` Marlin) and `mem_fraction_static=0.88` for `r32_a8` (`85.54 GB` vs `85.45 GB`) ran both backends cleanly at matched VRAM footprint.

<details>
<summary>Complete Stage 6 live E2E serving table across B=1, B=8, and B=32 (all 28 points, verbatim from e2e_bench.json)</summary>

| Config | Backend | Rank / Adapters | `B` | TTFT p50 (`ms`) | ITL p50 (`ms`) | Decode (`tok/s`) | E2E (`tok/s`) | Peak VRAM (`GB`) | Boot (`s`) |
| :--- | :--- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `no_lora_ceiling` | `no_lora` | `0 / 0` | `1` | `40.87` | `4.83` | `207.7` | `185.9` | `54.66` | `227.5` |
| `cutedsl_base_nolora_req` | `lora_cutedsl` | `16 / 1 (base req)` | `1` | `68.65` | `4.22` | `237.7` | `191.8` | `54.40` | `23.3` |
| `sm120_cutedsl_r16_a1` | `lora_cutedsl` | `16 / 1` | `1` | `70.08` | `4.40` | `227.9` | `184.7` | `54.37` | `23.2` |
| `marlin_r16_a1` | `lora_marlin` | `16 / 1` | `1` | `61.53` | `4.40` | `227.6` | `189.2` | `54.35` | `46.2` |
| `sm120_cutedsl_r32_a1` | `lora_cutedsl` | `32 / 1` | `1` | `70.16` | `4.41` | `227.4` | `184.3` | `49.69` | `24.8` |
| `marlin_r32_a1` | `lora_marlin` | `32 / 1` | `1` | `61.30` | `4.42` | `226.8` | `188.7` | `49.62` | `17.3` |
| `no_lora_ceiling` | `no_lora` | `0 / 0` | `8` | `80.02` | `5.59` | `1,437.5` | `1,188.9` | `54.66` | `227.5` |
| `cutedsl_base_nolora_req` | `lora_cutedsl` | `16 / 1 (base req)` | `8` | `140.57` | `5.23` | `1,541.7` | `1,095.3` | `54.40` | `23.3` |
| `sm120_cutedsl_r16_a1` | `lora_cutedsl` | `16 / 1` | `8` | `142.42` | `4.76` | `1,683.7` | `1,159.0` | `54.37` | `23.2` |
| `marlin_r16_a1` | `lora_marlin` | `16 / 1` | `8` | `126.93` | `4.95` | `1,600.8` | `1,159.0` | `54.35` | `46.2` |
| `sm120_cutedsl_r16_a8` | `lora_cutedsl` | `16 / 8` | `8` | `145.06` | `5.11` | `1,568.4` | `1,097.7` | `44.90` | `26.5` |
| `marlin_r16_a8` | `lora_marlin` | `16 / 8` | `8` | `129.93` | `5.86` | `1,359.2` | `1,022.5` | `44.83` | `18.2` |
| `sm120_cutedsl_r32_a1` | `lora_cutedsl` | `32 / 1` | `8` | `141.91` | `4.90` | `1,631.8` | `1,135.8` | `49.69` | `24.8` |
| `marlin_r32_a1` | `lora_marlin` | `32 / 1` | `8` | `124.54` | `5.68` | `1,399.9` | `1,056.6` | `49.62` | `17.3` |
| `sm120_cutedsl_r32_a8` | `lora_cutedsl` | `32 / 8` | `8` | `146.36` | `5.60` | `1,429.1` | `1,026.0` | `85.54` | `26.6` |
| `marlin_r32_a8` | `lora_marlin` | `32 / 8` | `8` | `129.72` | `6.18` | `1,287.5` | `982.4` | `85.45` | `19.9` |
| `no_lora_ceiling` | `no_lora` | `0 / 0` | `32` | `148.05` | `6.34` | `4,931.0` | `3,677.5` | `54.66` | `227.5` |
| `cutedsl_base_nolora_req` | `lora_cutedsl` | `16 / 1 (base req)` | `32` | `213.26` | `5.88` | `5,417.3` | `3,498.5` | `54.40` | `23.3` |
| `sm120_cutedsl_r16_a1` | `lora_cutedsl` | `16 / 1` | `32` | `215.55` | `5.69` | `5,591.0` | `3,554.8` | `54.37` | `23.2` |
| `marlin_r16_a1` | `lora_marlin` | `16 / 1` | `32` | `270.84` | `8.05` | `4,010.5` | `2,647.6` | `54.35` | `46.2` |
| `sm120_cutedsl_r16_a8` | `lora_cutedsl` | `16 / 8` | `32` | `215.83` | `5.82` | `5,465.5` | `3,502.7` | `44.90` | `26.5` |
| `marlin_r16_a8` | `lora_marlin` | `16 / 8` | `32` | `274.32` | `9.42` | `3,423.1` | `2,372.4` | `44.83` | `18.2` |
| `sm120_cutedsl_r16_a32` | `lora_cutedsl` | `16 / 32` | `32` | `242.46` | `7.56` | `4,198.7` | `2,834.2` | `87.32` | `32.6` |
| `marlin_r16_a32` | `lora_marlin` | `16 / 32` | `32` | `292.01` | `9.58` | `3,270.6` | `2,254.5` | `87.26` | `22.7` |
| `sm120_cutedsl_r32_a1` | `lora_cutedsl` | `32 / 1` | `32` | `214.81` | `6.00` | `5,297.9` | `3,440.1` | `49.69` | `24.8` |
| `marlin_r32_a1` | `lora_marlin` | `32 / 1` | `32` | `272.93` | `9.09` | `3,546.8` | `2,434.2` | `49.62` | `17.3` |
| `sm120_cutedsl_r32_a8` | `lora_cutedsl` | `32 / 8` | `32` | `224.74` | `6.40` | `4,923.2` | `3,229.1` | `85.54` | `26.6` |
| `marlin_r32_a8` | `lora_marlin` | `32 / 8` | `32` | `281.02` | `9.54` | `3,301.7` | `2,296.9` | `85.45` | `19.9` |

</details>

---

## 7. Memory Safety, Sanitizer Audit, and 298-Test Verification

As we established in Report No. 2, numerical accuracy checks alone cannot catch shared-memory races or out-of-bounds TMA accesses in warp-specialized GPU kernels. Every SM120 kernel passed a four-stage verification gauntlet on physical Blackwell silicon before any benchmark number was accepted:

| Verification Gate | Scope | Outcome | Transparent Diagnostic Notes |
| :--- | :--- | :--- | :--- |
| **Stage 1: Functional Smoke** | `24` configs (`15` block-scaled `nvfp4`/`mxfp4`/`mxfp8` + static/pertok/4over6/empty-slots/6-slot wrap/no-LoRA, `6` FP8/FP8-rowwise, `3` BF16) | **`24 / 24` passed** | `rel_l2 = 0.001651..0.001758` across all `24` cases (`stage1_smoke.log`) |
| **Stage 2: `compute-sanitizer --tool memcheck`** | Full kernel suite under device memory checking | **`0` device errors** | `--report-api-errors no` (`stage2_memcheck_clean.log`) reports `0 errors`. Raw `memcheck` (`stage2_memcheck.log`) records `43` host-side `CUDA_ERROR_INVALID_VALUE` returns from `cuGetProcAddress_v2` inside `cuda.bindings` (`hardware_info.py:37` capability probing), `0` device faults. |
| **Stage 2: `compute-sanitizer --tool initcheck`** | Uninitialized device global/shared memory checks | **`0` errors** | Clean pass across all kernels (`stage2_initcheck.log`) |
| **Stage 2: `compute-sanitizer --tool synccheck`** | Warp-barrier and CTA synchronization hazards | **`0` errors** | Confirms deadlock-free barrier protocol after removing `setmaxregister` (`stage2_synccheck.log`) |
| **Stage 2: `compute-sanitizer --tool racecheck`** | Shared-memory RAW/WAR/WAW race detection | **`0` SM120 kernel hazards** | `stage2_racecheck.log` flags `3` hazards (`2,048` each) strictly inside PyTorch's `at::native::reduce_kernel<...MaxNanFunctor<float>>` invoked by the test quantizer; `0` hazards inside SM120 CuTeDSL kernels. |
| **Stage 3: Full MoE-LoRA `pytest` Suite** | `20` test modules covering static SM120 layouts (`116` tests), provider numerics, CUDA-graph masked capacity, routing, and fused dispatch | **`298` passed, `1` skipped, `20` subtests passed** (`152.16 s`) | The `1` skipped case is `test_fp8_marlin_block_sizes_replay[fp8-13-16-only_on0]` (`stage3_pytest.log`). |

---

## 8. SGLang Integration, Scope Boundaries, and Reproducibility

The kernel family (`kernel_sm120_blockscaled.py`, `kernel_sm120_fp8.py`, `kernel_sm120_bf16.py`) integrates cleanly into `SGLang`'s MoE-LoRA provider and dispatch architecture (`sglang/kernels/ops/lora/moe/cutedsl/`), exposing both `CuteDslNvFp4MaskedProvider` (`expert_major`, CUDA-graph captured decode) and `CuteDslNvFp4ContiguousProvider` (`route_major`, dynamic tile-width prefill) alongside MXFP4, MXFP8, FP8, and BF16 support.

### Scope Boundaries & Next Engineering Targets

1. **Native fused FP8 LoRA epilogue.** Today `nvfp4`, `mxfp4`, and `mxfp8` fuse LoRA `B` directly into the FP32 accumulator (`0/336` unfused regressions), while `fp8` runs our native SM120 CuTeDSL FP8 base GEMM plus an unfused LoRA pass (`fused_lora_median_us: null`). Extending the fused epilogue into `GroupedGemmKernelSm120Fp8` should close the remaining `Qwen3.5-35B-A3B` `T=512` `fp8` gap (`300.51` vs `284.64 us`).
2. **Low-batch (`B=1` / `B=8`) prefill TTFT gap.** While SM120 CuTeDSL cuts prefill TTFT by `20.4%` vs Marlin at `B=32` (`215.55` vs `270.84 ms`), narrowing the `8.5 ms` (`B=1`) and `15.5 ms` (`B=8`) prefill launch/staging gap against Marlin and the `65 ms` gap against stock `trtllm::fused_moe` at `B=32` is the clearest remaining end-to-end target for short-output workloads.
3. **Cross-architecture portability.** All kernels in this study target `sm_120a` explicitly (`NVIDIA RTX PRO 6000 Blackwell Server Edition` and RTX 50-series Blackwell workstation silicon); datacenter `sm_100` (`B200`/`GB200`) continues to use `tcgen05` UMMA and `TMEM` schedules where `228 KB` SMEM is available.

### Reproducibility Checklist

All raw artifacts referenced in this report (`microbench.json`, `e2e_bench.json`, `roofline_spills.txt`, `remote_gpu_fixes.patch`, `stage1_smoke.log`, `stage2_{memcheck,memcheck_clean,initcheck,synccheck,racecheck}.log`, `stage3_pytest.log`, `stage5_bench.log`, `stage6_smoke.log`, `stage6_e2e.log`) were captured directly on a single `NVIDIA RTX PRO 6000 Blackwell Server Edition` (`sm_120`, `188` SMs, `96 GB` GDDR7) running CuTeDSL `4.9`, Triton `3.9`, and `SGLang` (`sgl-kernel 0.3.21`). Every microbenchmark timing reports L2-flushed median latency; every live E2E serving metric reports median across measured rounds with `cuda_graphs=True` and `attention_backend=triton`.
