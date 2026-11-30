# Tasks

Tool reference for tasks: lifecycle, coding tasks, attachments, input requests, change proposals and experiments. Part of the `stella-mcp` skill; start with its `SKILL.md`.

## Tasks

Tasks represent work items with state machine transitions and optional input requests.

**get_tasks(project_key, status?, assigned_to_email?, activity_name?, content_type?, content_slug?, content_id?, activity_is_null?, search?, updated_after?, priority?, min_priority?, due_before?, due_after?, has_due_date?, waiting_for_input?, ci_status?, watching?, order_by?, limit?, offset?, include_results?, include_description?)**
Returns a paginated envelope:

```json
{"total": 0, "limit": 50, "offset": 0, "next_offset": null, "truncated": false, "tasks": []}
```

Follow `next_offset` until it is `null`. A page is also cut to about 40,000 characters, so with `include_description` / `include_results` it holds fewer tasks than `limit`: `truncated` is then `true` and `note` says where to continue. Ask for descriptions or results only when you need them.

Task payloads are compact by default and omit `description` and `results` unless requested. Each task includes `id` (slug), `slug`, numeric `object_id`, `app_label="tasks"`, `model="task"`, title, summary, status, status_type, activity, activity_status, progress, `priority` (`none`/`low`/`medium`/`high`/`critical`), `priority_value` (0-4), `priority_source` (`inherited`/`manual`), `priority_reason` (only when set), `due_date` (`YYYY-MM-DD` or `null`), assigned_to, linked_object, timestamps, and any error message. Use `app_label`, `model`, and `object_id` with comment tools to comment on a task.

**Priority.** Tasks use the goal priority scale: `none`=0, `low`=1, `medium`=2, `high`=3, `critical`=4; every priority parameter takes the name or the number. `priority` filters on exactly one priority, `min_priority` on that priority or higher (`min_priority="high"` lists High and Critical). `order_by` accepts `updated_at`, `created_at`, `title`, `progress` and `priority`, with `-` for descending (`-priority` = most urgent first). A new task linked to a goal, or to a solution, opportunity or insight that goals cover, inherits the highest of those goals' priorities (`priority_source="inherited"`). Set the field instead of writing the priority into the summary. The agent dispatcher starts queued runs of higher-priority tasks first.

**Due date.** `due_date` is an optional calendar day (`YYYY-MM-DD`), with no time and no timezone: Stella stores and returns exactly the day you send, so it never shifts across timezones. Send the day as the team means it in its own local calendar (Europe/Berlin for a German team). Put a task's target date in `due_date` instead of the description. `due_before` / `due_after` (inclusive) keep tasks due in a range and `has_due_date` keeps tasks with (`true`) or without (`false`) one; `order_by="due_date"` lists the soonest first and `-due_date` the latest first, with undated tasks last either way. A due date never changes the status, dispatches or closes a task. In the task list, "Overdue" compares it with today in the viewer's timezone.

**Waiting for input.** `get_tasks(waiting_for_input=true)` lists every task of the project that waits for an answer or a decision, whoever owns it: a task whose activity status is Waiting for Human Input, or an open task without an activity that has an open input request. Any project member can call it; poll it instead of waiting for a notification, which only the task owner gets. Each waiting task (in `get_tasks` and `get_task`) carries `waiting`: `on` (`input`, or `ci` while the pull request's checks still run and nothing can be decided yet), `since` (when the open question was asked; for a task that waits without an input request, when its activity status became Waiting for Human Input; `null` only when that happened before Stella recorded the time), `asked` and `asked_kind` (the owner the question went to: `human`, `external_agent` or `internal_agent`) and `input_request` (`id`, `slug`, `request_type`, `title`, `excerpt`). Read the whole question with `get_task_input_requests`. The owner decides: answer with `respond_to_input_request` only when you are the one asked or the owner told you to; otherwise comment on the task.

**CI of the pull request.** A task whose pull request ran CI carries `ci` in every payload, the compact `get_tasks` too: `status` (`failing`, `pending` or `passing`) for the PR tip `head_sha`, `failing_checks` (check names, only while the tip fails), `failures` (how many commits of the PR failed CI), `last_failed_at`, and `last_failure` (`head_sha` of the commit that failed, `checks`, `failed_at`, `concluded_at` on GitHub, `resolved_at`, `null` while it is still open). `last_failure` stays after a newer commit goes green, so a failure the coding agent already fixed is still visible. A failure that auto-fix repairs sends no notification; check `ci` instead of `gh run list`. The log excerpts are in `results.ci.failed_checks` (and `results.ci.last_failure`) on `get_task`. `get_tasks(ci_status="failing")` lists the tasks whose PR tip fails now. A PR that merged or closed before Stella saw its tip go green reports `unknown`.

**Blocked by.** Every task payload, the compact `get_tasks` too, carries `blocked_by`: the unfinished (not closed) predecessors the task waits for, each with `slug`, `title`, `status`, `status_title`, `activity_status_label` and `eta`. `eta` is the predecessor's `due_date` (`eta_source: "due_date"`), else the explicit value `"no ETA"` (`eta_source: null`); Stella never guesses a date. A closed predecessor no longer blocks and is left out, but stays in `predecessor_slugs`. A task is Blocked either by unfinished predecessors or because its activity errored: an errored task with no unfinished predecessor has `blocked_by: []`, and `error_message` and `activity_status_label` explain it. `get_tasks(status="blocked")` gives the reason for every Blocked task in one call, without a `get_task` per predecessor.

**Watching.** Every task payload carries `watching`: whether you (the user of this credential) watch the task. `get_tasks(watching=true)` lists the tasks you watch, `watching=false` the others. See `watch_task`.

**Where do task outputs go?**

`results` is structured, machine-readable closure metadata only (for example PR info, gate resolutions, and activity outputs). It is not shown to users as narrative content in the task UI. Put short narrative deliverables such as proposals, summaries, and findings in a task comment via `create_comment(app_label="tasks", model="task", object_id=...)`. Put large or formatted documents in a task attachment via `create_task_attachment`, which renders in the task attachments panel.

**Experiment block (`results.experiment`).** A task that runs a test of a hypothesis carries one typed block in `results` (methodology: "Hypotheses, Experiments and Metrics"; spec: wiki "Experiment lifecycle in Stella"). The step-by-step loop for a person or an outside organization (goal → experiment → change → verdict) is the `verified-improvement-loop` skill, which this server also serves. Rules:
- Link the task to what it tests in `create_task`: `content_type="insight"` with the `theory` insight's slug, or `content_type="solution"` with the solution's slug.
- Register the block with `update_task(results={"experiment": {...}})` **before** `start_task`. `create_task` has no `results` parameter. A complete block has `primary.metric`, `primary.baseline`, `primary.target`, `primary.kill`, at least one guardrail with a tolerance (`tolerance_value`, `ceiling`, `floor` or `failure_count_ceiling`) and `window.length_days` (default 7). Every `update_task` that sends the block returns `experiment_registration: {complete, missing, registered_at, phase}`; incomplete blocks are stored as drafts. The first time the block is complete Stella stamps `registered_at` with its own clock. Stella owns `registered_at`, `phase`, `phase_history`, `prs`, `fix_round`, `verdict`, `kept_deadline`, `result` and `window.start` / `window.end`: values you send for them are ignored and listed in `experiment_registration.ignored_keys`.
- `update_task` shallow-merges `results`: always send the whole `experiment` object, or nested keys are lost.
- Guardrails are required: at least one. These are **metric guardrails** (a metric with a baseline and a tolerance the change must not break), not the agent-profile guardrails of `update_agent_profile`.
- With the project flag `experiment-review`, Stella also stores an advisory computed verdict in `experiment.computed` (server-owned, see `get_experiment_verdict` / `get_weekly_review` in `references/strategy.md`). It never sets the outcome: on a verifying task a changed verdict wakes the activity and the wake prompt quotes it; you still decide with `experiment_set_outcome`.
- The task page shows the block in its Experiment panel (phase, metric, window, fix rounds, verdict, outcome form). Also put a 3-line human summary (hypothesis, metric, target/kill) in the description; the verdict is posted as a task comment by `experiment_set_outcome`.
- Phases: `pre_registered`, `implementing`, `merged`, `verifying`, `verified`, `fixing`, `kept_new_hypothesis`, `kept`, `reverting`, `reverted`. Verdicts: `supported`, `refuted`, `inconclusive`, `guardrail_breach`. At most `max_fix_rounds` fix rounds (default 2); a `kept_new_hypothesis` experiment needs a new registration on a follow-up task within 3 days, else it is reverted.
- **Tasks without a repository** (a change made by hand: website copy, pricing, an email, a process): once the change is live, call `experiment_start_window(project_key, task, started_at?, note?)` (ISO 8601 with a time zone, default now, not in the future or before `registered_at`). The phase becomes `verifying` with `window.start` / `window.end`. Record readings with `experiment_record_reading` yourself (no wakes) and decide with `experiment_set_outcome`: `verified` closes the task, `fixing` waits for the adjusted change and a new `experiment_start_window`, `reverting` means the change was already undone (the task closes as `reverted`), `kept_new_hypothesis` stays open until the follow-up task (`follow_up_task`) has a complete registration; then Stella records `kept` and closes it.
- Legacy: `results.rsi` (STE-1155) is the same block under its old name; readers should accept both keys during the switch.
- **Kind-1 lifecycle on coding tasks** (quickfix / implement / implement_solution): the task is not dispatched until the block is complete (see above). Until then it waits behind an `experiment_registration` gate that names the missing fields. After merge it waits for Online, then shows as **Verifying** with `window.start` / `window.end` set. Stella writes `phase`, `phase_history`, `prs`, `fix_round` and `window.start` / `window.end` itself. Do not edit them. Outcomes (`verified`, `fixing`, `kept_new_hypothesis`, `reverting`) are set from the task page's Experiment panel or with `experiment_set_outcome(project_key, task, outcome, verdict?, learning?, follow_up_task?)`, not by writing `phase`. While Verifying, the implementing agent is woken daily (09:00), after each production deploy snapshot and at `window.end`; it records each reading with `experiment_record_reading(project_key, task, values={"primary": ..., "diagnostics": {id: v}, "guardrails": {id: v}}, measured_at=<ISO with tz>, source=...)` (appends to `result.readings`, updates `result.after` / `guardrails_after`). `experiment_set_outcome` posts the verdict as a task comment and writes evidence on `hypothesis_insight`; for `reverting` Stella starts a revert PR run on the task.

```json
"experiment": {
  "kind": "technical | product",
  "hypothesis": "If we <change>, <metric> moves from <baseline> to <target>, because <reason>",
  "hypothesis_insight": "STE-<theory insight slug>",
  "primary": {"metric": "<key result or Metric reference>", "direction": "lower|higher",
              "baseline": 0.0208, "baseline_window": "2026-W47", "baseline_source": "...",
              "target": 0.002, "kill": 0.01, "decide_by": "7 days after Online"},
  "diagnostics": [{"metric": "...", "baseline": 0.0, "note": "fast signal, not a gate unless stated"}],
  "guardrails": [{"id": "p95", "metric": "origin_p95_ms", "direction": "lower", "baseline": 890,
                  "tolerance_kind": "max_ratio", "tolerance_value": 1.1}],
  "window": {"length_days": 7, "start": null, "end": null, "min_samples": "...", "checks": "..."},
  "outcomes": {"verified": "...", "fixing": "...", "reverting": "..."},
  "early_kill": ["<rule that ends the experiment before window end>"],
  "max_fix_rounds": 2,
  "flag": {"name": null, "how_to_disable": "..."},
  "phase": "pre_registered",
  "registered_at": "<ISO timestamp with offset>",
  "amendments": [{"at": "<ISO>", "what": "...", "why": "..."}],
  "result": {"after": null, "measured_at": null, "guardrails_after": {}, "readings": []},
  "verdict": null,
  "learning": null,
  "decision": null,
  "removal_task": null
}
```
Notes on the block (spec: wiki STE-1524): `phase` carries the lifecycle (`pre_registered -> implementing -> merged -> online -> verifying -> verified | fixing | kept_new_hypothesis | reverting -> reverted`; Stella writes it). Registration is not edited: changes before work starts go into `amendments` with a reason; after merge nothing in `primary`, `guardrails`, `window` or `outcomes` may change. Default `window.length_days` for kind 1 is 7. `removal_task` is the slug of the removal task Stella files on a kill (due in 14 days). `kind` is `technical` (kind 1, block on the implementation task) or `product` (kind 2, block on its own experiment task, with the implementation tasks as predecessors).

**Neutral outcome.** After `max_fix_rounds` a neutral result (`inconclusive`) is not auto-reverted. To keep it, register a new `results.experiment` (new `registered_at`, thresholds, guardrails, window) on a follow-up task, then call `experiment_set_outcome(..., outcome="kept_new_hypothesis", follow_up_task=<slug>)`; the old task closes done as kept. No new registration within 3 days of the verdict: the kill path runs (flag off or revert PR, removal task). Neutral counts as fail unless it is groundwork a named open task depends on.

**Kind-3 follow-ups** (cleanup after deploy, prod smoke check, backfill; no threshold, no experiment block): create a normal task with `create_task(..., predecessor_slugs=[<change task>])` and no `results.experiment`; it starts when the predecessor is Online (repo setting "Task done when = Online", or a per-task trigger). For data or schema work prefer a migration.

`verdict` is one of `supported`, `refuted`, `inconclusive`, `guardrail_breach`. `learning` is one line ("We observed ..., so we will ..."). `decision` is a decision slug if the verdict changed the plan.

**Feature flags (`results.experiment.flag.name`).** A change under experiment ships behind a flag when the app can flag it, so a kill turns it off at once without a revert deploy. Flags are plain on/off switches, global or for one project (a project flag overrides the global one); there are no percentage rollouts or targeting. Unknown flags are off. Code checks them with `flag_enabled("name", project)`, templates with `{% load flags %}{% flag_enabled "name" as on %}`.
- `get_feature_flags(project_key, owner_task?)` lists the project's flags and the global ones: `name`, `scope`, `enabled`, `owner_task`, `changed_by`, `changed_at`, `last_reason`.
- `set_feature_flag(project_key, name, enabled, reason, owner_task?, project_scoped=false, description?, agent_email?)` turns a flag on or off. `reason` is required. To create a flag, pass `owner_task` (the experiment task's slug); it is global unless `project_scoped=true`, and its name is written to the task's `results.experiment.flag.name` when that is empty. Only callers working on the owner task (its owner, a project admin, its assignee, the handed-off user or the agent of an active run) may change a flag, and `project_key` must be the owner task's project. Every change is posted as a comment on the owner task.

**create_task()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| project_key | Yes | str | Project key |
| title | Yes | str | Task title |
| task_activity_name | No | str | Activity type name. Omit, pass `null`, or pass blank for a passive/manual task with no activity. |
| summary | No | str | Summary |
| description | No | str | Description |
| content_type | No | str | Linked content type (requires exactly one of `content_slug` or `content_id`) |
| content_slug | No | str | Linked content slug; only for models with a slug field |
| content_id | No | int | Linked content primary key; required for slug-less models |
| assigned_to_email | No | str | Assignee email |
| parent_slug | No | str | Parent task slug |
| predecessor_slugs | No | list[str] | Predecessor task slugs |
| parameters | No | dict | Task parameters |
| repo_connector_id | No | int | Repository connector for coding activities; defaults from activity metadata when configured |
| dispatch | With a handler-backed activity | bool | Required when `task_activity_name` names an activity with a handler (`quickfix`, `implement`, ...): `true` starts the run now, `false` files the task with its activity attached and starts nothing until `dispatch_task`. Leaving it out is refused, so a forgotten argument never starts a run. Without an activity it may be left out. |
| priority | No | str \| int | `none`, `low`, `medium`, `high`, `critical` or 0-4. Sets the priority by hand (`priority_source="manual"`). Omit it to inherit from the linked goal. |
| priority_reason | No | str | Why this priority; optional on create, kept on the task. |
| due_date | No | str | Calendar day the task is due, `YYYY-MM-DD` (e.g. `2026-12-11`). Stored as written. |

When `task_activity_name` is omitted, MCP creates a passive task: `activity = null`, `activity_title = null`, `activity_status = null`, and `status` is the organization's default open task status. Passive task lifecycle is board-status driven: `start_task` moves to default In Progress, `complete_task` moves to default Closed and sets progress/results, `fail_task` moves to default Blocked with Open fallback, and `cancel_task` moves to Closed with `error_message="Cancelled"` (plus a `closure` block).

When an activity delegates to an assignee, pass an internal agent as `assigned_to_email` and use `get_agent_profiles(activity_name=...)` first to check runnability and eligible repositories. Handler-backed tasks need an explicit `dispatch`: `dispatch=true` returns `dispatched: true`; passive tasks and `dispatch=false` return `dispatched: false`. An agent assignee without an activity still gets an `agent_prompt` task that starts unless `dispatch=false`.

**File a coding task now, dispatch it later.** `create_task(task_activity_name="quickfix", dispatch=false)` files the task with its activity; nothing runs (`dispatched: false`, `activity_status: "pending"`, no agent run), and nothing starts it on its own (a predecessor closing or its parent progressing leaves it alone). The assignee and repository are optional now and checked when it is dispatched: the payload's `dispatch_blockers` lists what `dispatch_task` would still refuse (empty when it is ready, e.g. with `assigned_to_email=<agent>` and `repo_connector_id=...`). For an unassigned task, assign the agent first with `update_task(assigned_to_email=<agent>, repo_connector_id=...)`; the repository can be left out when the task links one or the agent may use exactly one. The task stays To Do until `dispatch_task(project_key, slug)` starts it. A plain task can get its coding activity without starting it through `update_task(task_activity_name=..., dispatch=false)`. `get_task_activities` reports `supports_passive_backlog: true` for every activity and `supports_deferred_dispatch: true` for handler-backed ones; `auto_dispatch_on_create` says the activity runs when filed with `dispatch=true`.

**dispatch_task(project_key, slug)**
Starts the activity of a task filed with `dispatch=false`, exactly like an immediate dispatch, and returns the task with `dispatched: true` (a coding dispatch becomes an MCP task for clients that declare the extension, like `create_task`). The activity's dispatch checks run at this point: the task needs an agent assignee allowed to use its repository (an unassigned task is refused until `update_task(assigned_to_email=...)`), and the task's linked repository, or the agent's only one, becomes the run's repository. Refused for tasks without an activity, activities without a handler, closed tasks, tasks already dispatched (an agent run exists or the activity is past pending) and tasks handed off to a user's own coding agent. `start_task` never dispatches: it only moves the status.
The payload names the run: `run_id` once it exists, else `run_pending: true` while the activity prepares it (usually a minute or two); poll `get_task` until `latest_run_id` is set and load it with `get_agent_runs(run_id=...)`. `executor` (`kind` `agent` or `person`, `email`) says who works on it; a person has no run (`run_id: null`, `run_pending: false`). `runtime_profile_id` (ids from `get_agent_profiles`) picks the agent's runtime for a coding task.

**get_task(project_key, slug)**
One task, same shape as a `get_tasks` item with `include_results=true` and `include_description=true`, plus `latest_run_id` / `latest_run_status` (its newest agent run, `null` without one) and `executor` (`kind` `agent` or `person`, `email`; `null` when unassigned).

**get_task_history(project_key, slug, limit=20)**
Who changed what the task is or who works on it, newest version first: `versions[]` with `version`, `created_at`, `actor` / `actor_name` / `actor_is_agent`, `via` (`web:<view>`, `mcp:<tool>`, `system`), `summary` and `changes[]` (`field`, `label`, `before`, `after`). Status and progress are not versioned. Read scope; `limit` 1-100.

**get_task_history(project_key, slug, limit=20)**
Who changed what the task is or who works on it, newest version first: `versions[]` with `version`, `created_at`, `actor` / `actor_name` / `actor_is_agent`, `via` (`web:<view>`, `mcp:<tool>`, `system`), `summary` and `changes[]` (`field`, `label`, `before`, `after`). Status and progress are not versioned. Read scope; `limit` 1-100.

**watch_task(project_key, slug)** / **unwatch_task(project_key, slug)**
Opt in to (or out of) the notifications of a task you do not own. Only a task's owner (else its assignee) is notified when work waits; as a watcher you also get an in-app notification when an input request is opened, the task waits for input, is blocked or is closed, and for top-level comments by others. People and external agents also get an email under the usual task-notification throttles; internal agents get the in-app row only and are never woken, so an agent that watches should read `get_tasks(watching=true)`.
- Returns `{ok, changed, watching, watcher_count, notified_as_owner, task}`. Both calls are idempotent; `changed` says whether anything changed. `notified_as_owner=true` means you are notified anyway.
- Watching changes nothing about the task and does not let you answer its input requests. It needs write scope, project membership and a credential that identifies a user.

**follow_task(project_key, slug, until="done")**
Follows a task to a target state instead of polling `get_task`. `until` is `plan_reviewed` (the newest plan of an `implement` / `implement_solution` task was approved or rejected; `task.plan_review.latest` has the decision and the reviewer's message), `merged` (the PR merged), `online` (the merge is live; a repository without an online check stops at deployed) or `done` (the task succeeded, or a passive task closed). Read scope.
- `wait_seconds` (0-50, default 0) holds the call open until `status` leaves `working` or the time is up: a plain client waiting for a reviewer just calls again while it is `working`.
- Returns `{slug, until, status, reached, is_error, status_message, poll_interval_ms, task}`. `status` is `working`, `completed` or `cancelled`. `completed` with `is_error=true` means the work failed on the way: activity error, PR closed without merge, or deploy failed. A CI failure stays `working` because the coding agent reworks it. `status_message` is the activity status plus the PR stage, e.g. `Waiting for Human Input · PR #208: CI running`.
- **MCP Tasks.** Clients that declare the `io.modelcontextprotocol/tasks` extension on protocol 2026-07-28 get a native MCP task instead (`resultType: "task"`, `pollIntervalMs` 30000). Claude Code then runs it in the background, lists it in `/tasks` and hands you this payload when the target is reached, so you need no watch routine or repeated `get_task` reads. This needs Claude Code 2.1.304 or later (2.1.331 in VS Code and Desktop). One-shot `claude -p` runs, and plugin or `.mcp.json` servers in cloud sessions, get no tasks: they get the plain snapshot above, so call again after `poll_interval_ms` until `status` is no longer `working`.
- `create_task` and `update_task` calls that dispatch a coding activity (`dispatched: true` with a `repo_connector_id`) also become an MCP task for such clients. That task follows the task to `done`. Every other call returns its usual result.
- The MCP task id works only for the credential that created it. Another credential gets `Task not found` (-32602). `tasks/cancel` stops the follow-up but not the Stella task; use `cancel_task` for that. `tasks/update` is accepted but has no effect, because a follow-up never asks for input.

**update_task(project_key, slug, ...)**
Accepts: `title`, `summary`, `description`, `status_name`, `progress` (0.0-1.0), `assigned_to_email`, `results`, `error_message`, `parameters`, `pr_url`, `pr_number`, `branch`, `pr_state`, `task_activity_name`, `dispatch`, `repo_connector_id`, `clear_repo_connector`, `priority`, `priority_reason`, `due_date`, `clear_due_date`

- `priority` (name or 0-4) overrides the priority by hand and **requires** `priority_reason`; without one the whole call is refused and nothing is saved. The task then reports `priority_source="manual"`, and its version history (`TaskChange`) records the new priority with the reason.
- `due_date` (`YYYY-MM-DD`) sets the due date and `clear_due_date=true` removes it; `null` keeps it. Like priority it is a governance field (task owner or project admin) and lands in the version history.

- `results` is shallow-merged into the stored results: keys you pass replace that key, omitted keys stay, a key passed as `null` is removed.
- `pr_url`, `pr_number`, `branch`, `pr_state` are written into `results.github`, which the task page reads to show the linked pull request. A `pr_url` the task does not have yet is reported exactly like `agent_record_pr`: `results.github` starts over for the new pull request (the pipeline at "CI running"), a `pull_request` source in a repository the project's GitHub connector covers is linked so Stella closes the task when the PR merges, and a task in a person's work step moves on to its merge gate (or code review). The same `pr_url` again only adds the fields you send. A `pr_url` inside `results.github` counts the same way. A coding task waiting at a gate, shipping or verifying keeps the pull request it is landing: a different `pr_url` is refused there, and so is a call that reports a new pull request and closes the task (`status_name`) at once.
- Stella's own facts are refused, and the error names the key: `results` keys `gate_resolutions`, `ci`, `handoff` and `github.observed_merge` / `github.observed_close` / `github.head_sha` / `github.pipeline`. `pr_state` is recorded but decides nothing: only the poll's record says a pull request is merged or closed. Sending back the value `get_task` returned is fine. `activity_status` cannot be set: the task's activity sets it.
- `status_name` with a closed status on an activity task asks the activity, like `complete_task`. Nothing of the call is saved when it is refused, it is refused together with `assigned_to_email` (make two calls), and an error says so when the task stays as it was.
- `assigned_to_email` of a person (or empty) on a coding task an agent run works on cancels the run, not the task: when the run has stopped, the current step becomes that person's (`activity_status` "Manual") on the same branch and pull request.
- Every change bumps `updated_at`, so the edit shows up in `get_tasks(updated_after=...)`.
- `repo_connector_id` alone links the task to one of the project's repository connectors, or changes the linked one; `clear_repo_connector=true` unlinks it. `null` (or leaving both out) keeps the current repository. The id must be an enabled GitHub repo connector of the project (or its workspace core project), otherwise the error lists the valid ones. Changing the repository never starts or dispatches the task; a stored `repo_connector_id` activity parameter follows the new value.
- `runtime_profile_id` makes a coding task's runs use that runtime of its agent assignee (ids from `get_agent_profiles`); stored in `parameters.agent_overrides`, never dispatches, refused for a person assignee.
- `task_activity_name` turns a task without an activity into an internal coding task and dispatches it, exactly like `create_task` with that activity: `quickfix` or `implement` for a standalone task, `quickfix` for a task on feedback, `implement_solution` for a task on a solution. The assignee (`assigned_to_email` or the current one) is a coding agent (`get_agent_profiles`) allowed to use the repository, or a person, whose task enters its first work step as `activity_status: "manual"` and starts no agent run. `repo_connector_id` can be left out when the agent may use exactly one repository; otherwise the error lists the choices. `parameters` then become the activity's parameters, and the response has `dispatched`. `dispatch` is required with `task_activity_name`: `dispatch=true` starts the run, `dispatch=false` attaches the activity without starting it (`dispatched: false`); `dispatch_task` starts it later. Without `task_activity_name`, `dispatch` is ignored (`true` or `false`): an edit of text, priority or any other field never starts a run.
- Refused for closed tasks, tasks that already have an activity, a queued or running agent run, or a handoff to a user's own coding agent. A failed conversion also rolls back the other field updates of the call.
- Who may change what follows the task field policy: the task owner and project admins change the definition (title, summary, description, parameters, predecessors, activity, repository), the owner, the assignee and project admins change status, progress, results and PR fields (an owner resets a wrong status with `update_task(status_name="to_do")`). A refused field fails the call with an error that names `propose_task_change`.

**propose_task_change(project_key, slug, reason, title?, summary?, description?, parameters?, predecessor_slugs?, agent_email?)**
Suggests a change to a task's definition when you are not its owner, e.g. as the assigned coding agent with better guidance. Pass only the fields you change, with their full new values, and `reason`. The task's owner (or the project owner for ownerless tasks) is notified and decides. Nothing changes until then, and your run keeps going on the current definition. Status, progress, results and PR fields are never proposed: write them with `update_task`.

**get_task_change_proposals(project_key, slug, status="pending")**
Lists suggestions (`pending` or `all`) with `proposal_id`, `proposer`, `reason` and a `diff` per field: `base` (when suggested), `current`, `new`, `changed_since`.

**decide_task_change_proposal(project_key, slug, proposal_id, decision, note?, agent_email?)**
`decision` is `accept` or `reject`. Only the task owner, a parent task's owner and project admins decide. Accepting applies only the suggested fields. When a run of the task is active, its agent gets a task comment and `agent_heartbeat` lists the change under `task_definition_changes`. `note` goes to the proposer.

**agent_review_pr(project_key, event, body, slug?, pr_url?, pr_number?, comments?, commit_id?, agent_email?)**
Posts a formal review through the GitHub Reviews API as the `stellacx-bot` GitHub App, so an agent can request changes on or approve a PR its human counterpart authored (GitHub forbids that from the author's own account). Use it instead of a plain PR comment when you review a PR.
- Locate the PR with `slug` (the task's linked PR from `results.github` or the PR source), `pr_url`, or `pr_number` (enough when the project has one GitHub repository connector). Only repositories one of the project's GitHub repo connectors covers can be reviewed.
- `event`: `COMMENT`, `REQUEST_CHANGES` or `APPROVE`. `body` is the summary, required except for `APPROVE`.
- `comments`: inline comments `[{path, line, side?, body, start_line?, start_side?}]`. `line` is the file line number, `side` is `RIGHT` (new code, default) or `LEFT` (removed code), `start_line` makes a multi-line comment. Max 100.
- The review (`url`, `event`, `state`, `inline_comments`, `posted_as`, `reviewer`) is appended to the linked task's `results.github.reviews`; `pr_url` / `pr_number` / `branch` stay. The response never contains a token.
- Needs `mcp:write` on the project. Works outside a coding-agent run. Internal runtimes may pass `agent_email` to attribute the review; an external key always reviews as itself.
- If the server has no App configured, the review uses the repo connector's token and GitHub refuses `REQUEST_CHANGES` / `APPROVE` on that account's own PRs; the error says so.

**delete_task(project_key, slug)**

**State Transitions:**
- `start_task(project_key, slug)` — Transition to in-progress (status only; never starts an agent run). On an activity task the activity decides: a coding task in a person's work step moves to In Progress, one with a live run is unchanged, any other is refused with the tool to use (`retry_task`, `dispatch_task`)
- `dispatch_task(project_key, slug, runtime_profile_id?)` — Start a handler-backed task filed with `dispatch=false`; returns `run_id` or `run_pending` and `executor`
- `retry_task(project_key, slug)` — Start a new run of a coding task in error (failed or blocked run) or shown Running without a live run; owner/assignee or Builder+
- `rerun_failed_checks(project_key, slug, head_sha?, allow_stale_sha=false)` — Rerun the failed GitHub Actions jobs on the tip of the task's PR (e.g. a flaky check) through the project's repo connector, not your own GitHub access. Not `retry_task`: it starts no agent run and changes no status; the new result shows in the task's `ci` block after the next poll. Refuses a failure on a commit that is no longer the PR tip unless `allow_stale_sha=true`, and errors with a `[code]` for no PR, no failed checks, CI already running, non-Actions checks and a connector without `actions: write`. Owner, assignee or project admin
- `complete_task(project_key, slug, results?)` — Mark completed: only for delivered work. A task in error whose PR never merged is refused; use `cancel_task` or `retry_task`. A coding task without a pull request closes as done; with an open pull request it is refused (merge or close the PR first), and so is one with a queued or running agent run, except the Claude cloud session's own run, which ends with the task. Reserved `results` keys are refused as in `update_task`
- `fail_task(project_key, slug, error_message)` — Mark failed
- `cancel_task(project_key, slug, reason?, superseded_by?, note?)` — Close without success: `reason` is `cancelled` (default), `superseded` (needs `superseded_by`, a slug in the same project) or `obsolete`. A task with no live run closes at once as Canceled, keeps its `error_message` and returns a `closure` block; a task with a live run is flagged and stops with it

**Working on a task in your checkout:**
When a user asks you to work on, implement or fix a Stella task ("work on STE-123"), claim it first, the way "Open in…" does in Stella:
- A new coding session that was not started for a task offers one before its first change (the plugin's `SessionStart` hook): on yes, `create_task(project_key, title, description)` and then `claim_task` on the new slug; the session is then linked like any claimed one.
- `claim_task(project_key, slug)` — Needs a person's sign-in. Assigns the task to them (taking it from someone else needs owner/admin rights), gives a plain task the activity its estimate calls for (Quick Fix for XS–S or no estimate, Implement with a planning step for M–L) and enters its work step (`activity_status` "Manual"). Returns the task plus `work_on_it`: `prompt` (the step, the branch, how to report the pull request), `branch`, `repo`, `marker`. Refused for a closed task and while a Stella agent run works on it; a task at a gate is only reassigned (`work_on_it.note`).
- Follow `work_on_it.prompt`: work on its branch, open the pull request, then report it with `update_task(pr_url=…)` or `agent_record_pr(..., slug=…)`. Stella then takes the task through review, merge and deploy.
- `get_task` shows `claim_hint` on a task you can claim, and `work_on_it` on one that is already yours in a work step. The MCP prompt `work_on_task(project_key, slug)` asks for the same.

**Working on a coding task as its executor:**
The coding tools accept only the task's executor: a Stella agent in its running run on the task, or the person the task is assigned to while it waits in their human work step (`activity_status` "Manual", after `claim_task` or "Open in…"). A person's own agent passes the task's `slug`; anyone else is refused.
- `agent_record_pr(project_key, agent_email, pr_url, title?, slug?)` — Link the pull request you opened from your own checkout (`git push`, `gh pr create`). It must be in the task's repository. Same effect as `update_task(pr_url=...)`. At a planning step it skips the plan.
- `submit_plan_for_review(project_key, agent_email, plan_md, slug?)` — At a planning step (`implement`, `implement_solution`). Who approves the plan follows the activity's policy, shown as `plan_review.policy` on `get_task`. Under `self_ok`, a person working in their own client gets the plan approved there first (plan mode); submitting it is then the approval: the result has `self_approved: true` and the task is already in its implementation step, so implement right away. Otherwise (`independent`, or a Stella agent's plan) the plan review gate opens for someone else, and the submitter cannot resolve it. Do not ask the person to tell you it was approved. Instead, wait with `follow_task(project_key, slug, until="plan_reviewed", wait_seconds=50)`, calling again while `status` is `working`. Then read `task.plan_review.latest`: implement when it is `approved`; when it is `rejected`, revise the plan with the reviewer's `message` and submit it again.
- `submit_pr_for_review(project_key, agent_email, pr_url?, slug?)` — At an `implement_solution` implementation or rework step: records a new `pr_url` and opens the code review gate.
- `agent_push_branch` / `agent_open_pr` — Only for a Stella agent's run with a workspace on the Stella server. A person is refused with what to do instead.
- Restart and Resume on a coding task's run page go through the task's activity: only while the task is in error, like `retry_task`.

**Task Metadata:**
- `get_task_activities(content_type?, project_key?)` — Available activity types with handler metadata, dispatch/delegation flags, parameter schema, repository requirements, default connector, cardinality, supported trigger kinds, passive-backlog support (`supports_passive_backlog`, true for every activity) and `supports_deferred_dispatch` (handler-backed: `dispatch=false` now, `dispatch_task` later)
- `get_task_statuses(project_key?)` — Configured status values

**Task Attachments:**
- `get_task_attachments(project_key, slug)` — Return attachments available to a task, including parent task and linked feedback context.
- `get_task_health(project_key, slug, window_days?)` — Post-deploy health snapshots of a task (`results.health`: 5xx share and origin p95 before the deploy, after Online and during the deploy, with `status` `ok`/`unavailable`/`error`, plus `connector_id`/`zone_name` of the Cloudflare connector measured). With `window_days` (1-30) also returns the summed Cloudflare window ending now (`edge_5xx_ratio`, `origin_ms_p95`, 5xx outside deploy windows) or `window_error`. The numbers come from the task project's own Cloudflare connector (see "Cloudflare analytics connector"); without one, snapshots record `unavailable` ("No Cloudflare connector configured for this project"). There is no server-wide fallback token.
- `create_task_attachment(project_key, slug, text?, upload_id?, filename?, title?, agent_email?)` — Attach a deliverable to an existing task. Provide exactly one of `text` or `upload_id`. Text mode stores markdown directly and defaults `filename` to `proposal.md`; use optional `title` to override the display title. Upload mode consumes an `upload_id` from `request_upload_url` plus the multipart upload flow.

**Input Requests:**
- `get_task_input_requests(project_key, slug, statuses?, include_messages?)` — Get pending input requests
- `respond_to_input_request(project_key, request_id, message?, form_data?, resolve?)` — Respond to request
- `add_input_request_message(project_key, request_id, message, sender_type?, sender_email?, form_data?)` — Add message to conversation thread

## Complexity estimates

Record a task's size with `submit_complexity_estimate(project_key, task, level, source, rationale?, actuals?)`: `level` is `XS`, `S`, `M` or `L` (not story points); `source` is `human` (your or a person's estimate, e.g. when filing), `plan` (with your plan, after `submit_plan_for_review`) or `actuals` (at conclusion, with optional `actuals={"files", "loc", "migrations", "apps": [...]}`). `guess` is refused: Stella records it when `claim_task` / "Open in…" attaches Quick Fix to a task with no estimate. Events append to `results.estimate.events`; never write `results.estimate` with `update_task` (refused). Every task payload shows the current estimate (latest event) as `estimate`, `null` when none was recorded; `results.estimate.latest_by_source` keeps the latest of each source. The latest `human` / `plan` / `guess` estimate (never `actuals`) picks the activity a claim attaches; naming `quickfix` for an M or L task is refused (use `implement`, or record a smaller estimate first). An `implement` task estimated L waits after its plan approval for a split (`waiting` on its `split` gate, no implementation step); if your plan shows the work is smaller, record `submit_complexity_estimate(source="plan", level="XS"|"S"|"M")` and the implementation step starts (`resumed: true`). Otherwise recording an estimate never dispatches or changes the activity.
