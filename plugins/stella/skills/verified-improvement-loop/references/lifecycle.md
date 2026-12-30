# Experiment lifecycle

This file condenses Stella's experiment lifecycle spec (wiki "Experiment lifecycle in Stella").

## Experiment, verification or follow-up: one decision rule

1. Does it measure anything against a threshold? **No:** a **follow-up task** (cleanup, smoke check, data backfill): a normal task whose predecessor is the change task. It has no block and no verdict.
2. Does it check an **acceptance criterion of a coding task** (quickfix, implement, implement_solution) that can only be read in production, with a reading within the estimate's cap? **Yes:** **verification**, a custom check after deploy on that task, under `results.verification`. It is part of the coding activity, not an experiment: no hypothesis, and its result is not evidence on an insight.
3. **Otherwise:** an **experiment** on its own task, such as conversion, activation or retention: a claim, several tasks, noisy or partly qualitative data, a week or more of measuring. Its block is `results.experiment` with `"kind": "product"`; the tasks that make the change are its predecessors.

## Verification: the stages a coding activity declares

| Stage | When | What | Registered? |
|---|---|---|---|
| Before merge | while coding and in the pull request | unit tests, end-to-end tests, CI, review | no |
| Standard check after deploy | when the change is Online | Online plus the post-deploy health snapshot (`results.health`: requests, 5xx ratio and p95 before and after) | no, every coding task gets it |
| Custom check after deploy | a short window after Online | an acceptance criterion that can only be read in production | yes, `results.verification`, before the merge |

The standard check is configured per project by its connectors (today Cloudflare zone analytics); a project without a health source gets Online only, and that is not a gap. A clear regression holds the task behind the gate `standard_check_regression`, which asks its decider to revert or keep the change. Most coding tasks have **no custom check**: a missing one is not a gap, no tool warns about it and no report counts it.

## A task is not a hypothesis

A custom check registers a criterion, not a hypothesis, and its window is capped by the task's complexity estimate:

| Estimate | Custom check after Online, at most |
|---|---|
| XS | 1 h (a smoke test or one tool call) |
| S | 24 h (first real use or one reading) |
| M | 72 h (a few readings) |
| L, XL, XXL | split first (`split_task`); each child gets its own XS-M check |
| none | as S |

Windows are whole days, so XS and S register `window.length_days: 1`, M at most `3`.

**At window end a custom check verifies itself:** with a number for the primary and every required guardrail read in the window, none at or past the kill line, no broken guardrail and, where metrics are bound, no computed verdict `killed` or `needs_decision`, Stella records `verified` (verdict `supported`, learning "Verified automatically at window end …") and closes the task; nobody is asked and no agent is woken. A window that did not measure all of them asks too (STE-2800, STE-7360; text and diagnostics measure nothing), and an agent cannot set `verified` while the primary was never measured. After 3 readings in a row without a number for the primary Stella stops the wakes and asks the owner once. A wake that ends without recording a reading counts the same. Verified has to mean measured, so record a reading (`verification_record_reading`) before the window ends. Any signal asks as before: a person gets the window-end decision, an agent a wake to decide. Set `"auto_verify": false` on the block to always decide yourself. Experiments (`kind: "product"`, experiment tasks) always go to their decider.

**Bound metrics: Stella reads it (STE-2784).** When the primary metric and every non-optional guardrail of a custom check are bound to project metrics (`metric_slug`) and the `experiment-review` flag is on, no agent is woken to verify it: Stella takes a `computed` reading from the metric values at each daily check time and at window end, reverts at once (verdict `refuted`) when the verdict is `killed` while the window is open, closes the task when the final verdict is `verified`, and otherwise asks the decider at window end. Data older than 48 h never verifies. Bind the metrics when you register a custom check whose numbers Stella already has (CI and deploy health metrics exist for every repo connector).

<!-- stella-skill: scope=mcp:write -->
**Scriptable custom check: a check script reads it (STE-2781).** When the reading is one request and a comparison, commit an executable script under `.stella/checks/` in the task's pull request and set `"check": {"script": ".stella/checks/<name>"}` in the block before the window opens. The local helper runs it before each verification wake's model, in a sandbox; a `pass` or `fail` with a reading ends the wake without a model call (at window end a `pass` verifies), anything else wakes the agent. See `check-scripts.md`.
<!-- /stella-skill -->

A hypothesis that needs **7 days or more**, or adoption, behaviour or KPI movement, lives on a `theory` insight (or an older `Solution` record), and its experiment gets **its own task**: "Experiment: <short hypothesis>", linked to it, `kind: "product"`. The implementation tasks may be its predecessors; the experiment task is **never a predecessor** of anything (its successors would stay Blocked for the whole window). A passive experiment task opens its window with `experiment_start_window`.

Stella enforces the cap on custom checks (STE-2780): a window longer than the estimate's cap on a quickfix, implement or implement_solution task (not `kind: "product"`, not titled "Experiment:") is clipped to the cap (whole days: XS/S 1, M 3) when the block is registered and when the window opens or restarts, and `warnings` says so; `window.override_reason: "<why>"` keeps a longer window, and `window.clipped` records a clip. Otherwise Stella only nudges: `create_task`, `update_task` and `experiment_start_window` return `warnings` (the call still succeeds) for a custom check's window over its estimate's cap, `kind: "product"` on an implementation task (quickfix, implement, implement_solution), or an experiment task set as a predecessor. The task page and the first verifying wake show the same hint.

**Weekly report a/b/c/d** (the RSI North Star funnel), read from `get_task` / `get_tasks`:
- (a) signal: the task is linked to the feedback, insight or solution it comes from (create one if missing).
- (b) pre-registered: an experiment task whose `results.experiment.registered_at` comes before its window opens, and a coding task's custom check whose `results.verification.registered_at` comes before the merge.
- (c) verified: a coding task whose declared stages passed (before merge, then the stages after deploy): Online (`online.since` set), the standard check not left in a regression (`results.health.check.state`), and, only when it has one, its custom check in phase `verified` (`results.verification.phase`); for an experiment task, its verdict.
- (d) approve-only, unchanged.

A coding task without a custom check passes (b) and (c) through its declared stages: it is not a gap, and writing a block to pass the report is wrong.

**Never park a guardrail in `notes`.** A guardrail nobody measures yet stays in the block: bind a metric (`experiment_bind_metric`), record a first value (`record_metric_value`), or mark it `"awaiting_source": "<why, who feeds it>"` (in the block or via `experiment_bind_metric(guardrail_awaiting_source=...)`). For 90 days the computed verdict treats a marked guardrail like an optional one; after that it counts again. A one-off measurement is a `quickfix` task (`dispatch=false`) whose run records the value and ends with `agent_report_no_change`. While the computed verdict is on, the task and goal tools warn about a non-optional, unmarked guardrail without a data source, and `get_goals` counts them (`guardrails_without_source`, `guardrails_awaiting_source`).

**Timing guardrails need a pre-change measurement.** A guardrail on response time or duration counts only if its baseline was measured and recorded (value, method, `measured_at`) **before** the change. Without one, register a **code-review guardrail** (for example "no new query per call beyond one COUNT", checked in review).

### Moving a running window to an experiment task

1. Create the "Experiment: ..." task linked to the insight (or older `Solution` record), with the implementation task as its predecessor.
2. Copy the block. Stella stamps a new `registered_at` and refuses a backdated window, so open the window now with `length_days` rounded up to the original end.
3. Re-record the readings taken so far on the new task.
4. Close the source task once its custom check passes.
5. Comment on both tasks, each naming the other.

## Registration (`pre_registered`)

An **experiment** block (`results.experiment`) is complete when it has `primary.metric`, `primary.direction` (`increase`/`decrease`, or `up`/`higher` and `down`/`lower`), `primary.baseline`, `primary.target`, `primary.kill`, at least one guardrail with a tolerance (`tolerance_value`, `ceiling`, `floor`, `failure_count_ceiling` or `bound`) and `window.length_days` (default 7).

A **custom check** (`results.verification`) is complete with `primary.metric`, `primary.direction`, `primary.target` (the threshold that passes), `primary.kill` (the line at which the change is undone) and `window.length_days`. `primary.baseline` is needed only when the check reads the metric against today's value (`primary.kill_trajectory: "linear"`). A new check also needs `proof`: `mode` (`probe` or `window`), `why_not_before_merge` and, for a window, `why_window` (a probe names its `check.script`), or it is refused. A guardrail is optional; each one given needs a tolerance.

Targets, kills and `bound` may be text such as "at most 979 ms" or "under 0.2%" (or `{"comparator": "at_most", "value": 979, "unit": "ms"}`); unreadable text is listed in `missing`. Stella:
- stamps `registered_at` with its own clock the first time a complete block is saved;
- reports `experiment_registration` (`complete`, `missing`) on every `update_task` that sends the block;
- refuses to dispatch a **coding** task whose custom check is incomplete. It waits behind an `experiment_registration` gate that names the missing fields. A coding task without a block is dispatched as usual.

After registration, `primary`, `guardrails`, `window` and `outcomes` stay as registered. The verdict reads the copy Stella takes at registration (`registered_goalposts`). A correction before the window opens is a dated amendment that only a project admin makes, with a reason: `amend_experiment_registration(slug, changes, reason)` updates the block and the copy and appends `{at, what, why, by, before, after}` to `amendments` (Stella writes that list). It is refused once the window opened or a verdict is stored: register the corrected hypothesis on a follow-up task (`kept_new_hypothesis`). A custom check (`results.verification`) has no amendment: fix it with `update_task` before its window opens.

A custom check holds the tasks that come after its task only with `"blocking": true` (a boolean, set before the window opens, refused on an experiment). By default they start once the change is Online, before its standard check or custom check is done.

## Phases

`pre_registered` → `implementing` → `merged` → `verifying` → `verified` | `fixing` | `kept_new_hypothesis` → `kept` | `kept_followup` | `reverting` → `reverted`

- `implementing` and `merged` happen only on coding tasks, through the pull request pipeline.
- `verifying`: the window is open (`window.start`, `window.end` = start + `length_days`). On a coding task it opens when the PR is Online. On any other task it opens with `experiment_start_window`.
- `fixing`: off target but not at kill, guardrails hold. The change is adjusted, and the window restarts when the adjusted change is live. At most `max_fix_rounds` (default **2**) rounds. After that, the verdict at the end of the window is final. If the fix ships, or already shipped, through another task, pass `fix_task` (that task's slug or its pull request URL) to `experiment_set_outcome` (or `verification_set_outcome`): no fix PR round starts on this task, and the window restarts from that PR's `online_at` once it is Online (right away when it already is). It still uses a fix round.
- `kept_new_hypothesis` (experiments only; a custom check refuses it): still neutral after the fix rounds (verdict `inconclusive`). A follow-up task must register a new hypothesis, with new thresholds, within **3 days**. Otherwise the kill path runs.
- `kept`: the follow-up's registration is complete, and Stella closes the old task as kept.
- `kept_followup`: the target was missed (verdict `refuted` or `inconclusive`), but the change stays and the remaining work goes to another task (`follow_up_task`, required). The task closes as done; no fix or revert PR is started. On a custom check an agent sets it only after all fix rounds; a person any time.
- `reverting` → `reverted`: the kill threshold was hit or a guardrail broke. The change is undone (flag off, revert PR, or by hand), then the task closes. Reverting is opt-in for automatic deciders (STE-2981): an agent's `reverting`, a check script's kill and the computed verdict's kill only ask the task's decider (a revert-decision gate; the change stays live) unless a person set `"auto_revert": true` on the block. A person's own `reverting` always reverts. Say in the learning whether something unrelated (an outage, an incident) could explain the breach. A verdict that turns out wrong (an outage made the reading) is overturned with `experiment_set_outcome(outcome="verified", learning=<why>)` (`verification_set_outcome` for a custom check) by the task owner or a project admin while the revert PR has not merged: the revert run is cancelled, the flag goes back on, the removal task is cancelled and the task closes as verified.
- `verified`: target hit with all guardrails within tolerance. The task closes as done.

Verdicts: `supported` (verified), `refuted` (the metric moved the wrong way or hit kill), `inconclusive` (no clear effect), `guardrail_breach` (a guardrail broke).

## What Stella does on its own

| When | What |
|---|---|
| a complete block is saved | stamps `registered_at` |
| coding task with a custom check: PR Online | phase `verifying`, window opens, the implementing agent is woken daily (09:00 Europe/Berlin), after each production deploy snapshot and at `window.end` |
| no repository: `experiment_start_window` | phase `verifying`, window opens; you record the readings yourself |
| `experiment_set_outcome` / `verification_set_outcome` | phase and verdict, a task comment, evidence on `hypothesis_insight` (experiments only); on a coding task also the fix or revert PR run |
| coding task without a custom check: PR Online, project with a health source | the standard check: waits for the post-deploy health snapshot, closes when it shows no regression (or none is available), else asks to revert or keep (`standard_check_regression`) |

## Kill, flags and learning

- A change under experiment ships behind a feature flag when the product can flag it, so a kill is one switch. Without a flag, it must be undoable in one step.
- Keeping a killed change, or a neutral one beyond the 3-day rule, always needs a **new** registration on a follow-up task. Never relabel the old block.
- The learning survives. The verdict and the one-line `learning` go on the hypothesis insight as evidence and on the task as a comment. A changed plan gets a Decision.
