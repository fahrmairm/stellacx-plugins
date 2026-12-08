# Hypotheses, experiments and metrics (concepts)

### Hypotheses, Experiments and Metrics

This reference explains the concepts. The step-by-step procedure (register, open the window, record readings, decide) is the `verified-improvement-loop` skill; the tool calls are in the `stella-mcp` skill. Experiments sit in the funnel without a new entity: complexity is a first-class cost, and every new concept must earn its place.

**Three kinds of things, three homes:**
- **Claims** live in the funnel. Insights claim something about the customer (observation or hypothesis). Opportunities claim a problem is worth solving now. Solutions claim a change will move the outcome. Each layer has its own method (evidence, "How might we", DVF).
- **Tests** live in experiments. An experiment is not a claim and not an insight type. It is the procedure that turns a claim into evidence: one hypothesis, one primary metric, a baseline, a target, a kill threshold, guardrails and a decide-by date, then a result and a verdict.
- **Metric definitions** live once, with goals and key results (the outcome; `outcome` key results are lagging, `process` key results are leading) and with Metrics (the measured series). Experiments reference them; they never redefine them. This follows Goal-Question-Metric: the goal says why, the hypothesis is the question, the metric answers it.

**Where an experiment lives:** a typed, pre-registered `results.experiment` block on the task that runs the test. That task is linked (its linked object) to the `theory` insight or the solution it tests. A task is the unit of execution: it either implements a solution or runs an experiment.

**Rules:**
1. **Pre-register before work starts:** hypothesis ("If we <change>, <metric> moves from <baseline> to <target>, because <reason>"), primary metric (reference a key result or Metric), baseline (value, window, source), target, kill threshold, guardrails, window (`window.length_days`, default 7 days). Stella stamps `registered_at` with its own clock the first time the block is complete. Registration is not edited afterwards; corrections made before the change goes live are added as dated `amendments` with a reason.
2. **Every experiment needs guardrails.** At least one guardrail metric with a baseline and a tolerance: things the change must not make worse (for example page speed, error rate outside the change, test pass rate). These metric guardrails are unrelated to an agent profile's guardrails (`guardrails_prompt` in `update_agent_profile`), which screen what a Stella agent may do with its tools. An improvement in one place may not buy a regression elsewhere beyond the tolerance.
3. **Verdict** is one of `supported`, `refuted`, `inconclusive`, `guardrail_breach`. An improvement counts only if the primary metric reaches the target AND every guardrail stays within tolerance.
4. **The verdict is written back as evidence** on the hypothesis insight: positive relevance if supported, negative if refuted (evidence relevance runs -10 to +10, so it can refute). If the verdict changes what gets built, record a Decision.
5. **Ceremony budget:** registering an experiment must fit in one or two calls from the tool you are already in. If the correct way costs more than a shortcut, log a friction instead of skipping silently.

**Three kinds, one decision rule.** Not everything that follows a deploy is an experiment. Decide in this order:
1. Does it measure anything against a threshold? No: **kind 3, post-deploy follow-up** (cleanup, prod smoke check, data backfill). Prefer a migration if it is data or schema; otherwise a normal task whose predecessor is the change task and that starts when the predecessor is Online ("Task done when = Online" repo setting or a per-task trigger). No `results.experiment`, no verdict.
2. Can **one revert** undo the change, and does the metric give a reading **within 7 days**? Yes: **kind 1, technical experiment** (p95 latency, deploy downtime, 5xx rate). One task implements and verifies; `results.experiment` (`kind: "technical"`) lives on that implementation task; the implementing agent decides by the pre-registered rule. The window is the task's **done-check**, sized by its estimate (below): at most 1 day for XS and S, 3 days for M.
3. Otherwise (several tasks, noisy or partly qualitative metric, weeks of data): **kind 2, product experiment** (conversion, activation, retention). Its own experiment task (`kind: "product"`) waits on the implementation tasks as predecessors, which close normally. It is `measuring` once they are Online, the agent posts readings and the **decision-maker** (the person who owns the outcome) writes the verdict.

Testing in production is allowed for kind 1 if metric, baseline, success, kill and guardrails are registered **before merge**.

**A task is not a hypothesis: done-check sized by the estimate.** Short verifications on a task are fine, the smaller the task the shorter. Anything that needs a week or a month is a real experiment, and an experiment confirms or refutes a hypothesis. A task that blocks its successors for a 14-day window is the failure this rule prevents.

| Estimate | Done-check after Online, at most |
|---|---|
| XS | 1 h (health/online + a smoke test or one tool call) |
| S | 24 h (first real use or one reading, error log clean) |
| M | 72 h (a few readings, guardrails unchanged) |
| L | split first (`split_task`); each child gets its own XS-M check |
| none | as S |

Windows are whole days (`window.length_days`), so XS and S register `length_days: 1`, M at most `3`.

**At window end a done-check verifies itself:** with at least one reading in the window, none at or past the kill line, no broken guardrail and, where metrics are bound, no computed verdict `killed` or `needs_decision`, Stella records `verified` (verdict `supported`, learning "Verified automatically at window end …") and closes the task; nobody is asked and no agent is woken. A window without any reading asks too: verified has to mean measured, so record a reading (`experiment_record_reading`) before the window ends. Any signal asks as before: a person gets the window-end decision, an agent a wake to decide. Set `"auto_verify": false` on the block to always decide yourself. Product experiments (`kind: "product"`, experiment tasks) always go to their decider.

**Bound metrics: Stella reads it.** When the primary metric and every non-optional guardrail of a done-check are bound to project metrics (`metric_slug`) and the `experiment-review` flag is on, no agent is woken to verify it: Stella takes a `computed` reading from the metric values at each daily check time and at window end, reverts at once (verdict `refuted`) when the verdict is `killed` while the window is open, closes the task when the final verdict is `verified`, and otherwise asks the decider at window end. Data older than 48 h never verifies. Bind the metrics when you register a done-check whose numbers Stella already has (CI and deploy health metrics exist for every repo connector).

**A hypothesis lives on an insight or a solution, and its experiment gets its own task.** Anything that needs **7 days or more**, or adoption, behaviour or KPI movement:
1. Create a `theory` insight with the hypothesis (or use the solution it tests).
2. Create an **"Experiment: <short hypothesis>"** task linked to it (its linked object), with the full registration in `results.experiment` and `kind: "product"`.
3. The implementation tasks may be its **predecessors**. The experiment task is **never a predecessor** of anything: its successors would stay Blocked for the whole window.
4. A passive experiment task opens its window with `experiment_start_window` once the change is live.

Stella **nudges, never refuses**: `create_task`, `update_task` and `experiment_start_window` return `warnings` (the call still succeeds) when a task-level window exceeds the cap of the task's estimate, when an implementation task (quickfix / implement / implement_solution) registers `kind: "product"`, or when an experiment task (`kind: "product"` or titled "Experiment:") is set as a predecessor. The task page's Experiment panel shows the same hint, and the first verifying wake prompt mentions it once.

**Never park a guardrail in `notes`.** A guardrail nobody measures yet stays in the block: bind a metric (`experiment_bind_metric`), record a first value (`record_metric_value`), or mark it `"awaiting_source": "<why, who feeds it>"` (in the block or via `experiment_bind_metric(guardrail_awaiting_source=...)`). For 90 days the computed verdict treats a marked guardrail like an optional one; after that it counts again. A one-off measurement is a `quickfix` task (`dispatch=false`) whose run records the value and ends with `agent_report_no_change`. While the computed verdict is on, the task and goal tools warn about a non-optional, unmarked guardrail without a data source, and `get_goals` counts them (`guardrails_without_source`, `guardrails_awaiting_source`).

**Timing guardrails need a pre-change measurement.** A guardrail on response time or duration is valid only if its baseline was measured and recorded (value, method, `measured_at`) **before** the change. Without one, register a **code-review guardrail** instead (for example "no new query per call beyond one COUNT on ~1.5k rows", checked in review). A response-time guardrail without a recorded baseline cannot be checked afterwards.

**Moving a running window off a task:**
1. Create the "Experiment: ..." task linked to the insight or solution, with the implementation task as its predecessor.
2. Copy the block. Stella stamps a new `registered_at` and refuses a backdated window, so open the window now with `length_days` rounded up to the original end.
3. Re-record the readings taken so far on the new task (`experiment_record_reading`).
4. Close the source task once its done-check passes.
5. Comment on both tasks, each naming the other.

**Kind-1 lifecycle:** `pre_registered`, `implementing`, `merged` (then Online), `verifying`, then one of `verified`, `fixing`, `kept_new_hypothesis` (becomes `kept`), `not_verified_followup` or `reverting` (ends as `reverted`).
- `pre_registered`: block complete (no dispatch without metric, direction, baseline, target, kill, at least one guardrail, window).
- `verifying`: entered automatically when the PR is Online; the task stays open; window starts at `online_at`.
- `verified`: target hit and all guardrails within tolerance; task closes done, verdict `supported`.
- `fixing`: off target but not at kill and guardrails hold. The same agent opens a fix PR; the window restarts when it is Online. The agent gets at most 2 fix rounds (`max_fix_rounds`), then the next end-of-window verdict is final.
- `kept_new_hypothesis`: still neutral (`inconclusive`) after the fix rounds. The agent proposes a new hypothesis with new pre-registered thresholds on a follow-up task; once registered, this task closes done as kept. No new registration within 3 days: the kill path runs (`reverting`).
- `not_verified_followup`: the target was missed (`refuted` or `inconclusive`), but a person decides the change stays and a follow-up task carries the remaining work. The task closes done; no PR is started.
- `reverting -> reverted`: kill threshold hit or a guardrail breached. Flag off (if any), revert PR; closes done with verdict `refuted`, `guardrail_breach` or `inconclusive`. Without `"auto_revert": true` on the block (set by a person; default false) an agent, a check script or the computed verdict does not revert: it asks the task's decider, who reverts, fixes, verifies or keeps verifying.
- **Phase `kept`:** after `kept_new_hypothesis`, once the new registration exists, the old task closes as `kept`. A change made without a repository (pricing, copy, an email, a process) has no PR to go Online, so its window is opened by hand when the change is live (`experiment_start_window`).
- The step-by-step loop for people and outside organizations is the `verified-improvement-loop` skill (served over MCP and in the plugin).

**Flag, kill and removal policy:**
1. A change under experiment ships **behind a flag** when the app can flag it. Infra changes that cannot be flagged (deploy pipeline, hooks) must be undoable by **one revert**; that is an acceptance criterion of the task.
2. **Kill** (kill threshold hit or guardrail breached) = flag off immediately (kind 1: the agent; kind 2: on the decision-maker's verdict) **and** a removal task is filed automatically, due in 14 days, linked to the experiment task (`removal_task`). Kind 1 without a flag: the revert PR is the removal.
3. **Neutral counts as fail unless groundwork.** A neutral result (`inconclusive`: right direction, target missed, guardrails hold) is not a success and is never silently kept. After the fix rounds it is **not auto-reverted**: it may be kept with a **new hypothesis**, i.e. a new registration (new `registered_at`, target, kill, guardrails, window) on a follow-up task linked from the old one; the old task closes as "kept, inconclusive". With no new registration within 3 days of the verdict, the kill path runs. Groundwork that other open work depends on may also be kept; the verdict names the dependent task.
4. **Keeping** a killed feature, or a neutral one beyond rule 3, always needs a new hypothesis with its own thresholds, never a re-label of the old block.
5. The **learning survives**: verdict plus a one-line learning go onto the tested insight as evidence (positive if supported, negative if refuted) and as a task comment. A changed plan gets a Decision.

**Mapping to validation levels:** Levels 1-2 (evidence, DVF) need no experiment. Levels 3-5 (prototype and test, pilot / A/B test, post-launch measurement) are experiments.

**Mapping to frameworks:** Opportunity Solution Tree (outcome on top, experiments test assumptions, not whole solutions); Strategyzer Test Card ("We believe / To verify that, we will / And measure / We are right if") for registration and Learning Card for the verdict; online controlled experiments (one overall evaluation criterion decided up front, plus guardrail metrics).
