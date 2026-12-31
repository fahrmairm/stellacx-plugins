# Hypotheses, experiments and metrics (concepts)

### Hypotheses, Experiments and Metrics

This reference explains the concepts. The step-by-step procedure (register, open the window, record readings, decide) is the `verified-improvement-loop` skill; the tool calls are in the `stella-mcp` skill. Experiments sit in the funnel without a new entity: complexity is a first-class cost, and every new concept must earn its place.

**Claims, tests and metrics each have one home:**
- **Claims** live in the funnel. Insights claim something about the customer (observation or hypothesis). Opportunities claim a problem is worth solving now. Proposed solutions claim a change will move the outcome. Each layer has its own method (evidence, "How might we", the four questions of the check).
- **Tests** live in experiments. An experiment is not a claim and not an insight type. It is the procedure that turns a claim into evidence: one hypothesis, one primary metric, a baseline, a target, a kill threshold, guardrails and a decide-by date, then a result and a verdict.
- **Metric definitions** live once, with goals and key results (the outcome; `outcome` key results are lagging, `process` key results are leading) and with Metrics (the measured series). Experiments reference them; they never redefine them. This follows Goal-Question-Metric: the goal says why, the hypothesis is the question, the metric answers it.

**Where an experiment lives:** a typed, pre-registered `results.experiment` block on the task that runs the test. That task is linked (its linked object) to the `theory` insight it tests (or an older `Solution` record). A task is the unit of execution: it either builds a solution or runs an experiment. When two rival solutions are both built for a test, Stella files the experiment that compares them, and a person says which one stays.

**Rules:**
1. **Pre-register before work starts:** hypothesis ("If we <change>, <metric> moves from <baseline> to <target>, because <reason>"), primary metric (reference a key result or Metric), baseline (value, window, source), target, kill threshold, guardrails, window (`window.length_days`, default 7 days). Stella stamps `registered_at` with its own clock the first time the block is complete. Registration is not edited afterwards; a correction before the window opens is a dated amendment with a reason that a project admin makes (`amend_experiment_registration`), and after the window opens the corrected hypothesis goes on a follow-up task.
2. **Every experiment needs guardrails.** At least one guardrail metric with a baseline and a tolerance: things the change must not make worse (for example page speed, error rate outside the change, test pass rate). These metric guardrails are unrelated to an agent profile's guardrails (`guardrails_prompt` in `update_agent_profile`), which screen what a Stella agent may do with its tools. An improvement in one place may not buy a regression elsewhere beyond the tolerance.
3. **Verdict** is one of `supported`, `refuted`, `inconclusive`, `guardrail_breach`. An improvement counts only if the primary metric reaches the target AND every guardrail stays within tolerance.
4. **The verdict is written back as evidence** on the hypothesis insight: positive relevance if supported, negative if refuted (evidence relevance runs -10 to +10, so it can refute). If the verdict changes what gets built, record a Decision.
5. **Ceremony budget:** registering an experiment must fit in one or two calls from the tool you are already in. If the correct way costs more than a shortcut, log a friction instead of skipping silently.

**Experiment, verification or follow-up: one decision rule.** Not everything that follows a deploy is an experiment. Decide in this order:
1. Does it measure anything against a threshold? No: a **follow-up task** (cleanup, prod smoke check, data backfill). Prefer a migration if it is data or schema; otherwise a normal task whose predecessor is the change task and that starts when the predecessor is done (after Online in a repository with an online check). No block, no verdict.
2. Does it check an **acceptance criterion of a coding task** (quickfix, implement, implement_solution), one revert can undo the change, and the reading comes within the estimate's cap? Yes: **verification**, part of the coding activity, not an experiment (below). It has no hypothesis and its result is not evidence on an insight.
3. Otherwise (a claim about customers or a KPI, several tasks, noisy or partly qualitative metric, a week or more of data): an **experiment** on its own experiment task (`kind: "product"`). It waits on the implementation tasks as predecessors, which close normally. It is `measuring` once they are Online, the agent posts readings and the **decision-maker** (the person who owns the outcome) writes the verdict.

**Verification: three stages, declared by the coding activity.**

| Stage | When | What | Registered? |
|---|---|---|---|
| Before merge | while coding and in the pull request | unit tests, end-to-end tests, CI, review | no, the repository and the gates define it |
| Standard check after deploy | when the change is Online | the deploy is healthy: Online plus the post-deploy health snapshot (5xx ratio and p95 before and after) | no, every coding task gets it |
| Custom check after deploy | a short window after Online | an acceptance criterion that can only be read in production | yes, in `results.verification`, before the merge |

- The **standard check** is configured per project, never per task: the project's connectors supply the health numbers (today Cloudflare zone analytics). A project without such a source gets Online only, and that is not a gap. A clear regression holds the task and asks its decider to revert or keep the change (gate `standard_check_regression`).
- A **custom check is the exception**. A task gets one only when one of its acceptance criteria can only be read in production ("p95 under 400 ms", "no failed sync for 24 hours"). Prove it before the merge when a test, a simulated clock or a staged run can; else with a one-time probe (one run of a check script); with a window only when time or real background load is what is tested. A new check says so in `proof`, or it is refused. A simple UI fix has none. A missing custom check is not a gap: no tool warns about it and no report counts it.
- A custom check **registers a criterion, not a hypothesis**: the metric with its direction, the threshold that passes (`primary.target`), the line at which the change is undone (`primary.kill`), how it is read (a bound metric, a `read` naming the tool call or query, or a check script) and a window. A baseline is needed only when the criterion is a change against today's value. A guardrail is optional; each one given needs a tolerance.

**A task is not a hypothesis: the custom check is capped by the estimate.** The smaller the task, the shorter the check. Anything that needs a week or a month is an experiment, and an experiment confirms or refutes a hypothesis. A task that blocks its successors for a 14-day window is the failure this rule prevents.

| Estimate | Custom check after Online, at most |
|---|---|
| XS | 1 h (a smoke test or one tool call) |
| S | 24 h (first real use or one reading) |
| M | 72 h (a few readings) |
| L, XL, XXL | split first (`split_task`); each child gets its own XS-M check |
| none | as S |

Windows are whole days (`window.length_days`), so XS and S register `length_days: 1`, M at most `3`.

**At window end a custom check verifies itself:** with at least one reading in the window, none at or past the kill line, no broken guardrail and, where metrics are bound, no computed verdict `killed` or `needs_decision`, Stella records `verified` (verdict `supported`, learning "Verified automatically at window end …") and closes the task; nobody is asked and no agent is woken. A window without any reading asks too: verified has to mean measured, so record a reading (`verification_record_reading`) before the window ends. Any signal asks as before: a person gets the window-end decision, an agent a wake to decide. Set `"auto_verify": false` on the block to always decide yourself. Experiments (`kind: "product"`, experiment tasks) always go to their decider.

**Bound metrics: Stella reads it.** When the primary metric and every non-optional guardrail of a custom check are bound to project metrics (`metric_slug`) and the `experiment-review` flag is on, no agent is woken to verify it: Stella takes a `computed` reading from the metric values at each daily check time and at window end, reverts at once (verdict `refuted`) when the verdict is `killed` while the window is open, closes the task when the final verdict is `verified`, and otherwise asks the decider at window end. Data older than 48 h never verifies. Bind the metrics when you register a custom check whose numbers Stella already has (CI and deploy health metrics exist for every repo connector).

**A hypothesis lives on an insight, and its experiment gets its own task.** Anything that needs **7 days or more**, or adoption, behaviour or KPI movement:
1. Create a `theory` insight with the hypothesis.
2. Create an **"Experiment: <short hypothesis>"** task linked to it (its linked object), with the full registration in `results.experiment` and `kind: "product"`.
3. The implementation tasks may be its **predecessors**. The experiment task is **never a predecessor** of anything: its successors would stay Blocked for the whole window.
4. A passive experiment task opens its window with `experiment_start_window` once the change is live.

Stella **nudges, never refuses**: `create_task`, `update_task` and `experiment_start_window` return `warnings` (the call still succeeds) when a custom check's window exceeds the cap of the task's estimate, when an implementation task (quickfix / implement / implement_solution) registers `kind: "product"`, or when an experiment task (`kind: "product"` or titled "Experiment:") is set as a predecessor. The task page shows the same hint, and the first verifying wake prompt mentions it once.

**Never park a guardrail in `notes`.** A guardrail nobody measures yet stays in the block: bind a metric (`experiment_bind_metric`), record a first value (`record_metric_value`), or mark it `"awaiting_source": "<why, who feeds it>"` (in the block or via `experiment_bind_metric(guardrail_awaiting_source=...)`). For 90 days the computed verdict treats a marked guardrail like an optional one; after that it counts again. A one-off measurement is a `quickfix` task (`dispatch=false`) whose run records the value and ends with `agent_report_no_change`. While the computed verdict is on, the task and goal tools warn about a non-optional, unmarked guardrail without a data source, and `get_goals` counts them (`guardrails_without_source`, `guardrails_awaiting_source`).

**Timing guardrails need a pre-change measurement.** A guardrail on response time or duration is valid only if its baseline was measured and recorded (value, method, `measured_at`) **before** the change. Without one, register a **code-review guardrail** instead (for example "no new query per call beyond one COUNT on ~1.5k rows", checked in review). A response-time guardrail without a recorded baseline cannot be checked afterwards.

**Moving a running window off a task:**
1. Create the "Experiment: ..." task linked to the insight, with the implementation task as its predecessor.
2. Copy the block. Stella stamps a new `registered_at` and refuses a backdated window, so open the window now with `length_days` rounded up to the original end.
3. Re-record the readings taken so far on the new task (`experiment_record_reading`).
4. Close the source task once its custom check passes.
5. Comment on both tasks, each naming the other.

**Lifecycle.** An experiment and a custom check share the phases, the window, the readings and the revert:
`pre_registered`, `implementing`, `merged` (then Online), `verifying`, then one of `verified`, `fixing`, `kept_new_hypothesis` (experiments only; becomes `kept`), `kept_followup` or `reverting` (ends as `reverted`).
- `pre_registered`: block complete. An experiment needs metric, direction, baseline, target, kill, at least one guardrail and window; a custom check needs metric, direction, target, kill and window (a baseline only for a change against today's value, a guardrail optional). A coding task with an incomplete custom check is not dispatched.
- `implementing`, `merged`: a coding task's pull request pipeline.
- `verifying`: entered automatically when the PR is Online; the task stays open; window starts at `online_at`.
- `verified`: target hit and all guardrails within tolerance; task closes done, verdict `supported`.
- `fixing`: off target but not at kill and guardrails hold. The same agent opens a fix PR; the window restarts when it is Online. The agent gets at most 2 fix rounds (`max_fix_rounds`), then the next end-of-window verdict is final.
- `kept_new_hypothesis` (experiments only): still neutral (`inconclusive`) after the fix rounds. The agent proposes a new hypothesis with new pre-registered thresholds on a follow-up task; once registered, this task closes done as `kept`. No new registration within 3 days: the kill path runs (`reverting`). A custom check refuses it: it has no hypothesis.
- `kept_followup`: the criterion or target was missed (`refuted` or `inconclusive`), but a person decides the change stays and a follow-up task carries the remaining work. The task closes done; no PR is started. On a custom check an agent sets it only after all fix rounds; a person any time.
- `reverting -> reverted`: kill line hit or a guardrail breached. Flag off (if any), revert PR; closes done with verdict `refuted`, `guardrail_breach` or `inconclusive`. Without `"auto_revert": true` on the block (set by a person; default false) an agent, a check script or the computed verdict does not revert: it asks the task's decider, who reverts, fixes, verifies or keeps verifying.
- A change made without a repository (pricing, copy, an email, a process) has no PR to go Online, so an experiment's window is opened by hand when the change is live (`experiment_start_window`).
- Tools: an experiment uses `experiment_start_window`, `experiment_record_reading` and `experiment_set_outcome`; a custom check uses `verification_start_window`, `verification_record_reading` and `verification_set_outcome` (same parameters).
- The step-by-step loop for people and outside organizations is the `verified-improvement-loop` skill (served over MCP and in the plugin).

**Flag, kill and removal policy:**
1. A change under experiment ships **behind a flag** when the app can flag it. Infra changes that cannot be flagged (deploy pipeline, hooks) must be undoable by **one revert**; that is an acceptance criterion of the task.
2. **Kill** (kill threshold hit or guardrail breached) = flag off immediately (a custom check: the implementing agent, or the decider when `auto_revert` is off; an experiment: on the decision-maker's verdict) **and** a removal task is filed automatically, due in 14 days, linked to the experiment task (`removal_task`). A coding change without a flag: the revert PR is the removal.
3. **Neutral counts as fail unless groundwork.** A neutral result (`inconclusive`: right direction, target missed, guardrails hold) is not a success and is never silently kept. After the fix rounds it is **not auto-reverted**: it may be kept with a **new hypothesis**, i.e. a new registration (new `registered_at`, target, kill, guardrails, window) on a follow-up task linked from the old one; the old task closes as "kept, inconclusive". With no new registration within 3 days of the verdict, the kill path runs. Groundwork that other open work depends on may also be kept; the verdict names the dependent task.
4. **Keeping** a killed feature, or a neutral one beyond rule 3, always needs a new hypothesis with its own thresholds, never a re-label of the old block.
5. The **learning survives**: verdict plus a one-line learning go onto the tested insight as evidence (positive if supported, negative if refuted) and as a task comment. A changed plan gets a Decision.

**Mapping to validation levels:** Levels 1-2 (evidence, the check) need no experiment. Levels 3-5 (prototype and test, pilot / A/B test, post-launch measurement) are experiments.

**Mapping to frameworks:** Opportunity Solution Tree (outcome on top, experiments test assumptions, not whole solutions); Strategyzer Test Card ("We believe / To verify that, we will / And measure / We are right if") for registration and Learning Card for the verdict; online controlled experiments (one overall evaluation criterion decided up front, plus guardrail metrics).
