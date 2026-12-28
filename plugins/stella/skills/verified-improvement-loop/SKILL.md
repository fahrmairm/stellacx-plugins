---
name: verified-improvement-loop
description: This skill should be used when someone wants to improve a business KPI with Stella and prove the change worked, for example "improve our signup conversion", "run an experiment", "register an experiment", "is this change working?" or "verify a change". It runs one verified improvement loop through Stella's MCP tools. Pick a goal and its KPI, find a weak spot, pre-register an experiment (metric, baseline, target, kill threshold, guardrails, window), make the change, re-measure, and give a verdict that is stored as evidence.
---

# Verified Improvement Loop

One loop turns a guess into a measured result:

**goal / KPI → weak spot → pre-registered experiment → change → re-measure → verdict**

The experiment is written down *before* the change goes live. It names the metric, its baseline, the target that counts as success, the kill threshold that counts as failure, the guardrails that must not break, and how long to measure. Then nobody can move the goalposts after seeing the data. Stella stores this as `results.experiment` on a task, dates the registration with its own clock, opens the measurement window, keeps every reading, and writes the verdict back as evidence.

Work through the steps in order and confirm each one with the user. Ask for the user's real numbers. Never invent a baseline: if there is none, measuring one is the first task.

## Step 0: Connect and orient

- `list_projects` shows the projects and the scopes this connection has (`mcp:read`, `mcp:write`, `mcp:admin`). Every other tool takes the `project_key` you pick here.
- `get_project(project_key)` gives the project's context.
- Registering an experiment needs **write access** (`mcp:write`). With a read-only connection you can still go through steps 1-2. Then ask the user to reconnect Stella with write access.
- New to Stella? An account comes from a signup invitation. Signup creates the organization, and the first sign-in offers a starter project. Connect Claude to `https://stellacx.app/mcp`, either as a custom connector in claude.ai or with `claude mcp add --transport http stella https://stellacx.app/mcp`, and sign in.

## Step 1: Pick one goal and its KPI

- `get_goals(project_key)`: reuse a goal if it fits. Otherwise:
<!-- stella-skill: scope=mcp:write -->
  `create_goal(project_key, title, summary)`.
<!-- /stella-skill -->
- `get_metrics(project_key, goal_slug=...)`: the KPI as a Metric. If it is missing:
<!-- stella-skill: scope=mcp:write -->
  `create_metric(project_key, name, unit, goal_slug=..., target_value=...)`. Then record the **baseline** with `record_metric_value(project_key, metric_slug, value, measured_at=<ISO with tz>, source="<where it was measured>")`.
<!-- /stella-skill -->
- Pick **one** primary metric with a direction (higher or lower is better). A goal with three KPIs runs three experiments.

## Step 2: Find the weak spot

Look for where the KPI is lost, and use evidence rather than opinion:
- `get_feedbacks(project_key, search=...)` for customer complaints and requests;
- `get_insights(project_key)` for what is already known;
- `get_touchpoints(project_key)` / `get_interactions(project_key)` for the step of the journey where people drop off;
- `get_analytics_signals` / `query_analytics_events` when the project tracks events.

Write the weak spot as a hypothesis: **"If we <change>, <metric> moves from <baseline> to <target>, because <reason>."** A hypothesis lives on an insight (or an older `Solution` record), never on the task that makes the change. That task is **verified** against its acceptance criteria by its coding activity, and it carries a custom check after deploy (`results.verification`) only when a criterion can only be read in production, capped by its estimate (XS 1 h, S 24 h, M 72 h; `references/lifecycle.md`, "A task is not a hypothesis").
A change built to learn (it goes if the hypothesis fails) sets its kill threshold now, before the build, and its kill decision is due at the end of the window, the decide-by date (the `stella-methodology` skill, "Build to learn vs build to maintain").
<!-- stella-skill: scope=mcp:write -->
Store it as a theory insight with `create_insight(project_key, title=<hypothesis>, insight_type="theory", summary=...)`. Its slug becomes `hypothesis_insight`, and the verdict will land there as evidence.
<!-- /stella-skill -->

<!-- stella-skill: scope=mcp:write -->
## Step 3: Register the experiment (before the change)

If the idea under test has a validate task (ADR 0006), do not file the experiment by hand: recommend `needs_experiment` on the validate task with the complete block as `experiment_draft` (`validation_recommend`). Once a person approves, the validate task files the theory insight and the "Experiment:" task with the registered block, and the verdict goes back to it. Its window opens by itself (once the instrumentation task closes, when there is one): continue at Step 5 on that task. Otherwise:

1. Create a task for the test, its own task, separate from the tasks that make the change (they may be its predecessors; it is never a predecessor itself): `create_task(project_key, title="Experiment: <short hypothesis>", content_type="insight", content_slug=<hypothesis insight slug>, description=<3 lines: hypothesis, metric, target/kill>)`. Leave out `task_activity_name` for a change you make yourself (website copy, pricing, an email, a process). A coding task is only for code that Stella's coding agent ships.
2. Register the block with `update_task(project_key, slug, results={"experiment": {...}})`. Send the **whole** object every time, because `results` is merged one key deep. Use the template below; `references/examples.md` has two filled-in ones.
3. Read `experiment_registration` in the response:
   - `complete: false`: `missing` lists what is left (`primary.metric`, `primary.direction`, `primary.baseline`, `primary.target`, `primary.kill`, a guardrail with a tolerance, `window.length_days`). Fill it in and send the block again. Incomplete blocks are stored as drafts.
   - `complete: true`: Stella stamped `registered_at`. From now on, do not change `primary`, `guardrails`, `window` or the outcomes. A real correction before the window opens is a dated amendment that a project admin makes with `amend_experiment_registration(slug, changes, reason)`; agents ask a person. After the window opened, register the corrected hypothesis on a follow-up task (`kept_new_hypothesis`).

```json
"experiment": {
  "kind": "product",
  "hypothesis": "If we <change>, <metric> moves from <baseline> to <target>, because <reason>",
  "hypothesis_insight": "<theory insight slug>",
  "primary": {"metric": "<metric slug or name>", "direction": "higher",
              "baseline": 0.021, "baseline_window": "<when the baseline was measured>",
              "baseline_source": "<where>", "target": 0.03, "kill": 0.018},
  "guardrails": [{"id": "refund_rate", "metric": "refund rate", "direction": "lower",
                  "baseline": 0.03, "tolerance_kind": "ceiling", "ceiling": 0.05}],
  "window": {"length_days": 14},
  "max_fix_rounds": 2
}
```

- **target**: success. Reach it by the end of the window with every guardrail holding, and the verdict is `supported`.
- **kill**: failure. If the metric reaches it (or a guardrail breaks), stop early and undo the change.
- **guardrails**: at least one other metric the change must not break, with a tolerance: `ceiling`, `floor`, `tolerance_value` (with `tolerance_kind: "max_ratio"`, e.g. 1.1 = at most +10%) or `failure_count_ceiling`, or a `bound` text such as "at most 979 ms" (a target or kill may be text too, e.g. "under 0.2%").
- **window.length_days**: how long to measure. The default is **7** days. Pick enough days to collect a meaningful sample.
- Do not write `phase`, `phase_history`, `registered_at`, `window.start` / `window.end`, `fix_round` or `verdict`. Stella sets them.

## Step 4: Make the change, then open the window

- **A change you make yourself** (no repository in Stella): ship it, then call `experiment_start_window(project_key, slug, started_at=<ISO with tz when it went live>, note=...)`. The window cannot start before the registration or in the future. The phase becomes `verifying`, and `window.start` / `window.end` are set.
- **A coding task** with a repository: Stella's pipeline opens the window by itself when the pull request is Online. The tasks that make the change are verified on their own: the standard check after deploy (Online plus the post-deploy health snapshot) for each, and a custom check (`verification_record_reading`, `verification_set_outcome`) only on a task with a criterion that can only be read in production. They close normally and are this experiment's predecessors.
- **A custom check a script can read** (an HTTP status, a field in an API answer, a tool that accepts a parameter): commit an executable check script under `.stella/checks/` in the task's pull request and name it in the task's `results.verification` block before the window opens, `"check": {"script": ".stella/checks/<name>"}`. Each verification wake then runs it first, in a sandbox, and ends without a model call when its answer settles the wake. `references/check-scripts.md` has the JSON contract, the sandbox limits and the agent fallback.

## Step 5: Re-measure

While the experiment is `verifying`, record each measurement:
`experiment_record_reading(project_key, slug, values={"primary": 0.027, "guardrails": {"refund_rate": 0.031}}, measured_at=<ISO with tz>, source="<where it was measured>")`.
Measure at least at the start, the middle and the end of the window. For a change you make yourself, nobody else wakes you, so put the dates in the task description or the user's calendar. Also record the KPI on its Metric with `record_metric_value`, so the goal shows the trend.

## Step 6: Give the verdict

At the end of the window, or earlier when the kill threshold or a guardrail fires, call `experiment_set_outcome(project_key, slug, outcome, verdict?, learning="We observed ..., so we will ...")`:

| Reading | outcome | verdict | What happens |
|---|---|---|---|
| target reached, guardrails hold | `verified` | `supported` | task closes as done |
| off target but not at kill, guardrails hold | `fixing` | none | adjust the change, then call `experiment_start_window` again (at most `max_fix_rounds` = 2 rounds) |
| still neutral after the fix rounds | `kept_new_hypothesis` | `inconclusive` | pass `follow_up_task`; register a new hypothesis on it within 3 days and Stella closes this task as `kept` |
| target missed, but a person decides the change stays and another task carries the work | `kept_followup` | `refuted` or `inconclusive` | pass `follow_up_task`; the task closes, no PR is started |
| kill hit, or a guardrail broke | `reverting` | `refuted` or `guardrail_breach` (or `inconclusive`) | undo the change first; on a task without a repository the task then closes as reverted |

The verdict is posted as a task comment and written as evidence on `hypothesis_insight` (supporting or refuting it). A changed plan gets a Decision (`create_decision`). Then start the next loop from step 1 or step 2.
<!-- /stella-skill -->

## Reading Stella's computed verdict

When the project flag `experiment-review` is on and the block binds its metrics (`metric_slug`), Stella computes an advisory verdict (`verified`, `killed`, `continue`, `needs_decision`) from the metric values: `get_experiment_verdict(project_key, subject)` for one goal or task, `get_weekly_review(project_key)` for all of them with the coverage. Use it as a second reading in steps 5 and 6; it decides nothing, and it needs only read access.

## Reference files

- `references/lifecycle.md`: experiment versus verification versus follow-up task, every phase, the kill and keep policy, and what Stella does on its own.
- `references/examples.md`: an experiment registration (a product KPI) and a custom check (a coding task's latency criterion).
<!-- stella-skill: scope=mcp:write -->
- `references/check-scripts.md`: a check script that reads a custom check before the model starts (where it lives, its stdout contract, the sandbox).
<!-- /stella-skill -->
