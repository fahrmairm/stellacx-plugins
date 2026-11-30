# Experiment lifecycle

This file condenses Stella's experiment lifecycle spec (wiki "Experiment lifecycle in Stella").

## Three kinds, one decision rule

1. Does it measure anything against a threshold? **No: kind 3**, a follow-up task (cleanup, smoke check, data backfill). It has no experiment block and no verdict.
2. Can **one revert** undo the change, and does the metric give a reading within **7 days**? **Yes: kind 1**, a technical experiment such as p95 latency, error rate or deploy downtime. One task carries both the change and the verification.
3. **Otherwise: kind 2**, a product experiment such as conversion, activation or retention. Several tasks, noisy or partly qualitative data, weeks of measuring. The experiment has its own task; the tasks that make the change are its predecessors.

Set `"kind": "technical"` for kind 1 and `"kind": "product"` for kind 2.

## Registration (`pre_registered`)

A block is complete when it has `primary.metric`, `primary.baseline`, `primary.target`, `primary.kill`, at least one guardrail with a tolerance (`tolerance_value`, `ceiling`, `floor` or `failure_count_ceiling`) and `window.length_days` (default 7). Stella:
- stamps `registered_at` with its own clock the first time a complete block is saved;
- reports `experiment_registration` (`complete`, `missing`) on every `update_task` that sends the block;
- refuses to dispatch a **coding** task whose block is incomplete. It waits behind an `experiment_registration` gate that names the missing fields.

After registration, `primary`, `guardrails`, `window` and `outcomes` stay as registered. Corrections made before the change goes live go into `amendments`: `[{"at": "<ISO>", "what": "...", "why": "..."}]`.

## Phases

`pre_registered` → `implementing` → `merged` → `verifying` → `verified` | `fixing` | `kept_new_hypothesis` → `kept` | `reverting` → `reverted`

- `implementing` and `merged` happen only on coding tasks, through the pull request pipeline.
- `verifying`: the window is open (`window.start`, `window.end` = start + `length_days`). On a coding task it opens when the PR is Online. On any other task it opens with `experiment_start_window`.
- `fixing`: off target but not at kill, guardrails hold. The change is adjusted, and the window restarts when the adjusted change is live. At most `max_fix_rounds` (default **2**) rounds. After that, the verdict at the end of the window is final.
- `kept_new_hypothesis`: still neutral after the fix rounds (verdict `inconclusive`). A follow-up task must register a new hypothesis, with new thresholds, within **3 days**. Otherwise the kill path runs.
- `kept`: the follow-up's registration is complete, and Stella closes the old task as kept.
- `reverting` → `reverted`: the kill threshold was hit or a guardrail broke. The change is undone (flag off, revert PR, or by hand), then the task closes.
- `verified`: target hit with all guardrails within tolerance. The task closes as done.

Verdicts: `supported` (verified), `refuted` (the metric moved the wrong way or hit kill), `inconclusive` (no clear effect), `guardrail_breach` (a guardrail broke).

## What Stella does on its own

| When | What |
|---|---|
| a complete block is saved | stamps `registered_at` |
| coding task: PR Online | phase `verifying`, window opens, the implementing agent is woken daily (09:00 Europe/Berlin), after each production deploy snapshot and at `window.end` |
| no repository: `experiment_start_window` | phase `verifying`, window opens; you record the readings yourself |
| `experiment_set_outcome` | phase and verdict, a task comment, evidence on `hypothesis_insight`; on a coding task also the fix or revert PR run |

## Kill, flags and learning

- A change under experiment ships behind a feature flag when the product can flag it, so a kill is one switch. Without a flag, it must be undoable in one step.
- Keeping a killed change, or a neutral one beyond the 3-day rule, always needs a **new** registration on a follow-up task. Never relabel the old block.
- The learning survives. The verdict and the one-line `learning` go on the hypothesis insight as evidence and on the task as a comment. A changed plan gets a Decision.
