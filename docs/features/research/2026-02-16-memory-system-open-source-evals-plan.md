---
date: '2026-02-16T10:59:11Z'
researcher: codex
git_commit: 485dfcfb4ea48ad76ed8e694b0ef8b37c232fcfc
branch: main
repository: gcards
topic: 'Plan: Evaluating Memory System with Open-Source Evals'
tags:
  [research, memory, evaluation, agents, long-horizon, benchmarks]
status: complete
last_updated: '2026-02-16'
last_updated_by: codex
---

# Plan: Evaluate Our Memory System Against Open-Source Benchmarks

**Date**: 2026-02-16T10:59:11Z
**Researcher**: codex
**Git Commit**: 485dfcf
**Branch**: main
**Repository**: gcards

## Research Question

How should we evaluate our current memory system against open-source benchmarks in
a way that is:

1. scientifically credible,
2. reproducible in CI/local environments,
3. useful for product-level long-horizon agents,
4. extensible to outside-the-box domains (including macro/GDP tasks)?

## Executive Recommendation

Adopt a **three-track evaluation strategy** with a shared harness:

1. **Memory-first track (start here)**: LoCoMo -> LongMemEval ->
   MemoryAgentBench.
2. **Long-horizon agent track**: SWE-bench Verified + Terminal-Bench first,
   then WebArena/OSWorld.
3. **GDP/macro track**: bootstrap with EconWebArena and add a custom
   FRED/ALFRED GDP memory benchmark for revision-aware longitudinal reasoning.

This gives us a progression from controlled memory QA to realistic agentic
execution and finally domain-specific long-horizon tasks.

## Why This Portfolio (and Why Start with LoCoMo)

The memory evaluation landscape is fragmented:

- Some benchmarks test **static recall** (good signal, weak realism).
- Some test **agent behavior with memory** (realistic, noisier).
- Some test **general long-horizon capability** where memory is one component.

The best first step is what you referred to as "low-code mode," likely
**LoCoMo** (long conversational memory benchmark). It is older and not the
last word on memory quality, but it remains a strong controlled starting point
because it isolates memory retrieval and temporal grounding better than many
broad agent benchmarks.

## Key Benchmark Findings from Research

### 1. LoCoMo (Long Conversational Memory Benchmark)

- Source provides **multi-session dialogue-based memory tasks** with temporal
  and multi-hop reasoning pressure.
- Includes baseline comparisons and retrieval settings that make it suitable as
  a first regression benchmark for memory stacks.
- Practical use: ideal for measuring if memory subsystem changes improve real
  recall quality before full agent testing.

### 2. LongMemEval

- Designed for **long-context memory retrieval and response correctness** under
  increasing context/memory pressure.
- Open repo includes runnable scripts and split handling.
- Practical use: catches failures where memory retrieval appears strong on short
  episodes but degrades as history length and distractors increase.

### 3. MemoryAgentBench

- Explicitly focuses on **memory as an agent capability**, not just QA recall.
- Includes synthetic and realistic tasks across domains and supports
  memory/no-memory style comparisons.
- Practical use: best direct bridge between memory subsystem quality and agent
  task outcomes.

### 4. memorybench

- A framework wrapping multiple memory-related tasks (including memory,
  long-context retrieval, and related benchmarks) with a consistent interface.
- Practical use: rapid benchmark bring-up and smoke testing when we want to
  compare many datasets quickly.

### 5. Long-Horizon Agent Benchmarks (non-memory-specific but critical)

- **SWE-bench Verified**: code repair tasks on real GitHub issues.
- **Terminal-Bench**: terminal tool-use tasks with scoring harness.
- **WebArena / VisualWebArena / OSWorld**: interactive web/GUI workflows where
  memory and planning degrade over long horizons.
- Practical use: memory must prove value in hard environments where retrieval is
  only one piece of successful trajectories.

### 6. GDP / Macro Outside-the-Box Options

- **EconWebArena** introduces economics-focused web-agent tasks.
- **FRED/ALFRED/BEA APIs** allow us to create a custom longitudinal GDP memory
  eval around data revisions, release cadence, and temporal consistency.
- Practical use: highly practical long-horizon memory benchmark with objective
  answers and real-world drift.

## Proposed Integration Architecture

Create a shared harness under a new top-level `evals/` workspace:

```text
evals/
  runner/
    run-suite.ts                # suite orchestrator (single entrypoint)
    run-benchmark.ts            # one benchmark + one config
    score.ts                    # normalize metrics and aggregate
  adapters/
    memory-system-adapter.ts    # maps benchmark calls -> our memory APIs
    model-adapter.ts            # model/router wrapper
  benchmarks/
    locomo/
      prepare.ts
      run.ts
      score.ts
    longmemeval/
      prepare.ts
      run.ts
      score.ts
    memoryagentbench/
      prepare.ts
      run.ts
      score.ts
    swebench_verified/
      run.ts
      score.ts
    terminal_bench/
      run.ts
      score.ts
    econ_gdp/
      build-dataset.ts
      run.ts
      score.ts
  schemas/
    eval-trace.schema.json
    eval-result.schema.json
  configs/
    suites/
      memory-smoke.yaml
      memory-regression.yaml
      long-horizon.yaml
      gdp-longitudinal.yaml
  reports/
    latest/
```

### Core Interfaces

Define explicit interfaces so all benchmarks call memory the same way:

- `MemoryWrite`: `store(event, metadata)`
- `MemoryRecall`: `retrieve(query, topK, filters)`
- `MemoryUpdate`: `summarize(window)` or `consolidate(session)`
- `MemoryDelete`: optional, for retention tests
- `TraceEvent`: timestamped event for exact replay

This lets us test memory strategies independently of any one benchmark format.

### Required Instrumentation (Non-Negotiable)

Store per-turn JSONL traces for every run:

- prompt/context sent to model,
- memory retrieval candidates (ids, scores, token counts),
- selected memories included in final prompt,
- model answer/action,
- ground-truth or verifier score,
- cost and latency.

Without this, failures cannot be diagnosed reliably.

## Evaluation Matrix (What to Compare)

For every benchmark, run these memory configurations:

1. `C0_no_memory`: no retrieval, no summarization.
2. `C1_short_window`: fixed recent context only.
3. `C2_vector_retrieval`: semantic retrieval store.
4. `C3_hybrid_memory`: vector + episodic summaries + recency prior.
5. `C4_hybrid_plus_verifier`: C3 + retrieval quality checker/reranker.

Optional extra axis:

- retention policy (`infinite`, `ttl`, `importance-based`).

### Model Control

- Keep model fixed for memory ablations.
- Then run cross-model validation on 1-2 additional models.
- Use fixed seeds where supported and multiple runs where stochastic variance is
  high.

## Detailed Plan: Running Each Evaluation

## A) LoCoMo (Phase 1, Week 1)

### Why

Best controlled entry point for conversational long-term memory.

### Integration Steps

1. Add `benchmarks/locomo/prepare.ts` to ingest LoCoMo dataset and convert each
   conversation into ordered events.
2. Build `locomo/run.ts` that replays events incrementally into our memory
   system and issues benchmark queries at task checkpoints.
3. Normalize outputs into common schema:
   - exact match / F1 (if benchmark uses text QA scoring),
   - retrieval hit@k,
   - temporal consistency score,
   - latency and token cost.
4. Add smoke suite with 25 samples, full suite with full dataset split.

### How to Run (Proposed)

```bash
pnpm eval:prepare locomo
pnpm eval:run locomo --config evals/configs/suites/memory-smoke.yaml
pnpm eval:run locomo --config evals/configs/suites/memory-regression.yaml
pnpm eval:report locomo --run <run_id>
```

### Pass/Fail Gate

- `C3_hybrid_memory` must beat `C1_short_window` on retrieval hit@k and final
  answer quality by pre-defined minimum deltas.

### Risks

- Static QA can overstate practical value.
- Mitigation: promote only if it also improves MemoryAgentBench.

## B) LongMemEval (Phase 1, Week 2)

### Why

Stress-tests long-context retrieval where distractors and context length break
naive memory setups.

### Integration Steps

1. Vendor LongMemEval data prep scripts under `benchmarks/longmemeval` or pin
   as external dependency.
2. Implement adapter that maps benchmark prompt/history objects to our
   read/write APIs.
3. Track degradation curves by context length bins.

### Upstream Commands (from benchmark repo)

```bash
pip install -r requirements.txt

DATA_PATH="/path/to/LongMemEval_s" python run_longeval.py \
  --model_name_or_path <model_name> \
  --test_file "$DATA_PATH" \
  --output_dir "path/to/output"
```

### In-Repo Standardized Run

```bash
pnpm eval:prepare longmemeval
pnpm eval:run longmemeval --config evals/configs/suites/memory-regression.yaml
pnpm eval:report longmemeval --run <run_id>
```

### Pass/Fail Gate

- Memory configuration must retain acceptable accuracy when history length moves
  from short to long bins.
- Define max tolerated drop threshold before release.

## C) MemoryAgentBench (Phase 2, Week 3)

### Why

Directly evaluates memory within agentic tasks, not only recall QA.

### Integration Steps

1. Add `memoryagentbench/run.ts` wrapper to call benchmark tasks through our
   agent runner.
2. Map memory writes on each tool/action step; retrieval before each decision.
3. Persist full action traces and memory retrieval traces.
4. Score task success plus memory quality diagnostics.

### Upstream Commands (from benchmark repo)

```bash
conda create --name memoryagentbench python=3.10
conda activate memoryagentbench
pip install -r requirements.txt

python run_eval.py \
  --model_name gpt-4o-mini \
  --run_name example_run \
  --exp_name example_test \
  --task all \
  --eval_mode score
```

### In-Repo Standardized Run

```bash
pnpm eval:prepare memoryagentbench
pnpm eval:run memoryagentbench --config evals/configs/suites/memory-regression.yaml
pnpm eval:report memoryagentbench --run <run_id>
```

### Pass/Fail Gate

- Task success improvement over `C0_no_memory` and `C1_short_window`.
- Retrieval precision floor (to prevent over-retrieval that harms decisions).

## D) memorybench (Phase 2, Optional Acceleration)

### Why

Fast way to execute multiple memory-related benchmark families with one
framework.

### Integration Steps

1. Use memorybench as supplemental runner to compare broad coverage quickly.
2. Keep it as secondary signal; primary gates remain LoCoMo + LongMemEval +
   MemoryAgentBench.

### Upstream Quickstart (from repo)

```bash
git clone https://github.com/memary/memorybench
cd memorybench
uv sync
```

### In-Repo Use

- Either call as external job and import JSON outputs, or wrap with
  `benchmarks/memorybench/run.ts` and normalize scores.

## E) SWE-bench Verified (Phase 3, Long-Horizon Coding)

### Why

Real-world coding tasks with high signal for long-horizon reasoning and
state-tracking.

### Integration Steps

1. Add a coding-agent runner with memory toggles (`C0..C4`).
2. Run fixed subset first (50-100 tasks), then larger slices.
3. Compare solve rate, patch validity, and regression rate.

### Upstream Harness (indicative)

SWE-bench includes a Python harness for running predictions and grading against
instances (including Verified split).

### In-Repo Standardized Run

```bash
pnpm eval:run swebench_verified --subset 100 --config evals/configs/suites/long-horizon.yaml
pnpm eval:report swebench_verified --run <run_id>
```

### Pass/Fail Gate

- Memory-enabled agent improves solve rate with non-increasing regression rate.

## F) Terminal-Bench (Phase 3, Tool-Use Horizon)

### Why

Tests real terminal workflows where memory of prior state and actions matters.

### Integration Steps

1. Integrate terminal-bench runner as external benchmark target.
2. Record command/action-level memory retrieval utility.
3. Analyze error classes: forgotten constraints, repeated failed actions,
   stale-plan execution.

### Upstream Commands (from repo)

```bash
uv run tb run --agent <agent-name> --dataset general --n-concurrent-trials 8
uv run tb grade --run-id <run_id>
```

### In-Repo Standardized Run

```bash
pnpm eval:run terminal_bench --config evals/configs/suites/long-horizon.yaml
pnpm eval:report terminal_bench --run <run_id>
```

## G) WebArena / OSWorld / VisualWebArena (Phase 4)

### Why

These environments evaluate long-horizon interactive behavior where memory,
planning, and tool grounding interact.

### Integration Steps

1. Use reduced task subsets first due environment complexity.
2. Add checkpoints every N steps with memory snapshots.
3. Score both final success and trajectory efficiency.

### In-Repo Standardized Run

```bash
pnpm eval:run webarena --subset mini --config evals/configs/suites/long-horizon.yaml
pnpm eval:run osworld --subset mini --config evals/configs/suites/long-horizon.yaml
pnpm eval:report webarena --run <run_id>
pnpm eval:report osworld --run <run_id>
```

## H) GDP Longitudinal Memory Track (Outside-the-Box)

### Why

GDP/revision tasks force agents to remember:

- prior releases,
- revised historical values,
- source provenance,
- temporal consistency in explanations.

This is an excellent stress test for durable memory and non-hallucinatory
reasoning.

### Two-Stage Plan

### Stage 1: Use Existing Econ Agent Benchmark

- Pilot on EconWebArena tasks to validate economics-domain long-horizon utility.

### Stage 2: Build Custom GDP Memory Benchmark

Build `benchmarks/econ_gdp/` using official macro data APIs:

1. Pull GDP series from FRED (and vintages from ALFRED).
2. Add BEA release metadata and definitions.
3. Create episodes that span multiple release dates:
   - agent gets month-by-month updates,
   - must answer questions requiring memory of old vs revised values,
   - must cite source and vintage date.
4. Score with deterministic numeric checks:
   - value correctness,
   - revision awareness,
   - temporal consistency,
   - citation accuracy.

### Example GDP Task Types

1. "What was the latest annualized real GDP growth estimate for Q2, and how did
   it change from the prior vintage?"
2. "List all revisions to last year's Q4 release and explain likely causes using
   BEA notes."
3. "Given the last 6 releases, detect whether the prior trend claim still holds
   after revisions."

### In-Repo Standardized Run

```bash
pnpm eval:prepare econ_gdp
pnpm eval:run econ_gdp --config evals/configs/suites/gdp-longitudinal.yaml
pnpm eval:report econ_gdp --run <run_id>
```

## Scoring and Reporting Standard

Normalize all benchmark outputs into one schema:

- `task_success_rate`
- `answer_quality` (exact/F1 or benchmark-native)
- `memory_retrieval_precision`
- `memory_retrieval_recall`
- `hallucination_rate`
- `latency_p50`, `latency_p95`
- `cost_per_task_usd`

Aggregate views:

1. by benchmark,
2. by memory configuration (`C0..C4`),
3. by task length/complexity bucket.

## Release Gates (Recommended)

Before shipping memory changes:

1. Must pass LoCoMo and LongMemEval thresholds.
2. Must not regress MemoryAgentBench task success.
3. Must not increase hallucination rate above guardrail in long-horizon suites.
4. For GDP track, must pass numeric and citation consistency floors.

## Rollout Timeline (6 Weeks)

### Week 1

- Build shared runner + schema + trace logging.
- Integrate LoCoMo smoke + full runs.

### Week 2

- Integrate LongMemEval.
- Add degradation-by-context reporting.

### Week 3

- Integrate MemoryAgentBench.
- Set first release gates.

### Week 4

- Add SWE-bench Verified subset + Terminal-Bench pilot.

### Week 5

- Add WebArena/OSWorld mini subsets.

### Week 6

- Add EconWebArena pilot + custom GDP benchmark scaffold.

## Cost and Runtime Strategy

- Start every benchmark with **smoke subsets**.
- Promote to full runs only for candidate memory changes.
- Cache retrieval/index artifacts where allowed.
- Use nightly full suites, per-PR smoke suites.

## Risks and Mitigations

1. Benchmark overfitting
   - Mitigation: multi-benchmark gating and hidden holdout subsets.
2. Tooling instability in environment-heavy suites
   - Mitigation: start with pinned Docker images and mini subsets.
3. Metric mismatch across suites
   - Mitigation: benchmark-native scores + normalized meta-metrics.
4. High cost
   - Mitigation: smoke-first policy + strict promotion rules.

## Concrete Next Steps in This Repo

1. Create `evals/` structure and shared result schema.
2. Implement memory adapter and trace logger.
3. Integrate LoCoMo runner first.
4. Add LongMemEval and MemoryAgentBench runners.
5. Add `pnpm` scripts:
   - `eval:prepare`
   - `eval:run`
   - `eval:report`
6. Add CI workflows:
   - PR: memory-smoke suite,
   - Nightly: memory-regression + long-horizon subset.

## Source Links

### Memory Benchmarks

- LoCoMo dataset: <https://huggingface.co/datasets/akjindal53244/Locomo_10>
- LoCoMo paper (ACL Anthology):
  <https://aclanthology.org/2024.acl-long.747/>
- LongMemEval repo: <https://github.com/xiaowu0162/LongMemEval>
- LongMemEval paper (ICLR submission page):
  <https://openreview.net/forum?id=13L4B1V6qI>
- MemoryAgentBench repo: <https://github.com/HumainLab/MemoryAgentBench>
- MemoryAgentBench paper (ICLR 2026 submission):
  <https://openreview.net/forum?id=j5L8aXNxqa>
- memorybench repo: <https://github.com/memary/memorybench>

### Long-Horizon Agent Benchmarks

- SWE-bench: <https://github.com/SWE-bench/SWE-bench>
- Terminal-Bench: <https://github.com/laude-institute/terminal-bench>
- WebArena: <https://github.com/web-arena-x/webarena>
- VisualWebArena: <https://github.com/web-arena-x/visualwebarena>
- OSWorld: <https://github.com/xlang-ai/OSWorld>
- AgentBench: <https://github.com/THUDM/AgentBench>
- TheAgentCompany: <https://github.com/TheAgentCompany/TheAgentCompany>
- GAIA benchmark dataset: <https://huggingface.co/datasets/gaia-benchmark/GAIA>
- GAIA paper: <https://arxiv.org/abs/2311.12983>

### Memory/Agent Design Papers (for architecture choices)

- MemGPT: <https://arxiv.org/abs/2310.08560>
- Generative Agents: <https://arxiv.org/abs/2304.03442>
- HippoRAG: <https://arxiv.org/abs/2405.14831>

### GDP/Macro Data Sources

- FRED API docs: <https://fred.stlouisfed.org/docs/api/fred/>
- ALFRED API docs: <https://fred.stlouisfed.org/docs/api/alfred/>
- BEA API docs: <https://apps.bea.gov/API/docs/index.htm>
- EconWebArena paper: <https://arxiv.org/abs/2506.08136>

