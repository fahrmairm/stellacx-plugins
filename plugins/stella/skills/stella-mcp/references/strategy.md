# Strategy entities: goals, metrics, insights, opportunities, solutions, personas, decisions

Tool reference for the innovation funnel entities. Part of the `stella-mcp` skill; start with its `SKILL.md`.

## Goals

**get_goals()**
Returns all goals with: id, slug (the same value as id, e.g. `STE-87`), object_id, app_label (`goals`), model (`goal`), url (the goal's page), title, summary, type, status, priority, progress, parent_slug, opportunity_slugs, solution_slugs, tag_names, key_results_count, `key_results` (each with id, title, `metric` free text, target/current value, progress, ..., `metrics`) and `metrics`.
`metrics` (on the goal and on each key result) lists the assigned Stella metrics as `{slug, name, unit, current_value, latest_measured_at, value_count}`; read the full history with `get_metrics(include_history=True)`.
`object_id`, `app_label` and `model` are the comment target: `create_comment(app_label="goals", model="goal", object_id=...)`, or pass the goal's `slug` instead of `object_id`. `create_goal` and `update_goal` return the same identity fields (`id`, `slug`, `object_id`, `app_label`, `model`, `url`).
Each goal also returns `experiment` (its metric block, or `null`) and `experiment_registration` (`{complete, missing}`, or `null`).
Each key result returns `has_recorded_value` (an assigned metric has a value; a recorded 0 counts) and `baseline_status`: `recorded`, `deferred` (awaiting its data source: marked "no baseline yet", with `baseline_deferred_reason` and `baseline_deferred_at`) or `missing`. `key_results_without_value` counts the goal's missing key results (neglected); `key_results_awaiting_source` counts its deferred ones, which are not neglected. Report a deferred key result as awaiting source, never as stale, and never record 0 for it.

**create_goal()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| title | Yes | str | Goal title |
| summary | No | str | Brief summary |
| description | No | str | Detailed description |
| goal_type | No | str | GoalType name. The default type is used only when it is omitted; an unknown or empty name is refused with the valid names |
| priority | No | int | 0-4 (NONE, LOW, MEDIUM, HIGH, CRITICAL) |
| start_date | No | str | ISO date string |
| end_date | No | str | ISO date string |
| parent_slug | No | str | Parent goal slug |
| opportunity_slugs | No | list[str] | Link to opportunities |
| solution_slugs | No | list[str] | Link to solutions |
| tag_names | No | list[str] | Create/link tags |
| key_results | No | list[dict] | Fields: title (required), summary, description, metric, target_value, current_value, progress, target_value_type (NUMBER, PERCENTAGE, CURRENCY, BOOLEAN, RATING), measurement_frequency (DAILY, WEEKLY, MONTHLY, QUARTERLY, YEARLY, CUSTOM), result_type (OUTCOME, PROCESS), start_date, end_date, rank, custom_fields, additional_properties, `metric_slug` (bind an existing metric of the project), plus `baseline` (with optional `baseline_measured_at`) or `no_baseline_reason` (below); `update_goal` also takes `id`. There is no `unit`: use target_value_type, or name the unit in `metric` |
| experiment | No | dict | The goal's metric block (below) |

Every invalid value is refused with the field and its valid values (goal types, statuses, priorities, key result fields and choices, experiment keys and directions, project metric slugs). Nothing falls back to a default.

`experiment` has the same shape as a task's `results.experiment`, so a goal can carry the metric rule (metric, baseline, success and kill thresholds, guardrails) before work starts:

```json
{"primary": {"metric_slug": "STE-12", "direction": "increase", "unit": "%",
             "baseline": {"value": 1, "measured_at": "2026-11-26", "source": "get_metrics"},
             "target": 4, "kill": 1},
 "guardrails": [{"metric": "Error rate", "direction": "decrease", "ceiling": 0.02}],
 "owner": "vega@example.com", "due_date": "2027-01-15", "window": {"length_days": 28}}
```

- `metric` is a label; `metric_slug` binds a metric of the project (its name fills `metric`). `direction` is `increase` or `decrease`.
- Numbers (baseline, target, kill, tolerances) must be numbers; dates are ISO.
- `kill` is continuous: the verdict is `killed` as soon as the metric is at or past it. For a mid-course rule such as "kill if EUDR parity is below 50 % by 15 Mar", use a dated kill checkpoint instead of `kill: -1`:
  `"kill_checkpoints": [{"by": "2027-03-15", "must_reach": 50, "note": "EUDR parity"}]`. It kills only after the end of `by` when the metric has not reached `must_reach` (for `decrease`: is still above it). A checkpoint can check another metric of the project than the primary one: add its `metric_slug` (and `direction`, default the primary's), e.g. `{"by": "2026-12-18", "must_reach": 1, "metric_slug": "DC3-200", "note": "written pilot commitment"}`. Add `"kill_trajectory": "linear"` to also kill when the metric falls behind the line from the baseline through the checkpoints. The weekly review shows the next checkpoint.
- Guardrail tolerances: `tolerance_value`, `ceiling`, `floor`, `failure_count_ceiling` or `bound`. Targets, kills and `bound` may be text such as "at most 979 ms" or "under 0.2%" (or `{"comparator": "at_most", "value": 979, "unit": "ms"}`); unreadable text is listed in `missing`.
- A guardrail nobody measures yet stays in the block with `"awaiting_source": "<why, who feeds it>"`, never in `notes`. `create_goal` / `update_goal` return `warnings` for a non-optional guardrail without a data source (no metric, or a metric that never had a value) and not marked; `get_goals` counts `guardrails_without_source` and `guardrails_awaiting_source`.
- A block with parts missing is saved as a draft. The response's `experiment_registration` lists `missing`; it is `complete` with primary metric, direction, baseline, target, kill (or a kill checkpoint) and one guardrail with a tolerance. `window` is optional for goals.
- The description stays free text next to the block.
- `computed` is Stella's advisory verdict (below). Stella writes it; a value you send is ignored and listed in `experiment_registration.ignored_keys`, so you can send back the block `get_goals` returned.

**Computed verdict and weekly review** (read tools, only while the project flag `experiment-review` is on)

When `primary.metric_slug` (and the guardrails' `metric_slug`) bind project metrics, Stella computes a verdict from their latest `record_metric_value` values after each new value and at least daily, and stores it as `computed` in the block of goals and tasks (`results.experiment` on an experiment task, `results.verification` on a coding task's custom check). Verdicts: `verified` (target met, guardrails hold, window long enough), `killed` (at or past kill, or a guardrail broken), `continue`, `needs_decision` (unbound, incomplete, data older than 48 h, or decision date passed). `maps_to` names the matching `experiment_set_outcome` verdict. It is advisory: it never sets an outcome, closes or reverts anything.

- `get_experiment_verdict(project_key, subject)`: one goal or task slug, computed now: `verdict`, `maps_to`, `reasons`, `primary` (baseline, current, target, kill, `delta_vs_target`), `guardrails` (`holds`), `data_as_of`, `decision_date`, `days_left`, `change_vs_last_week`.
- `experiment_bind_metric(project_key, slug, primary_metric_slug?, guardrail_metric_slugs?, diagnostic_metric_slugs?, guardrail_awaiting_source?)`: bind metrics to a goal's or task's block without resending it. `guardrail_awaiting_source` (`{"<address>": "<why no data yet>"}`, `null` clears) marks a guardrail nobody measures yet instead of parking it in `notes`. Guardrails / diagnostics as `{"<index, id, label or metric name>": "<metric slug>"}`. Binds only an empty `metric_slug` (a rebind is refused); leaves baseline, target, kill, hypothesis and amendments as stored and records no amendment (it binds the registered copy, `registered_goalposts`, too); returns `bound`, `primary_bound` and the recomputed `computed`.
- `amend_experiment_registration(project_key, slug, changes, reason)`: a human project admin corrects an experiment task's registered goalposts (`changes` with `primary`, `guardrails` or `early_kill`) before its window opens; agents are refused (ask a person). Stella updates the block and `registered_goalposts` and appends `{at, what, why, by, before, after}` to `amendments`. Refused once the window opened or a verdict is stored (register the corrected hypothesis on a follow-up task: `kept_new_hypothesis`) and on a custom check (`results.verification`).
- `get_weekly_review(project_key, week?)`: every active goal and experiment task as such rows (a coding task's custom check is verification and is not listed), "needs decision" first, plus `coverage` (share with a complete, bound block and a fresh verdict), `active_count`, `unbound_count`, `no_block_count`. `week="YYYY-Www"` returns a past week's snapshot. `compact=true` writes each row as one line (`columns`: `slug | verdict | bound | phase | decision_date | data_as_of | reasons | title`) with the reasons keyed once under `reasons`: use it to list every active row without the result being cut. Filters `verdict` (or `no_block`), `bound=false` (the unbound rows) and `kind` (`goal`/`task`) leave the counts as they are; rows are paged with the list envelope (`items_key="rows"`, follow `next_offset`). The same review is the page `/experiments/review/`.

**update_goal(slug, ...)**
All create_goal params + `status`, `progress`, `add_*_slugs`, `remove_*_slugs`. An omitted argument leaves the goal unchanged. `experiment` replaces the stored block (`{}` removes it). `add_tag_names` / `remove_tag_names` add or remove tags and keep the others (see "Tags" in platform.md); the result has `tag_names`.

**Key result baselines.** Give every key result its first value when you create it: `baseline` (a number; **0 is a valid baseline**) is recorded as a measurement on the key result's metric at `baseline_measured_at` (ISO with a timezone; default now; a value already stored at that time is refused). **When the metric already exists, pass its `metric_slug`**: it becomes the key result's metric and no new one is created; without `baseline` no value is written. Only a key result with no metric and no `metric_slug` gets a new `custom` metric, named after its `metric` text (else its title). When the data does not exist yet, pass `no_baseline_reason` instead: no value is written and the key result stays flagged as unmeasured. Never invent a value. A key result with neither is still created; the result then lists it in `baseline_prompt` (`{message, key_results: [{key_result_id, title}]}`). Both return `key_results: [{id, title, metric_slugs}]`. `update_goal(key_results=...)` takes the full list: an item with `id` updates that key result in place (metrics, history and deferral stay; no need to re-send `metric_slug`), an item without `id` creates one, a key result left out is deleted (its metric stays). A new `baseline` on a key result that has a value is refused (same value at the same `baseline_measured_at` is skipped): use `record_metric_value`.

**set_key_result_baseline(key_result_id, value=None, measured_at=None, source=None, notes=None, no_baseline_reason=None, clear_no_baseline=False)**
Records an existing key result's first value, marks it "no baseline yet" (awaiting its data source: not counted as neglected, and left out of the health score's `measured` check for 90 days), or clears that mark when the source has arrived but nothing is measured yet (`clear_no_baseline=True`; the key result counts as missing again). Pass exactly one of `value` / `no_baseline_reason` / `clear_no_baseline`. Returns the key result as `get_goals` lists it. Later measurements go to its metric with `record_metric_value`.

**delete_goal(slug, force=False)**
Set `force=True` to delete children/key_results.

---

## Metrics

Metrics hold values over time, e.g. an experiment's metric, its baseline and every later measurement. Each recorded value is its own point in time; nothing is overwritten. Writes are attributed to the calling account (`owner`, `ActionLog`), so an agent's writes count as agent writes in `get_agent_activity`.

**create_metric()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| name | Yes | str | Unique in the project (case-insensitive), max 100 chars |
| unit | No | str | e.g. `%`, `ms`, `users` (max 50 chars) |
| description | No | str | What is measured and how |
| title | No | str | Display title (defaults to name) |
| metric_type | No | str | MetricType name; default `custom` (values recorded manually or by an agent). Others (`nps`, `csat`, ...) are calculated from sources |
| target_value | No | float | Target |
| direction | No | str | Which change is good news (colours the change indicator): `higher_is_better`, `lower_is_better` (lead time, error rate), `neutral` or `towards_target`; default the metric type's |
| owner_email | No | str | A project member; default is the calling account |
| goal_slug | No | str | Assign the metric to a goal (shows up in `get_goals`) |
| key_result_id | No | int | Assign to a key result (id from `get_goals`) |
| interaction_slugs | No | list[str] | Assign to journeys or journey steps (the journey board shows it there) |
| builtin | No | str | `ready_coding_tasks`: Stella records the daily minimum of the project's ready coding tasks itself (sampled hourly, one value per day, first value at once). One per project; leave `metric_type` out. For a floor ("at least 10 at all times") mark the key result `additional_properties.floor=true` |

Returns id (slug), name, title, url (absolute link to the metric's page), unit, metric_type, target_value, direction (own, or null), effective_direction, owner, goal_slugs, key_result_ids, interaction_slugs (plus builtin and current_value for a built-in metric).

A key result follows the latest value of its only (or primary) metric: `record_metric_value` updates its `current_value` and `progress`.

**record_metric_value()**

A metric with per-entity permissions needs the change bit, as for `update_metric_value`.

| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| metric_slug | Yes | str | The metric's key (`id` from `create_metric` / `get_metrics`, e.g. `STE-12`) or its name |
| value | Yes | float | The measured value |
| measured_at | No | str | ISO 8601 timestamp **with timezone** (`2026-11-21T09:00:00Z`); default now. Backdating is fine |
| source | No | str | Free-text provenance (query, script, dashboard) |
| notes | No | str | Context, e.g. `2 of 3 experiments` |
| source_slug | No | str | Link a Stella source of the same project |
| spread_pct | No | float | Relative spread of the repeated runs behind the value, in percent (e.g. `25`). Pass it for a baseline you measured several times |

The result (and each `get_metrics` history value) carries `spread_pct` and `quality_flags`, a list of `{code, message}`: `empty_source` when neither `source` nor `source_slug` was given, `spread_over_tolerance` when `spread_pct` is wider than the relative tolerance (`tolerance_value` / `baseline`) of a guardrail bound to the metric in an active goal or task, `spread_unknown` when such a guardrail exists and no `spread_pct` was given. The value is stored either way; a flagged value is not a trustworthy baseline.

**record_metric_values()**

Loads a history of one metric in one call, all or nothing (STE-2650), e.g. a spreadsheet of weekly KPI values. `values` is a list of at most 200 items `{value, measured_at, source?, notes?, source_slug?, spread_pct?}`, each read like the same parameter of `record_metric_value`, except that `measured_at` (with a timezone) is required per item. Every item is checked first; when any item is invalid (no timezone, a `measured_at` the metric already has or another item repeats, an unknown `source_slug`), nothing is stored. The result carries `stored` (all or 0) and `items`, one per input in order: `index`, `ok`, and `error` or `value_id`, `measured_at` and `quality_flags`. An import counts as one change: key results are updated once, an off-track alert fires at most once (only when the newest item is newer than the latest stored value), and bound verdicts are recomputed once. Use one call per metric.

Returns the point (`value`, `measured_at`, `source`, `notes`, `recorded_by`) plus the metric's `current_value`, `previous_value` and `value_change` (the two latest values by `measured_at`) and `value_count`.

**get_metrics(metric_slug=None, goal_slug=None, include_history=False, history_limit=100, metric_types=None, auto_generated=None, interaction_slug=None)**
`metric_slug` takes the metric's key or its name (the key wins; a name shared by several metrics is refused with their keys, `title` never matches). Returns metrics with id, name, title, url (absolute link to the metric's page), description, unit, metric_type, auto_generated, owner, target_value, direction, effective_direction, current_value, previous_value, value_change, latest_measured_at, value_count, goal_slugs, key_result_ids, interaction_slugs (journeys and steps it is assigned to). Caller-defined metrics (custom KPIs, NPS, ...) come first, then the auto-provisioned touchpoint/interaction metrics (`views`, `visitors`, `engagement`, `starts`, `completions`, `events`), each group by name. `auto_generated=False` lists only the caller-defined KPIs (use it for a first inventory), `True` only the auto ones; the default lists all. `metric_types=["custom"]` restricts to those metric type names. `goal_slug` returns the metrics assigned to the goal or its key results, `interaction_slug` those assigned to that journey or step. Filters combine. `current_value` / `previous_value` / `value_change` come from the two latest measurements by `measured_at`; `value_count` counts all measurements (a calculated metric's last-7/30-day aggregates are not measurements and are neither counted nor listed). `include_history=True` adds `values` (the latest `history_limit` measurements, oldest first; default 100, max 1000), `history_returned` (how many are listed) and `history_truncated` (true when `value_count` is larger: pass a higher `history_limit` for the older ones). `window_values` holds the latest `last_7_days` and `last_30_days` value of a calculated metric (`{value, measured_at}` or `null`); these rolling windows are not in `current_value`, `value_count` or `values`.

**update_metric(metric_slug, ...)**
Fixes a metric without touching its recorded values. Leave a parameter out (`null`) to keep the current value. Same permission model as `create_metric` (project member with `mcp:write`); a metric with per-entity permissions also needs the change bit.
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| metric_slug | Yes | str | The metric's key (`id` from `create_metric` / `get_metrics`, e.g. `STE-12`) or its name |
| name | No | str | New name, still unique in the project (case-insensitive), max 100 chars |
| title | No | str | Display title; `""` falls back to the name |
| description | No | str | `""` clears it |
| unit | No | str | Max 50 chars; `""` clears it |
| target_value | No | float | New target |
| clear_target_value | No | bool | `true` removes the target (not together with `target_value`) |
| direction | No | str | As in `create_metric`, or `inherit` to use the metric type's again |
| metric_type | No | str | MetricType name |
| owner_email | No | str | A project member |
| goal_slugs | No | list[str] | Replace all goal assignments (`[]` removes them) |
| add_goal_slugs / remove_goal_slugs | No | list[str] | Add / remove single goal assignments (not together with `goal_slugs`) |
| key_result_ids | No | list[int] | Replace all key result assignments (`[]` removes them) |
| add_key_result_ids / remove_key_result_ids | No | list[int] | Add / remove single key result assignments (not together with `key_result_ids`) |
| interaction_slugs | No | list[str] | Replace all journey / step assignments (`[]` removes them) |
| add_interaction_slugs / remove_interaction_slugs | No | list[str] | Add / remove single journey / step assignments (not together with `interaction_slugs`) |

Returns the metric as `get_metrics` does, plus `changed_fields`. Each field change saves a new metric version (history in the UI); assignments to other objects (e.g. touchpoints) are left alone.

**update_metric_value(metric_slug, reason, measured_at=None, value_id=None, value=None, new_measured_at=None)** / **delete_metric_value(metric_slug, reason, measured_at=None, value_id=None)**
Correct or delete one wrong manual measurement without deleting the metric (STE-2652). Name the point by its exact `measured_at` or its `value_id` (returned by `record_metric_value` and `get_metrics(include_history=true)`). `reason` is required. Only manual `ALL_TIME` measurements qualify: calculated, plugin-produced or period-window values are refused. Allowed for the metric's owner, the project owner, an organization admin or the person who recorded the value. The old value and the reason are kept as a new metric version; current/previous/change are recomputed, key results whose `current_value` copied the old value are re-derived, and bound experiment verdicts are recomputed. `verdict_windows` (plus a `warning`) lists verdicts already computed over the changed point; the change still applies. `stored_baselines` (plus a `baseline_warning`) lists experiment blocks whose stored baseline is the old value; fix those with `update_goal` / `update_task`. Returns `old_value`, `old_measured_at`, `reason`, `current_value`, `previous_value`, `value_change`, `value_count`, `key_results_updated`, `verdict_windows`, `stored_baselines` (and the corrected point for an update).

**delete_metric(metric_slug)**
`metric_slug` is the key or the name, as everywhere. Deletes the metric with all its recorded values and assignments; this cannot be undone and there is no archive. Use it for a metric created in the wrong project or by mistake; fix anything else with `update_metric`, and a single wrong value with `update_metric_value` / `delete_metric_value`. Needs the entity's delete bit when per-entity permissions are set. Returns `{id, deleted, deleted_value_count}`.

---

## Paging the idea lists

`get_insights`, `get_opportunities` and `get_solutions` page when you pass `offset` (`0` for the first page): the result is then the list envelope `{total, limit, offset, next_offset, truncated, items_key, <items_key>: [...]}` with `items_key` `insights`, `opportunities` or `solutions`, oldest first. `limit` is the page size (default 50, at most 200), and a page is also cut to the response budget (`truncated: true` plus a `note`). Follow `next_offset` until it is `null`: no record is skipped or repeated. Without `offset` they still return the bare list of every record, which a large project (or `include_custom_fields=true`) can make too big to read: page instead, e.g. to read back a whole import.

---

## Insights

**get_insights(source_slug=None, account_slug=None, include_custom_fields=False, external_ref=None, limit=None, offset=None)**
Returns all insights (see "Paging the idea lists") with: id, title, summary, type, status, mandatory, account, interaction_slugs (linked journeys and steps), opportunity_slugs, solution_slugs, source_slugs, task_slugs, tag_names (plus the idea keys below). `account` (`slug`, `name`, `url` or null) is derived from the insight's sources: the one customer account they are linked to (sources without an account are ignored; different accounts give null). `account_slug` (`A-…`) keeps the insights with that account. `create_insight` / `update_insight` return `account` and `interaction_slugs` too; `resolve_slug` on an insight returns `interaction_slugs` next to persona, touchpoint and source slugs.

**create_insight()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| title | Yes | str | Insight title |
| summary | No | str | Brief summary |
| description | No | str | Detailed description |
| insight_type | No | str | InsightType name. Defaults: `pain`, `gain` (observations), `theory` (hypothesis to test; the default), `idea`, `question`. Organizations may add their own. |
| experience_impact | No | float | -2.0 to 2.0 |
| persona_slugs | No | list[str] | Link to personas |
| interaction_slugs | No | list[str] | Link to journeys or journey steps |
| touchpoint_slugs | No | list[str] | Link to touchpoints |
| source_slugs | No | list[str] | Link to sources |
| tag_names | No | list[str] | Create/link tags |
| external_ref | No | str | Import reference (as on opportunities); `experiment` is refused (ADR 0006) |

**update_insight(slug, ...)**
All create params + `status`, `weight`, `emoji`, `add_*_slugs`, `remove_*_slugs`, `related_insight_slugs`. `add_tag_names` / `remove_tag_names` add or remove tags and keep the others (see "Tags" in platform.md); the result has `tag_names`.

**delete_insight(slug)**

---

## Opportunities

**get_opportunities(external_ref=None, include_custom_fields=False, status_type=None, include_size=False, include_delivery=False, delivery=None, limit=None, offset=None)**
Returns all opportunities (see "Paging the idea lists") with: id, title, summary, type, status, the ratings value_customer_score, value_business_score, size_guess (`XS` to `XXL` or null) and effort (the same guess as the older number) (read them back before `update_opportunity` overwrites one), window_start, window_end, insight_slugs, interaction_slugs, source_slugs, solution_slugs, task_slugs, tag_names (plus the idea keys below). `include_size=true` adds `size`, how large each is (as in `get_opportunity`, without hours). `include_delivery=true` adds `delivery`, the verdict of the detail page (STE-2873): `verdict` (`delivered`, `partly`, `in_delivery`, `not_started`, `no_evidence`), `reason`, `solutions` `[{slug, status, kind, outcome}]` (draft tasks, `kind: task`, and `Solution` records, `kind: solution`; `solution_slugs` lists the records only) and `tasks` `[{slug, status, state, online}]` (a draft is one once it is chosen; `state: check` is a validate task and never counts). `delivery="delivered"` keeps only that verdict: one call lists every open opportunity that looks done, with its evidence.

**get_opportunity(slug)**
Full details of one opportunity: description, scores, `size` (its solutions' size, XS to XXL: `label`, `state` `sum` / `range` / `guess` / `none`, `level`, `at_least`, total hours; each entry of `solutions` has its own), size_guess, effort, custom_fields, comment_count, interaction/touchpoint/insight/source/related-opportunity slugs, `solution_slugs`, `task_slugs` (tasks linked to the opportunity itself) and `solution_task_slugs` (tasks linked, primary or additional, to any of its solutions, e.g. their implementation tasks).

**create_opportunity()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| title | Yes | str | Opportunity title |
| summary | Yes | str | Brief summary |
| description | Yes | str | Detailed description |
| insight_slugs | No | list[str] | Link to insights (left out or empty: none) |
| status | No | str | OpportunityStatus name (default: the organization's default status) |
| tag_names | No | list[str] | Set tags (missing tags are created) |
| source_slugs | No | list[str] | Link to sources |
| interaction_slugs | No | list[str] | Link to journeys or journey steps (returned as `linked_interactions`) |
| related_opportunity_slugs | No | list[str] | Link related opportunities of the project (symmetric) |
| task_slugs | No | list[str] | Link tasks of the project (see "Linking tasks") |
| mandatory | No | bool | Mandatory opportunity |
| external_ref | No | str | Import reference; `experiment` is refused (ADR 0006): write a proposed measurement into the description |
| window_start, window_end | No | str | Time window (`YYYY-MM-DD`) in which it can be used, e.g. a campaign; an end before the start is refused |
| confirm_shape, shape_reason | No | bool, str | Override of the shape check (below): file although the shape was refused, with a one-line reason |

One call sets everything: an unknown status, insight, journey, source or task slug refuses it and creates nothing.

**The shape check** (ADR 0008, while the project's flag `judge-idea-shape` is on). A small model reads the title, description and links before anything is written. An opportunity that reads as a known change (`task`) or a fix (`solution`) is refused once: the error names the shape, the reason and the call that fits (`create_task(coding=true)`, or for a fix the problem as an opportunity and the fix on it with `add_solution`). Nothing is created. When the filing is right as it is, call again with `confirm_shape=true` and a one-line `shape_reason`; both are stored in the idea's `additional_properties["shape"]`, and its validate task's triage judges an overridden shape again. No answer within 3 s files it as `unjudged`. An idea the triage later reads as a task is retyped: it closes with status type `filed_as_task` ("Retyped"), and `custom_fields.filed_as_task` and `resolve_slug`'s `filed_as_task` name the coding task.

**update_opportunity(slug, ...)**
| Parameter | Type | Description |
|-----------|------|-------------|
| title, summary, description | str | Basic fields |
| status | str | OpportunityStatus name |
| status_reason | str | Required when `status` parks or declines the opportunity: one sentence that says why. Refused otherwise |
| opportunity_type | str | OpportunityType name |
| value_customer_score | float | Customer value score |
| value_business_score | float | Business value score |
| size_guess | str | Rough guess of the size, `XS` to `XXL`; `""` clears it. Counts until a solution has an estimate |
| effort | int | The same guess as the older number (1 = M, 2 = L, 3 = XL, 4 and 5 = XXL, 0 = none); removes the letter. Not together with `size_guess` |
| insight_slugs | list[str] | Replace linked insights |
| add_insight_slugs | list[str] | Add to linked insights |
| remove_insight_slugs | list[str] | Remove from linked insights |
| source_slugs | list[str] | Replace linked sources |
| add_source_slugs | list[str] | Add to linked sources |
| remove_source_slugs | list[str] | Remove from linked sources |
| interaction_slugs / add_interaction_slugs / remove_interaction_slugs | list[str] | Replace / add / remove linked journeys and steps (response carries `interaction_slugs`) |
| related_opportunity_slugs / add_related_opportunity_slugs / remove_related_opportunity_slugs | list[str] | Replace (`[]` clears) / add / remove related opportunities; symmetric, both sides list each other in `related_opportunity_slugs`. Self-links and unknown slugs are refused. Record a duplicate or merge this way plus a closed status ("Merged" is an org-configured `declined`-type status, `upsert_status`) |
| add_task_slugs / remove_task_slugs | list[str] | Link / unlink tasks (see "Linking tasks") |
| tag_names | list[str] | Set tags (replaces the set) |
| add_tag_names / remove_tag_names | list[str] | Add or remove tags, keep the others; the result has `tag_names` |
| window_start, window_end | str | Time window (`YYYY-MM-DD`, `""` clears); the journey roadmap checks versions against it |
| manual_human_hours, manual_agent_hours | float | Total effort set by hand, in hours of people and of agents; replaces the figure of the guessed size when the roadmap sums up remaining effort. `clear_manual_effort=true` removes both |
| on_roadmap | bool | `true` makes the opportunity a row of its own on the roadmap (`get_roadmap` item of `kind` "opportunity"), `false` removes it, also with a window. Stored null = automatic: a row while it has a window that has not ended |
| roadmap_rank, clear_roadmap_rank | int, bool | Place of the opportunity in the roadmap's order (1 is first; the other initiatives are renumbered); `get_roadmap` projects finishes in that order. Needs an opportunity that is a roadmap item of its own. `clear_roadmap_rank=true` unranks it. The response carries `rank` |

**delete_opportunity(slug)**

**reframe_opportunity_as_solution(slug, problem_slug=None, problem_text=None)**
Turns an opportunity that names a change ("Edge-cache static assets") into a draft task on the problem it solves (ADR 0006). Pass exactly one of `problem_slug` (an open opportunity of the project) or `problem_text` (a new opportunity; first line the title). The draft takes title, summary, description, comments and attachments; the size guess becomes its estimate. The problem takes the value scores, tags, sources, insights, journeys and touchpoints (the draft covers the insights, journeys and touchpoints, see `covers`; its description names tags and sources), metrics, open tasks, goals, decisions and roadmap fields. An open draft or old solution with the same `external_ref` is reused. The original closes with a status of type `reframed` and `custom_fields.reframed_to`; `resolve_slug` on it answers with the draft. The problem has one open check afterwards (`check_slug`): its own, or a new one; none when it is decided or the project files no checks. The original's checks close (`superseded_task_slugs`). Returns `solution_slug`, `solution_is_draft`, `problem_slug`, `problem_created`, `check_slug`, `moved_task_slugs`, `moved_comment_count`, `path` and `url`. Nothing is written when it is refused. The opportunity page's "Turn into solution" button does the same.

**get_value_drivers(opportunity_slug)**
What solving the opportunity is worth per year (ADR 0007): `drivers` (each with `id`, `driver_type`, `basis`, `params`, `confidence`, `ramp_months`, `reason`, `annual` `{low, mid, high}`), `annual_total` and `exposure` (the customer accounts whose sources back the opportunity, with revenue, health and counting sources; without access to accounts only `hidden_account_count`). Figures are signed, before confidence and computed at the time of the call. `annual: null` means an input is missing: `missing` says which. Never report it as 0. `withheld: true` (`annual_total_withheld`) means the figure exists but rests on a single customer account the caller may not open: say it is not shown, never that it is unknown, and do not try to work it out.

**create_value_driver(opportunity_slug, driver_type, params, metric_slug=None, confidence=None, ramp_months=None, reason=None)** / **update_value_driver(driver_id, ...)** / **delete_value_driver(driver_id)**
Take the figures from the project's data or the person. Where neither has one, assume it openly: no `metric_slug`, and `reason` says what the figure rests on (required when `basis` is `assumed`, so always for `recurring_cost`). Never present an assumption as measured. Send only inputs; Stella computes the value. A RANGE is `{"low": .., "mid": .., "high": ..}` (pessimistic, expected, optimistic).

| driver_type | params |
|---|---|
| retention | `reduction` RANGE: share (0 to 1) of the exposed accounts' churn that solving it avoids |
| expansion | `upsell_share` RANGE: share (0 to 1) of exposed revenue gained on top |
| pipeline | `win_uplift` RANGE (0 to 1), and `amount_is_annual: true` or `contract_years`; counts open deals with a confirmed link to the opportunity |
| conversion | `projected` RANGE (rate), `population` per year, `value_per_conversion`, optional `lower_is_better` |
| cost_to_serve | `projected` RANGE, optional `cost_per_unit`, `periods_per_year` |
| recurring_cost | `projected` RANGE (positive; counts as negative value), optional `periods_per_year`; no metric. Lowers the potential only, no solution's return: use `set_solution_running_cost` for that |
| custom | `projected` RANGE, `coefficient`, `direction` (1 or -1), optional `periods_per_year` |

conversion, cost_to_serve and custom compare with the current value of `metric_slug`, or without a metric with `params.baseline`. retention, expansion and pipeline exist at most once per opportunity. `params` on update replaces all parameters; `clear_metric` and `clear_confidence` reset those.

**Finance role: where revenue comes from.** `retention` and `expansion` read the yearly revenue of an account from the account attribute with a finance role: `upsert_account_attribute(key=..., finance_role="arr" | "mrr" | "contract_value", finance_currency="EUR")` (platform.md, "Account profile"). `pipeline` reads the open deals with a confirmed link: `get_deal_link_suggestions` lists what Stella suggests, and a person confirms with `decide_deal_link_suggestions`. Without either, the driver says what is missing.

**get_solution_roi(opportunity_slug, solution_slug=None)**
What each open or chosen solution of the opportunity costs, captures and when it pays back (ADR 0007). Ranges are `{low, mid, high}`; the low case pairs low value with high cost. `value_here` is its yearly value on this opportunity, `annual_value` that over all opportunities it solves less its `running_cost`, set against one `cost`. A `null` is unknown, never 0: `status_text`, `value_gaps` and `cost.missing` say why. `status: "withheld"` hides value, payback and ROI because they rest on one account the caller may not open. With `payback_is_at_least` the cost leaves something out: say "at least". Say that a share is assumed when `capture.assumed` is true. `get_opportunity` returns the same as `solutions[].roi`, and `decision.estimate` what was estimated when the chosen ones were decided.

**set_solution_capture(opportunity_slug, solution_slug, share=None, reason="", clear=False)** / **set_solution_running_cost(opportunity_slug, solution_slug, annual=None, reason="", clear=False)**
`share` is a RANGE from 0 to 1 with a one-sentence `reason`. Solutions that combine claim at most 100 % together; rivals are alternatives. `annual` is a RANGE in the project's currency, subtracted in full whatever the share. The one-time cost is never set: it follows from the task's size estimate and the project's economic settings. Take the figures from data or the person; never invent one.

**record_realized_value(slug, drivers, decided_at=None, note=None)**
What a decision was really worth, once everything it chose is live (also after the opportunity closed). Only a person records it: pass what the person gives or confirms, never a figure you derived from the facts. `drivers` is a list with one entry per driver; `driver_id` and `record` (what to give) come from `get_opportunity`'s `decision.realized.decisions[].drivers`:
- `record: "metric_value"`: `{"driver_id", "metric_value", "on"}`, the metric's value as the person confirms or corrects it. Stella works out the yearly value and the ratio.
- `record: "amount"`: `{"driver_id", "amount", "from", "to", "per_year"}`, the gain in the period in the estimate's currency.

The entry replaces the one before, so pass every driver again to correct one. `decided_at` names the decision when several keep an estimate.
Reading `decision.realized`: `facts` are no realized value (whole revenues and deals, not the gain). Say "too early to tell" with `effect_from` while `too_early` is true, quote a `ratio` only where there is one (`no_ratio` says why not), say "at least" for an `actual_cost` with `is_lower_bound`, name the opportunities in `shared_with`, and say "not shown" for what is `withheld`. `miss` says the newest value is below the low estimate (`realized`, `expected_low`, `ratio` to the middle, `fell_short`); `null` is no miss or nothing to compare. `miss_reason` is why, as a person wrote it on the Result tab (`still_a_miss` is false after a correction). Its insight (`insight_slug`) is about the estimate: never cite it as evidence for the problem. `miss_note_slugs` names such insights among `insight_slugs`.

**merge_opportunity(source_slug, target_slug, status_id=None)**
Folds a duplicate opportunity (`source_slug`) into another open one of the project (`target_slug`). Insights, touchpoints, journeys, solutions, goals, decisions and journey comparisons move to the target; sources and tags are copied; both list each other as related. Open tasks move to the target, closed ones gain a link to it; attachments, metric assignments and value drivers move, comments stay. The source closes with `status_id` (a `declined` status, see `get_statuses`) or the default declined status; both get a version note "Merged <source> into <target>". Returns `counts` and `moved` per relation and the target's `url`. Refused, with nothing written, for another project, the same opportunity, a closed target or a status that is not declined. The opportunity page's "Merge into…" button does the same.

---

## Solutions

**How a solution is proposed now:** as a draft task or epic on its opportunity, checked on the draft, and chosen in one decision on the opportunity. The tools for it come first below. `update_solution`, `get_solutions` and `get_solution` work on **`Solution` records**, the older way: existing ones stay readable, appear in `get_opportunity`'s `solutions` with `kind: "solution"` and are decided together with the drafts. No new ones can be filed: `create_solution` is retired.

**A record that moved to a draft** has `moved_to` in `get_solution` (`{task, at, by}`), and `resolve_slug` answers with the draft. Work on that task: every tool that changes the record or links something to it is refused with the draft's slug ("STE-141 was moved to STE-7900. Change that task instead."). Removing a link to it stays possible. What the draft has no field for (ratings, old links) is in its `results.decision.moved_from`.

**add_solution(slug, title, summary, covers)** proposes a solution on opportunity `slug`: a draft task (`task_slug`) that nobody can start until it is chosen. `covers={"insights": [...], "touchpoints": [...], "interactions": [...]}` (slugs; `interactions` are journeys and steps) says which part of the problem it solves; leave it out when it is not narrowed down. An item the opportunity does not have yet is added to it (`added_to_opportunity`). Change it with `update_task(covers=...)`: each kind given is replaced, a kind left out stays. Set alternatives against each other with `update_task(slug, rival_slugs=[...])`.

**create_task(is_draft=true, content_type="opportunity", content_slug=..., rival_slugs=[...], external_ref=...)** does the same with everything `create_task` takes, such as a `description` or an `estimate`. `external_ref` is an import reference (see "Import reference on an idea"). Refused with `dispatch=true`, `start_now`, an experiment or another `content_type`. A draft gets no validate task. `get_tasks` leaves drafts out unless `include_drafts=true` or it lists the tasks of one object or epic.

**Checking a proposed solution**: `update_task(slug=<the draft>, decision_check={"verdict": "holds_up" | "unclear" | "doubtful" | "refuted", "summary": ..., "answers": {"gain": ..., "cost": ..., "fail": ..., "undo": ...}, "advice": "build" | "small" | "not_now", "risk": ..., "still_open": [...], "speaks_for": [...], "speaks_against": [...], "ui_change": true, "size": "M", "shares": [{"opportunity_slug": ..., "low": 0.2, "mid": 0.4, "high": 0.6, "reason": ...}]})`. It is stored as a whole or refused, and the refusal names everything that is missing:
- `answers` (all four, one or two sentences each, compared with the other solutions and with doing nothing): `gain` what gets better and what stays unsolved, `cost` what it costs to build and keep running, `fail` what is most likely to make it fail and the cheapest way to find out, `undo` whether it can be taken back. "We don't know" is a valid answer. A small solution that is easy to take back needs one line each.
- `advice`: exactly one of `build` (build it), `small` (try it small first), `not_now`. It is no decision: a person chooses. `refuted` goes only with `not_now`, `doubtful` not with `build`.
- `risk`: what could go wrong, one line of at most 200 characters.
- `still_open`: the open questions, `[]` when there are none. Name missing acceptance criteria here.
- Give no desirability, viability or feasibility score.
- `ui_change` (optional, `true` or `false`): does the solution change what people see on a page? With `true` its task page says "No mocks yet" until it has one.
- `size` (XS to XXL) is needed while the draft has no estimate.
- `holds_up` and `unclear` need a share (0 to 1 of the yearly value) with a reason for each open opportunity of the draft that has a value. An assumed share is fine when the reason says so. A share a person set stays.
- Send no cost, value or payback: Stella computes them (`get_solution_roi`).

On the page, "Check this idea" has an agent do the same once the problem is decided.

**Reading the solutions of an opportunity:** `get_opportunity` returns `solutions` (every one as a row: `kind`, `outcome`, `shape`, `check` (with `answers`, `advice`, `risk` and `still_open`; `advice` is `null` for a check stored before these existed), `either_or_group`, `suggested`, `progress`, `roi`), `draft_solutions`, `problem_check` (the problem's own validate task), `problem_real` (whether the problem is real in plain words, as the pages show it: `answer`, `label`, `how_known`, `open_question`, `voices_for`, `voices_against`) and `decision` (`outcome`, `chosen`, `not_chosen`, `later`, `note`, `measure`, `estimate`, `tests`, `needs_choice`, `result`, `realized`).

**decide_opportunity(slug, outcome="build", chosen_slugs=None, test_slugs=None, declined_slugs=None, note=None, reasons=None, measure=None)**
The one decision over an opportunity's solutions. It is a person's: call it only with the decision the person gave you. What solving it should bring can be named earlier with `update_opportunity(measure={label, before, goal, metric_slug})`; the decision keeps it when `measure` is left out.
- `build` chooses `chosen_slugs`. A draft loses its marker and goes on as a normal task. A rival of a chosen one closes as superseded. Every other solution is postponed: its `outcome` is `later`, the answer names it in `recorded.later`, nobody can start it, and a later call can choose or decline it. `measure` (`{"label", "before", "goal", "metric_slug"}`) says how you will know that the problem is solved. The estimated cost, value and payback are kept as `decision.estimate`; missing figures and running checks never block it.
- Two rivals can only be chosen together for a test: pass both in `test_slugs`. Both are built, and Stella files one experiment task per group (`decision.tests`; complete its registration with `update_task`).
- `declined_slugs` closes the named solutions as "Won't do" with `reasons[slug]` or `note`, with any outcome. Name only those the person said no to. `outcome="decline"` does only that and leaves the last decision as it is.
- `not_now` parks the opportunity and leaves its solutions open. `close` declines it and closes them, the postponed ones too. Both need `note`: one sentence that says why.

`update_task(slug=<draft>, is_draft=false, decision_reason=...)` chooses a single draft too, but then no estimate is kept. `cancel_task(slug=<draft>, reason="declined")` rejects one.

**settle_rival_test(slug, winner_slug, note=None)** says which of two rivals built for a test stays, once `decision.tests[].needs_winner` is true; the other closes as superseded. Only a person: an agent is refused.

**record_opportunity_result(slug, solved, now=None, note=None)** answers "Is the problem solved?" once everything chosen is live. `solved=true` closes the opportunity as implemented, `false` keeps it open for another solution. `now` is the measure's value today. Only a person: an agent is refused. It is apart from "Does what we built work?", which each task answers with its own verification, and from `record_realized_value`.

**get_solutions(external_ref=None, include_custom_fields=False, opportunity_slug=None, limit=None, offset=None)**
Returns all solutions (see "Paging the idea lists") with: id, title, summary, type, status, opportunity_slugs, acceptance_criteria, source_slugs, insight_slugs, task_slugs, tag_names (plus the idea keys below). `opportunity_slug` returns only the solutions of that opportunity (an unknown slug is refused), e.g. for a duplicate check.

**get_solution(slug)**
Full details, including interaction/touchpoint/opportunity/insight/source/related-solution slugs, tag_names and task_slugs.
Also `mocks`: the solution's mock images, each with `id`, `page`, `state`, `status` (`proposed` / `approved` / `redraw`), `source`, `title` and a stable `url`. A cover image set in the solution form comes first (`source: "cover"`, `status: "cover"`, `id: null`); it is never approved. `intended_mock` is the first approved one, or `null`.

**add_solution_mocks(slug, mocks)**
Attaches mock images to a solution: what the pages it changes should look like. Upload the files first (`request_upload_url(max_files=N)`, then POST them), then pass `mocks=[{"upload_id": "<token>:0", "page": "/checkout/", "state": "default"}, {"upload_id": "<token>:1", "page": "/checkout/", "state": "error"}]`. `page` is the URL path, `state` an optional short name; several states of one page are several mocks. PNG, JPEG or WebP, at most 5 MB each and 20 per call; all or nothing. A new mock is `proposed`; the same image for the same page and state is reported as `duplicate`. The image URL needs no sign-in: dev or demo data only.

**remove_solution_mock(slug, mock_id)**
Removes one attached mock (`id` from `get_solution`'s `mocks`). The cover image is not removed here.

**review_solution_mock(slug, mock_id, decision, note?)**
Approves a mock (`decision="approve"`) or sends it back (`decision="redraw"`, `note` required: what to change). Needs a person's sign-in; Stella's agents do not review. Only that mock changes. An approved mock is the target of the coding tasks linked to the solution: their prompts list it and `get_task_attachments` returns it (`source: "solution_mock"`). `get_solution` shows each mock's `status` (`proposed`, `approved`, `redraw`; the cover image is `cover`), `note`, `reviewed_by`, `reviewed_at` and `reviews`.

**generate_solution_mock(slug, page=None, state=None, cap_usd=None, connector_id=None)**
Has the project's coding agent generate a mock-up for the solution in one agent run: it builds the page from the repository's own components and design context, screenshots it and Stella attaches the PNG as a `proposed` mock labelled by `page` and `state` (HTML the run hands over is published as an artifact). Leave `page` and `state` out to let the agent choose; `cap_usd` lowers the spend cap of this mock (the result's `max_cap_usd` is the limit; a run above it attaches nothing). Runs in the background: the result carries `task_slug`, and `worker` with `warnings` when no machine is there to take the run yet; read the outcome with `get_task` (`results.mock`, `results.artifact`, `results.run_id`, `results.cost_usd`, or the error and its reason, with the solution unchanged). Every run adds a mock and replaces none. Refused while another generation of the solution runs, for a project without a repository connector, and when no agent of the project can run code on that repository.

**create_solution()** is retired: every call is refused, whatever its arguments, and creates nothing. Use `add_solution` (title and summary) or `create_task(is_draft=true, content_type="opportunity", ...)` (everything else). Insights, sources, journeys and tags go on the opportunity, acceptance criteria into the draft's description.

A `Solution` record's insights are its direct insights plus the insights of its linked opportunities (linked automatically, as in the UI).

**update_solution(slug, ...)**
| Parameter | Type | Description |
|-----------|------|-------------|
| title, summary, description | str | Basic fields |
| status | str | SolutionStatus name |
| solution_type | str | SolutionType name |
| rating_desirability_score | float | DVF: Desirability |
| rating_viability_score | float | DVF: Viability |
| rating_feasibility_score | float | DVF: Feasibility |
| size_guess | str | Rough guess of the size, `S` to `XXL` (no `XS`); `""` clears it. Stored as `complexity` |
| complexity | int | The same guess as the older number (1 = S to 5 = XXL). Not together with `size_guess` |
| manual_human_hours, manual_agent_hours | float | Total effort set by hand, in hours of people and of agents; replaces the figure of the `complexity` level when the roadmap sums up remaining effort. `clear_manual_effort=true` removes both |
| validation | float | Validation progress |
| implementation | float | Implementation progress |
| opportunity_slugs | list[str] | Replace linked opportunities |
| add_opportunity_slugs | list[str] | Add to linked |
| remove_opportunity_slugs | list[str] | Remove from linked |
| source_slugs / add_source_slugs / remove_source_slugs | list[str] | Set/add/remove sources |
| related_solution_slugs / add_… / remove_… | list[str] | Set/add/remove related solutions |
| insight_slugs | list[str] | Replace the direct insights |
| add_insight_slugs | list[str] | Add direct insights |
| remove_insight_slugs | list[str] | Remove direct insights (an opportunity's insights stay while the opportunity is linked) |
| interaction_slugs / add_interaction_slugs / remove_interaction_slugs | list[str] | Replace / add / remove linked journeys and steps (response carries `interaction_slugs`; an unknown slug refuses the call and writes nothing) |
| add_task_slugs / remove_task_slugs | list[str] | Link / unlink tasks (see "Linking tasks") |
| tag_names | list[str] | Set tags (replaces the set) |
| add_tag_names / remove_tag_names | list[str] | Add or remove tags, keep the others; the result has `tag_names` |
| experiment | dict | Refused (ADR 0006): write a proposed measurement into the description |
| external_ref | str | Set the import reference |

Mandatory direct insights must be validated before the solution can be approved.

### Linking tasks (STE-2504)

A task has one **primary** link (its own `content_type` / `object_id`) and may have **additional** links to more opportunities or solutions (STE-2584). `task_slugs` on `get_opportunities` / `get_solutions` lists every linked task, `additional_task_slugs` the additional ones; `get_task` shows `linked_object` (primary) and `additional_links`. `task_slugs` on `create_opportunity` and `add_task_slugs` on update set the primary link of a task without one and add an additional link to a task linked elsewhere (the existing link stays); `remove_task_slugs` deletes the additional link or clears the primary one. Responses carry `linked_tasks` (create) or `task_slugs` / `additional_task_slugs` (update). Refused, with nothing written: unknown or other-project slugs, a task whose activity does not accept the type (e.g. `quickfix` on an opportunity), unlinking a task whose activity needs its object (`quickfix`, `experiment`), unlinking a primary link while the task has additional links (move it with `update_task(content_type=..., content_slug=...)`), a slug in both lists, and a caller who may not change the task's definition. Adding a linked task or removing an unlinked one changes nothing.

### Import reference on an idea (STE-2059)

`create_`/`update_opportunity`, `create_`/`update_insight`, `update_solution` and, for a new solution, `create_task(is_draft=true)` take `external_ref`, stored in `custom_fields` (other keys are kept); reads carry `external_ref` when set and `include_custom_fields=true` on the idea reads adds `custom_fields`. Re-import: `get_solutions(external_ref="scratchpad:17")` (or `get_opportunities` / `get_insights`) finds the record; creating a second record with the same ref is refused. A draft's ref is refused when a task or an older `Solution` record of the project has it, open or closed, and the error names that record: update it instead of filing again. Ideas carry no experiment block (ADR 0006): `experiment` is refused. Write a proposed measurement into the description; an experiment runs on its own task, `create_task(task_activity_name="experiment", experiment={...}, content_type="solution", content_slug=..., dispatch=false)`.

**check_experiment_block(experiment=None, experiments=None)** (read scope, writes nothing; STE-2275) returns the verdict `create_task(task_activity_name="experiment")` applies: `{complete, missing, block}` for one block, or `total`, `complete` (count) and `items` (`{index, complete, missing, block}` or `{index, error}`) for up to 200. Same normalization and validator as the write path.

**Dry run of an import:** one `check_experiment_block(experiments=[...])` call gives every record's verdict; `get_insights` / `get_opportunities` / `get_solutions(external_ref=...)` says whether each record exists (re-run: update it) or would be created; none of them finds a draft, whose existing record the refusal of `create_task` names. Nothing is written. Records whose parent the same import creates still get their verdict: the check needs no parent.

**delete_solution(slug)**

---

## Idea validation (validate tasks)

Every new opportunity gets a task "Validate: <title>" with the `validate` activity (ADR 0006), while the project has validate tasks switched on (`validate-ideas`), except one created as approved, parked or closed; find it in `get_opportunity` `task_slugs`. A solution proposed as a draft task gets none: its check is on the draft (`decision_check`, above). Only `Solution` records have one of their own. File an idea only for an open question, by the filing rule (ADR 0008): file a task (`create_task(coding=true)`) when you know what to change and why; file an idea (`create_opportunity` worded as a problem, or `add_solution` for a fix to a stated problem) when you would want to know first whether it is worth doing. The method (steps, who decides) is in the `stella-methodology` skill's idea flow. The task's status names its step: Triage, Reframed, Retyped, Evidence, Needs decision, Waiting for experiment, Proposing solutions, Decided. Its facts are in `get_task(...).results.validation` (`triage`, `confidence_log`, `evidence`, `recommendation`, `decision`, `experiment_task`, `experiment_result`, `history`). The owner, the assignee or a project admin may record each step; the tools refuse a closed task and a step out of order.

To validate an idea yourself with the person, for example while you brainstorm or research it, file it with `create_opportunity(..., validate_here=true)`: the validate task goes to the person instead of the project's validation agent and no agent run starts. The result's `validation` names the task and the `next` call. `claim_task` on it and follow the prompt: triage first, link each finding when you find it, recommend, the person decides. `get_task` returns the next step's prompt in `work_on_it`. To stop halfway, reassign the task to the validation agent, which goes on from what is recorded.

When a session starts on an open question, ask once before any research or lookup whether to validate it as an idea, and on yes run that flow in this order: file, claim, brainstorm, record evidence, recommend, a person decides on the problem; after a `go`, propose and check the solutions, and a person chooses. On no, file nothing. The steps are in the `stella-methodology` skill, section "Validating an idea in the session that explores it" of its idea flow.

**validation_record_triage(slug, shape, size, value_customer, value_business, confidence, reason, effort=None, problem=None)**
`shape` `problem`, `solution` or `task` (a shape the filing stored replaces it); `size` `XS`/`S`/`M`/`L`/`XL`/`XXL`; values and `confidence` 0–1; `effort` is optional and only kept in the record. `size` becomes the idea's size guess. On a solution-shaped opportunity, `problem` (one line, first line the title) names the problem: the opportunity becomes a draft on it and the task goes on with the problem. A solution's triage rates no desirability, viability or feasibility (the parameters still exist for older clients). The scores go to the idea. A `task` idea is retyped: a coding task is filed (not dispatched), the idea closes as `filed_as_task` and the validate task closes done; any other goes on to Evidence, whatever its size. Once per task.

**validation_link_evidence(slug, kind, reason, evidence_slug=None, confidence=None, stance=None, how_known=None)**
`kind` `insight`, `source` or `metric`. An insight or source is added to the idea; a metric is recorded on the task only. `confidence` (0–1) is appended to `confidence_log` and, on an opportunity, written to its `validation`. `stance` `for` or `against` says which way it points (left out, it counts as for); the opportunity page counts both. Refused before triage, after a retype and once decided. `how_known` (`measured`, `survey`, `users`, `impression`, `article`, `reasoned`, `online`) says how it is known where the type of the source or metric does not; `kind="reasoning"` is a text without a link (`reason` only).

**validation_recommend(slug, outcome, reason, summary=None, experiment_draft=None, instrumentation=None, alternatives=None, ui_change=None, problem=None)**
`outcome` `go`, `needs_experiment`, `park` or `kill`. `needs_experiment` needs `experiment_draft`, a block `check_experiment_block` reports complete, and may name `instrumentation` (`{"title", "description", "size"}`), a coding task the experiment waits for. The task then waits at the gate `validation_decision`. On an opportunity of size M or larger, `go` and `needs_experiment` are refused until a value driver has a figure other than 0 (`create_value_driver`; assumed figures with a `reason` where nothing can be measured), whoever recommends. `park` and `kill` need none. The gate shows the potential, what it rests on and what is missing. `alternatives` and `ui_change` answer the checklist of a `Solution` record only. On an opportunity also pass `problem={"answer": "real"|"not_real"|"unknown", "reason", "rare"?, "enough_asked"?, "open_question"?}`: whether the problem is real, independent of the outcome. Left out, `warnings` says so; call again with the same outcome to add it.

**validation_decide(slug, outcome, note=None)**
A person's call (the task's owner or a project admin); Stella's agents and external agents are refused, as on the task page and `respond_to_input_request`. `park` and `kill` need a `note` (the reason, shown on the opportunity) and are refused without one. `go` / `park` / `kill` set the idea's status (types approved / blocked / declined) and record a Decision; `go` on an opportunity moves the task to "Proposing solutions": propose them with `add_solution` and check each with `decision_check`; the choice is then made with `decide_opportunity`. `go` on a `Solution` record files its `implement` task (`epic` from L; not dispatched). `needs_experiment` (only with a draft) files a theory insight and an "Experiment:" task with the approved block; its verdict, or its closing without one, brings the validate task back to this gate.

**validation_file_backlog(artifact_id, slugs)**
Ideas filed before validate tasks were switched on are triaged once by a project admin's command, which publishes a review artifact with a checkbox per idea. This call files the validate tasks of the ticked ideas (the review page builds it), with the stored triage, so each starts after triage. A person's sign-in who may change the review; agents are refused. Returns per slug `filed` with the `task`, or `skipped` with the `reason`.

Without validate tasks switched on, nothing is filed: validate by hand (triage, evidence, a person's `create_decision`) and file any experiment on its own task (`create_task(task_activity_name="experiment", ...)`).

## Personas

**get_personas()**
Returns all personas with: id, name, title, summary, age, role, buying_role, expertise, location, color, avatar_url (absolute URL or null)

**create_persona()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| name | Yes | str | Persona name |
| title | Yes | str | Job title/role |
| age | No | int | Age |
| role | No | str | Role description |
| expertise | No | str | Areas of expertise |
| location | No | str | Geographic location |
| goals | No | str | Persona goals |
| dailies | No | str | Daily activities |
| challenges | No | str | Key challenges |
| preferred_tools | No | str | Tools they use |
| description | No | str | Full description |
| summary | No | str | Brief summary |
| color | No | str (enum) | Lowercase color name: slate, gray, zinc, neutral, stone, red, orange, amber, yellow, lime, green, emerald, teal, cyan, sky, blue, indigo, violet, purple, fuchsia, pink, rose. Send it as a JSON string (`"blue"`); any case works, legacy integers are still accepted |
| avatar_upload_id | No | str | Avatar image: `request_upload_url`, POST the file, pass the id (image only, one-time id) |

Returns `{id, name, avatar_url}`.

**update_persona(slug, ...)**
All create_persona params, plus `replace_avatar` (bool, default false). A persona that already has an avatar keeps it unless `replace_avatar=true`: replacing deletes the current image file. Returns `{id, name, avatar_url}`.

**delete_persona(slug)**

---

## Decisions

**get_decisions(project_key, decision_type?, status?)**
Returns decisions with: id (slug), question, type, status, confidence, rationale, decided_at, opportunity_slugs, insight_slugs, chosen_solution_slugs, rejected_solution_slugs, tag_names

Filter by `decision_type`: "go_no_go", "solution_selection", "prioritization"
Filter by `status`: "open", "decided", "deferred"

**create_decision()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| project_key | Yes | str | Project key |
| question | Yes | str | Decision question (max 500 chars) |
| decision_type | Yes | str | go_no_go, solution_selection, prioritization |
| opportunity_slugs | Yes | list[str] | At least one opportunity slug |
| rationale | No | str | Decision rationale |
| confidence | No | float | 0.0 to 1.0 |
| status | No | str | Status name |
| insight_slugs | No | list[str] | Link to insights |
| chosen_solution_slugs | No | list[str] | Chosen solutions |
| rejected_solution_slugs | No | list[str] | Rejected solutions |
| tag_names | No | list[str] | Tags |
| additional_properties | No | dict | Type-specific properties |

**update_decision(project_key, slug, ...)**
All create params + `add_*_slugs` / `remove_*_slugs` for all M2M fields (opportunity, insight, chosen_solution, rejected_solution). `add_tag_names` / `remove_tag_names` add or remove tags and keep the others (see "Tags" in platform.md); the result has `tag_names`.

**create_decision_board(project_key, decision_slugs, title?, share?, expires_at?, metadata?)**
Creates a shareable decision board presentation. Returns: `{ board_id, board_slug, title, share_url, token }`
