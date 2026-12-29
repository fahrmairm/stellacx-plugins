# Journeys: interactions, journey comparisons, touchpoints

Tool reference for journey maps and touchpoints. Part of the `stella-mcp` skill; start with its `SKILL.md`.

## Interactions

Interaction types and stages are configurable per organization/project. Look them up with
`get_interaction_types(project_key)` and `get_interaction_stages(project_key)` instead of guessing.
Every tool accepts a type or stage by **name or title**: the journey type is named `path` and
titled "Journey", so `interaction_type="path"` and `interaction_type="Journey"` are the same.
Results report both (`type`/`type_title`, `stage`/`stage_title`).

**get_interactions(parent_slug?, stage?, interaction_type?, tag?, limit=200, offset=0, include_siblings=false)**
Returns `{total, limit, offset, interactions}` (limit max 500; page with `offset` until `offset + len(interactions) >= total`).
Each interaction has: id, title, summary, type, type_title, stage, stage_title, status, sentiment, parent_slug, children_slugs, persona_slugs, tag_names, touchpoint_slugs.
`tag` keeps the interactions with that tag (name, ignoring case).
`total: 0` means the project has none; in a workspace, product journeys live in the product's project, not the core project.
`include_siblings=true` rolls up the workspace's other projects you may read (from the core project, a shared-area member gets every product): each item then has `project_key` and `read_only`, and a private item of another project is a stub (`is_stub`, `owner`, `request_access_url`, no content). Only readable interactions are listed.

Filter parameters:
- `parent_slug` - Get children of specific interaction
- `stage` - Filter by stage name or title
- `interaction_type` - Filter by type name or title

**get_journey_board(journey_slug, view?)** *(read)*
What the journey board shows, in one call: `{journey_slug, journey_title, view: {id, label}, lanes: [{id, label, hidden, conditional, active}], steps: [{slug, title, order, stage, summary, description, sentiment, storyboard_image_url, personas, touchpoints: [{slug, title, is_planned, metric_values, lane, shown}], top_touchpoints_by_volume: [{slug, views, volume_percent}], metrics: [{metric_id, metric_type, name, title, current_value}], cards: {insights, opportunities, solutions}}]}`.
`view` is a view label or id (default: the journey's default view; an unknown one is refused with the valid labels). Opportunity and solution cards carry `via`, every path they reach the step by (`insight`, `opportunity`, `direct`). Hidden lanes are listed with `hidden: true` and their content is still returned; metrics are values, not cards: `metrics` is the step's Metrics lane, and each touchpoint has its `metric_values` and `shown` (the Touchpoints lane shows the top three by views). A shared-area reader can pass a product's journey slug with the shared project's key. Use it to verify a journey (e.g. a demo setup) against the board.

**create_journey(title, steps?, ...)** — preferred for journeys
Creates a journey (default: the project's `path` type) and its ordered steps in **one call**.
Each step becomes a child linked to the previous step as its predecessor, so list order is
journey order. Validates everything first; any error creates nothing. Max 100 steps per call.

| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| title | Yes | str | Journey title |
| steps | No | list[object] | Ordered steps: `{title, summary?, description?, interaction_type?, stage?, emotions?, sentiment?, persona_slugs?, touchpoint_slugs?, tag_names?}` |
| stage | No | str | Journey stage (steps inherit it) |
| persona_slugs | No | list[str] | Journey personas (steps inherit them unless they pass their own; `[]` = none) |
| interaction_type | No | str | Override the journey type (name or title) |
| summary / description / emotions / sentiment / parent_slug / touchpoint_slugs / tag_names | No | | As in create_interaction |

Returns `{id, title, type, type_title, stage, stage_title, stage_source, persona_slugs, warnings, steps: [{id, title, type, stage, position}]}`.

```
create_journey(project_key="DPP", title="Scan a product passport", stage="Explore",
               persona_slugs=["DPP-3"],
               steps=[{"title": "Find QR code"}, {"title": "Scan"}, {"title": "Read material data", "stage": "Evaluate"}])
```

**add_interaction_steps(parent_slug, steps, after_slug?)**
Adds ordered steps to an existing journey. Without `after_slug` they are appended after the
current last step; with `after_slug` they are inserted after that step and the step that
followed it is re-linked behind the new ones. Steps inherit the journey's stage/personas.

**update_interactions_bulk(slugs, stage?, persona_slugs?, add_persona_slugs?, remove_persona_slugs?, add_tag_names?, remove_tag_names?, include_children=False)**
Atomically sets the stage, personas and/or tags (add/remove, others kept) of up to 200 interactions. `include_children=true`
also updates each listed interaction's direct children (a journey's steps). Unknown slugs
abort the whole call. Returns `{updated, count}`.

**create_interaction()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| title | Yes | str | Interaction title |
| summary | No | str | Brief summary |
| description | No | str | Detailed description |
| interaction_type | No | str | Type name or title (e.g. step, path/Journey, mesh/Map); default: the project's default type (step) |
| stage | No | str | Stage name or title from `get_interaction_stages` |
| emotions | No | str | Emotional state |
| sentiment | No | float | -2.0 to 2.0 |
| parent_slug | No | str | Parent interaction slug |
| predecessor_slugs | No | list[str] | Link to predecessors |
| persona_slugs | No | list[str] | Link to personas |
| touchpoint_slugs | No | list[str] | Link to touchpoints |
| tag_names | No | list[str] | Create/link tags |

Defaults when omitted:
- Under a `parent_slug`, a missing `stage` is the parent's stage and missing `persona_slugs`
  are the parent's personas (pass `persona_slugs=[]` for none).
- Without a parent, a missing `stage` falls back to the project default stage (`onboarding`
  in seeded projects) and the result's `warnings` says so. Pass `use_default_stage=true`
  (`create_interaction`, `create_journey`) to accept the default without the warning.
- The result includes `stage_source` (`explicit`, `parent`, `project_default`),
  `persona_slugs` and `personas_inherited`.

**update_interaction(slug, ...)**
All create params + `status`, `add_*_slugs`, `remove_*_slugs`, plus:
- `add_tag_names` / `remove_tag_names`: add or remove tags and keep the others (`tag_names` replaces
  the whole set). Names ignore case; a missing tag is created, an unknown one to remove is ignored. The
  result has `tag_names`, the stored tags after the update.
- `storyboard_image_upload_id`: the step's storyboard image (Storyboard row of the journey board, not a
  touchpoint screenshot). `request_upload_url(max_files=N)`, POST the images, then one call per step with
  `{token}:{index}` or `{token}:{filename}`. Image of at most 5 MB; each id works once. The board and its PDF
  crop it to fill the cell (`object-cover`, square in the PDF): use square (1:1) images.
- `clear_storyboard_image=true`: remove it (not with an upload id).
- `verified=true` (a journey), `verified_note?`: stamp it as verified by you, after the call's other changes.
  Only at level `measured`; the note is required when its observed flow does not follow the model.
  `verified=false` removes the stamp. The status (Draft/Published) never changes. The result adds
  `verified_at`, `verified_by`, `verified_note`.
- `pinned=true` (a journey): pin it as a tab in this project's sidebar (its default "Journey map" view, no
  other board); `pinned=false` unpins every view of it. Like the sidebar's pin button, it needs write access
  to the project only, no right on the journey. Every result for a journey adds `pinned` (also after a plain
  edit); each `get_interactions` journey carries `pinned` (`null` for a step).
The result (and each `get_interactions` item) has `pk`, `url` (journey board link, `?focus=<pk>` for a step)
and `storyboard_image` (URL or null); `id` stays the slug. The result also has `touchpoint_slugs` and
`touchpoints` (as in `get_interactions`): the stored list after the update, empty if none, so no re-read.

**delete_interaction(slug, force=False)**
Set `force=True` to delete children.

**get_journey_coverage(journey_slug?, days=30)** — how complete journeys are, and what is missing
Computed on read. Each journey has a `level`: `empty` (no steps) < `draft` < `modelled` (every step
has a **primary** touchpoint, the journey has a persona and a stage) < `measured` (modelled, and every
step has a touchpoint with data in the window: an analytics slice whose rules match signals, or a
touchpoint whose own source has metric values) < `verified` (measured, with a person's stamp that is not
stale). `verification` is null or `{verified_at, verified_by, note, stale, stale_reason}`; the stamp goes
stale (`steps_changed`, `order_changed`, `touchpoints_changed`, `expired` after 90 days, `not_measured`,
`flow_diverged`) and the level falls back to `measured` or below. `steps` give per step `has_primary_touchpoint`,
`measured`, `has_screenshot`, `touchpoints` (`role`, `has_data`) and `missing`. Variants with role
proposed, experiment or legacy carry `counts_in_totals: false`.

With `journey_slug`: `{project_key, days, journey, observed_flow}`. `observed_flow` compares the step
order with what sessions did, from the raw events of the stream the steps' analytics slices measure:
per step `sessions` (flags `no_sessions`, `not_observable` for a step without an analytics slice),
per modelled transition `sessions` and `share` (flag `not_made`), the top 3 `unmodelled_transitions`
(to a step out of order or a touchpoint outside the journey) and `follows_model`. At most 20,000
newest events (`truncated`), cached per day, counts only. Without it, the whole project:
- `totals`: journeys per level, `excluded_variants`, steps, measured steps, orphan touchpoints
- `journeys`: every journey you can read
- `orphan_touchpoints`: touchpoints of the project no interaction of any project links (attach to a step), each with its route `family` and `suggested_steps` (`counts_in_totals: false` = a planned journey, no coverage gain); `orphan_groups` groups them by family, else parent (plan one journey per group)
- `traffic`: pages with pageviews, per analytics source, classed `covered` (a touchpoint on a step of a
  counted journey of this project matches it), `touchpoint_only` or `unmatched`;
  `journey_pageview_coverage` / `journey_page_coverage` (share of pageviews / pages a touchpoint on a
  counted journey step matches) and `touchpoint_pageview_coverage` / `touchpoint_page_coverage` (share
  any touchpoint in scope matches: the project's own plus shared core touchpoints on its counted journey
  steps), all sources added up and per source; `traffic.definitions` names label, window, exclusions,
  touchpoint and source scope once. The figures count every counted journey whoever reads, and equal
  `get_analytics_signals` for the same source. Prefer the pageview figures: a page is a route, else a
  path, so route-less paths inflate page counts. Old `page_coverage`, `page_view_coverage` and
  `touchpoint_page_view_coverage` stay one release; pages a coverage exclusion
  matches (machine traffic) are in no class or total and listed per source under `excluded_page_list`
- `stage_persona_grid`: per stage the journeys per persona (`persona_slug: null` = no persona),
  `stages_without_journey`, `journeys_without_stage`: candidates for missing journeys

```
get_journey_coverage(project_key="STE")                          # project view
get_journey_coverage(project_key="STE", journey_slug="STE-123")  # one journey
```

---

## Journey comparisons (variants)

Tools: `get_change_kinds`, `set_change_kind`, `get_journey_comparisons`, `get_journey_comparison`,
`create_journey_variant`, `create_journey_comparison`, `set_step_mappings`, `import_journey_comparison`,
`record_comparison_snapshot`, `promote_journey_variant`, `update_journey_comparison`, `get_roadmap`
(see `docs/development/journey-variants.md`).

**import_journey_comparison(baseline_slug | baseline, variant, mappings?, reuse_baseline=True, variant_role="proposed", purpose="", compact=True)** — preferred for imports
One atomic call instead of create_journey ×2 + create_journey_comparison + set_step_mappings. `baseline`/`variant`
are `{title, steps: [{title, ...}], stage?, ...}`; an existing top-level journey with the baseline's title is reused.
Mappings name steps by 0-based index: `{baseline_step: 0, variant_step: 0, change_kind: "modified", note?, reference?, disposition?}`;
omit one side for a dropped/added step. Returns the compact comparison plus `baseline_steps`/`variant_steps` slugs.

Pass `compact=true` to `get_journey_comparisons`, `create_journey_comparison` and `set_step_mappings` to get only
id, slug, title, baseline/variant slugs, `applicability`, `mapping_count`, `change_kind_counts` and `validation_errors` (unmapped steps).

**No equivalent in a variant:** when a product lacks the journey, do not map every baseline step as "removed".
Pass `applicability="not_present"` (or `"not_applicable"`) and `applicability_reason` to `create_journey_comparison`,
`update_journey_comparison` or `import_journey_comparison` (no mappings; the variant may have no steps). Such a
comparison counts no mappings or open items and refuses `set_step_mappings`.

**Planned new journey (nothing to compare with):** create the journey with `create_journey`, then
`create_journey_comparison(variant_slug=...)` without `baseline_slug`. The result has `kind: "new_journey"` and
`baseline: null` (every other comparison has `kind: "version"`). Each step counts as "added" in `stats` without a
mapping; store one with `set_step_mappings` (only `variant_step_slug`) when a step needs a disposition or solution.
It is a roadmap item like any version, and `promote_journey_variant` publishes the journey (nothing becomes legacy).

**Roadmap (when a version ships):** a comparison is a roadmap item. `update_journey_comparison(planned_start?,
target_date?, shipped_on?, goal_ids?, opportunity_ids?, add_task_slugs?, remove_task_slugs?)` sets its dates
(`YYYY-MM-DD`, `""` clears), replaces its linked goals and opportunities (slugs of the same project; others are
refused, nothing is written) and links tasks or epics to the version (a task linked elsewhere keeps that link, so
one epic can feed several versions). Comparison reads carry these fields plus `task_slugs`, `forecast` (latest due
date, or epic ETA, of open tasks on its mappings, their solutions and the version itself), `forecast_blocked`
(`null`, or `reason` and `tasks_without_due_date`: set `due_date` on those with `update_task`) and `conflicts`
(`kind`: `late_for_goal`, `not_ready_for_window`, `window_missed`, `forecast_slip`, `over_capacity`, `undated`, `work_before_start`; with
`grade` (`late`: a date set by hand misses the commitment, or it lies before the projected finish range; `at_risk`: it
lies inside the range; null for `undated`), `message` and `object`). A slip is the `forecast_slip` entry in `conflicts`, not a field; `work_before_start` (late) means open leaf tasks behind the version are due before its `planned_start`, so date the work or move the start. **get_roadmap(shipped_since?, include_siblings=false)** returns `items` (planned versions by target date, then
standalone opportunities with `kind` "opportunity": work that belongs to no version), `goal_groups`, `unscheduled`,
the `goals` (end dates) and `opportunities` (windows, e.g. campaigns) to plan against, and `timeline`. Every
planned item carries `value` (`decided` and `if_chosen`: yearly value range, payback, the solutions behind it): never
add `if_chosen` to `decided` or its `hours` to `remaining_hours`, and read `counted_under`, `withheld` and `notes` before
you call a value missing. An open
opportunity is an item with `on_roadmap` true (`update_opportunity(on_roadmap=true)`; `false` removes it) or, with
`on_roadmap` null, while it has a window that has not ended; one linked to a planned version counts under that
version. Every item names its `goal_group` (the goal with the earliest end date it serves, or null) and
`other_goal_ids`; `goal_groups` lists `goal_id`, `title`, `end_date` and `item_ids`, the group without a goal last.
Every planned item also carries `rank` (set by hand, or null), `position` (its place in the order: ranked items,
then unranked ones by earliest commitment and goal priority), `size` (an opportunity's total size, null on a version), `effort_state` (unsized, stub, sized, broken_down),
`remaining_hours` (`human` / `agent`, each `low` / `likely` / `high`) and `projection`: `projected_start`,
`optimistic_finish`, `likely_finish`, `pessimistic_finish` and `bottleneck` (human or agent). Items draw their
hours from the project's planned capacity week by week, strictly in that order; a `planned_start` is the first week
a version draws from, and an open task due later moves the finish to its due date. Without a projection,
`projection_blocked` gives `code` (unsized, no_capacity, beyond_horizon) and `reason`. `rank_order` lists the item
ids in order and `capacity` the hours per week used (`basis` measured, manual or none; set a manual capacity with
`update_project(roadmap_capacity=...)`). Reorder with `update_journey_comparison(roadmap_rank=N)` or
`update_opportunity(roadmap_rank=N)` (1 is first; the others are renumbered; `clear_roadmap_rank=true` unranks):
moving an item up makes it finish earlier and the overtaken ones later.
`include_siblings=true` also lists the planned versions of the workspace's other projects you may read. Every item,
conflict, goal and opportunity then names its `project_key` (edit an item with that key), and `siblings` lists those
projects.
Put a campaign window on an opportunity with `update_opportunity(window_start, window_end)`. The window is a
ready-by period, not the work period: the work goes on `planned_start` / `target_date`, and a linked version must be
live when the window opens (target after `window_start`: `not_ready_for_window`; after `window_end`: `window_missed`).

---

## Touchpoints

**get_touchpoints(touchpoint_type?, parent_slug?, status?, source_slug?, search?, additional_property_key?, additional_property_value?, include_additional_properties=True, include_images=True, include_metrics=False, order_by?, limit=100, offset=0)**
Returns `{total, limit, offset, touchpoints}` (limit max 500; page with `offset` until `offset + len(touchpoints) >= total`).
Each touchpoint has: id, title, description, type, status, analytics_mode, parent_slug, source_slug, tag_names,
images, additional_properties, analytics_match. `search` matches the title (case-insensitive); `additional_property_key` (+ optional
exact `additional_property_value`) finds touchpoints by an external id stored in `additional_properties`.
`source_slug` matches the touchpoint's own linked source **or** an app analytics source: an analytics-slice
touchpoint links a per-touchpoint wrapper source (`source_slug`) and names the analytics source it slices in
`analytics_match.analytics_source_slug`. Example: `source_slug="DC3-7"` (the app analytics source) lists every
slice of DC3-7 such as Home; `source_slug="DC3-8"` (Home's wrapper) lists only Home.

**create_touchpoint()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| title | Yes | str | Touchpoint title |
| touchpoint_type | Yes | str | Type: X, LinkedIn, Email, etc. |
| parent_slug | No | str | Parent touchpoint slug |
| icon | No | str | Icon name |
| description | No | str | Description |
| tags | No | list[str] | Tag names |
| source | No | dict | Analytics source config (see below) |
| scheduled_at | No | str | ISO datetime when PLANNED → ACTIVE |
| active_until | No | str | ISO datetime when ACTIVE → RETIRED |
| auto_transition | No | bool | Enable auto-status transitions (default: true) |
| content_text | No | str | Post body text; auto-creates linked Content record |

**Scheduling Notes:**
- If `scheduled_at` is set, status is automatically set to PLANNED
- Background task auto-transitions status when dates pass (if `auto_transition=true`)
- Use for social media posts, campaigns, time-limited content

**Source Configuration Modes:**

```python
# Mode 1: No analytics (default when omitted)
create_touchpoint(project_key="STE", title="...", touchpoint_type="Process")

# Mode 2: Link existing source
create_touchpoint(
    project_key="STE",
    title="...",
    touchpoint_type="X",
    source={"mode": "existing", "source_slug": "STE-150"}
)

# Mode 3: Create new source
create_touchpoint(
    project_key="STE",
    title="Day 14 Post",
    touchpoint_type="X",
    source={
        "mode": "new",
        "connector_type": "X (Manual)",
        "config": {"url": "https://x.com/..."},
        "description": "Post content..."
    }
)

# Mode 4: Promote existing content (preserves inspired_by lineage)
create_touchpoint(
    project_key="STE",
    title="LinkedIn Post",
    touchpoint_type="LinkedIn",
    source={
        "mode": "from_content",
        "content_id": 42,              # Content ID of the post idea
        "connector_type": "linkedin_manual"  # optional, inferred from content metadata
    }
)
```

> **`from_content` mode** uses `promote_content_to_source()` which preserves `inspired_by` references from the Content's metadata as `related_sources` on the new Source. Use this when promoting post ideas created via `create_content` with `inspired_by` metadata.

**create_touchpoints_bulk(touchpoints, atomic=True)**
Many touchpoints in one call (max 200), each with the `create_touchpoint` fields plus `parent_index` (an earlier item
of the same call as parent). Returns `items` in input order: `{index, touchpoint_slug, title}` or `{index, error}`.
`atomic=true` rolls everything back on any error (`rolled_back=true`); `atomic=false` keeps the valid items.

**add_touchpoint_image(touchpoint_slug, upload_id, caption?, interaction_slug?)** /
**add_touchpoint_images(touchpoint_slug, images=[{upload_id, caption?, interaction_slug?}])**
Screenshots of a touchpoint. For many images: `request_upload_url(max_files=N)`, one
`curl -X POST {upload_url} -F file=@1.png -F file=@2.png ...`, then `add_touchpoint_images` with upload ids
`{token}:{index}` or `{token}:{filename}` (appended in list order, all-or-nothing, max 50). A file the touchpoint
already has (same bytes) is skipped and returned with `duplicate=true`.

**update_touchpoint(slug, ...)**
| Parameter | Type | Description |
|-----------|------|-------------|
| title, description | str | Basic fields |
| touchpoint_type | str | TouchpointType name |
| status | str | TouchpointStatus name |
| parent_slug | str | Parent touchpoint |
| icon | str | Icon name |
| analytics_mode | str | own, aggregate, none |
| source_slug | str | Link to existing source |
| tag_names | list[str] | Set tags (replaces the set) |
| add_tag_names / remove_tag_names | list[str] | Add or remove tags, keep the others; the result has `tag_names` |
| scheduled_at | str | ISO datetime for activation |
| active_until | str | ISO datetime for retirement |
| auto_transition | bool | Enable auto-status transitions |
| cascade_title | bool | Also update source + content titles (requires matching titles) |
| cascade_tags | bool | Also give the linked source the new tags (requires the source to have had the old ones) |

**delete_touchpoint(slug, force=False)**
Set `force=True` to delete children.
