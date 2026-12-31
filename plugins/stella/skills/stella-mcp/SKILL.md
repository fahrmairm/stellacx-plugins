---
name: stella-mcp
description: This skill should be used when reading, creating or updating records in Stella through its MCP tools (goals, insights, journeys, touchpoints, sources, tasks, wiki and notes, artifacts, agents, administration), and when asked to work on, implement or fix a Stella task in code (e.g. "work on STE-123"; call claim_task first). Preferred over direct DB access for writes, especially for multi-model operations like touchpoints with sources and metrics. MCP tools replicate the UI's automatic setup logic programmatically.
---

# Stella MCP Tools

This skill provides guidance for using stella's MCP (Model Context Protocol) tools to create and manage records. MCP tools are the **preferred method for all CRUD operations** as they replicate the UI's automatic setup logic.

## When to Use This Skill

Use this skill when you need to:
- Create, read, update, or delete any stella entity
- Manage goals, insights, opportunities, solutions, decisions
- Manage personas, interactions, touchpoints, sources
- Manage customers, content, notes, tasks, comments
- Add metrics to sources (via connector actions)
- Publish HTML artifacts to the project team (permissions, anchored comments, analytics) or as public links
- Query analytics events or customer feedback
- Manage agent profiles, runs, and agent-profile guardrails (screening of an agent's tool calls; not experiment metric guardrails)
- Any write operation that the UI handles automatically

## Design Philosophy

**Invoke existing infrastructure, don't reinvent:**
- Tools invoke the existing connector plugin architecture
- Actions are connector-specific (different fields per connector)
- All tools use slug-based identification (e.g., `STE-123`). Task tools name the task `slug`; `task_slug` and `task_key` are accepted as deprecated aliases of the same value (different values are refused)
- Partial updates supported (only update provided fields)

---

## Read vs Write Tools

The server has about 220 tools and mixes reads and writes in one list. Tell them apart before you call anything:

- **Read tools** are named `get_*`, `list_*`, `search_*`, `query_*`, `resolve_*`, `compare_*` or `check_*`, plus `follow_task`. They need only the `mcp:read` scope, never change data and carry the MCP `readOnlyHint` annotation (Claude lists them as read-only tools).
- **Write tools** are all the others (`create_*`, `update_*`, `delete_*`, `set_*`, `record_*`, `start_task`, `journal`, `publish_artifact`, ...). They need `mcp:write` and every call is logged under your credential. One exception to the name rule: `resolve_artifact_comment` writes. Tools that remove or retire data (`delete_*`, `archive_*`, `cancel_*`) also carry `destructiveHint`; on clients that support elicitation a person is asked to confirm them in the call, and a declined call returns `declined: true` with nothing changed.
- **Admin tools** (`mcp:admin`) are titled "Admin:" and their description starts with "Admin tool"; they only show up for connections authorized with Full access.

A safe read-only inventory of a project: `list_projects` → `get_project` → `get_goals` / `get_insights` / `get_opportunities` / `get_solutions` / `get_personas` / `get_interactions` / `get_touchpoints` / `get_metrics` / `get_tasks` → `list_notes` (project wiki, no `agent_email` needed) and `search_wiki` / `get_wiki_page`.

In the lists below, read tools are in the Get column or marked *(read)*; everything else writes. Parameters and return shapes are in the reference files (see Reference files).

---

## Quick Reference: All MCP Tools (~220)

### Core Business Entities

| Entity | Get | Create | Update | Delete |
|--------|-----|--------|--------|--------|
| Goals | `get_goals` / `get_experiment_verdict` / `get_weekly_review` / `check_experiment_block` | `create_goal` | `update_goal` / `experiment_bind_metric` | `delete_goal` |
| Metrics | `get_metrics` | `create_metric` / `record_metric_value` / `record_metric_values` | `update_metric` / `update_metric_value` | `delete_metric` / `delete_metric_value` |
| Insights | `get_insights` | `create_insight` | `update_insight` | `delete_insight` |
| Opportunities | `get_opportunities` / `get_opportunity` | `create_opportunity` | `update_opportunity` / `reframe_opportunity_as_solution` / `merge_opportunity` | `delete_opportunity` |
| Value drivers (what solving an opportunity is worth per year) | `get_value_drivers` | `create_value_driver` | `update_value_driver` | `delete_value_driver` |
| Proposed solutions (draft tasks on an opportunity) and the one decision over them | `get_opportunity` (`solutions`, `decision`) | `add_solution` / `create_task(is_draft=true)` | `update_task(decision_check=...)` / `decide_opportunity` (a person's decision) / `settle_rival_test` (person) / `record_opportunity_result` (person) | `cancel_task(reason="declined")` |
| Return of a proposed solution (cost, captured value, payback) | `get_solution_roi` | — (computed) | `set_solution_capture` / `set_solution_running_cost` | `clear=true` on either |
| Realized value of a decision (against its estimate) | `get_opportunity` (`decision.realized`) | `record_realized_value` (person) | `record_realized_value` (a correction) | — |
| `Solution` records (older proposals; propose new ones as draft tasks) | `get_solutions` / `get_solution` | — (`create_solution` is retired) | `update_solution` | `delete_solution` |
| Idea validation (validate tasks) | `get_task` (`results.validation`) | — (filed by Stella; backlog: `validation_file_backlog`, person) | `validation_record_triage` / `validation_link_evidence` / `validation_recommend` / `validation_decide` (person) | — |
| Personas | `get_personas` | `create_persona` | `update_persona` | `delete_persona` |
| Interactions | `get_interactions`, `get_journey_board` (board as rendered) | `create_interaction` / `create_journey` / `add_interaction_steps` | `update_interaction` (`pinned` pins a journey as a tab) / `update_interactions_bulk` | `delete_interaction` |
| Touchpoints | `get_touchpoints` | `create_touchpoint` / `create_touchpoints_bulk` / `add_touchpoint_image(s)` | `update_touchpoint` | `delete_touchpoint` |
| Sources | `get_sources` / `get_source` | `create_source` | `update_source` | `delete_source` |
| Evidence | `get_evidence` | `create_evidence` / `create_evidence_bulk` | — | — |
| References | `get_references` / `get_unreferenced_datapoints` | — (via evidence) | — | — |
| Customers | `get_customers` | `create_customer` | `update_customer` | `delete_customer` |
| Customer accounts | `get_accounts` (`kind=`) | `create_account` | `update_account` | — |
| Sales deals / pipeline (manual; CRM deals read-only) | `get_deals`, `get_accounts` (`deals`) | `create_deal` | `update_deal` | — |
| Deal links to opportunities (agent proposes, person decides) | `get_deal_link_suggestions`, `get_due_deal_link_checks` | `submit_deal_link_suggestions` | `decide_deal_link_suggestions` (person) | — |
| Account profile values (with source + confidence) | `get_account_attributes`, `get_account_suggestions` | `upsert_account_attribute`, `submit_account_suggestions` | `decide_account_suggestions` (person), `update_account(attributes=)` | — |
| Competitors (accounts with `kind=competitor`) | `get_competitor_watchlist` | `upsert_competitor` / `record_competitor_change` | `upsert_competitor` | — |
| Account monitoring (catalog criteria per customer account) | `get_account_monitoring` / `get_due_monitoring_checks` / `get_monitoring_proposals` / `get_monitoring_catalog` | `submit_monitoring_check` / `decide_monitoring_proposal` | `upsert_monitoring_criterion` | — |
| Decisions | `get_decisions` | `create_decision` | `update_decision` | — |
| Content | `get_content` / `list_contents` / `get_content_adoption` | `create_content` | `update_content` | `archive_content` |
| Notes | `get_note` / `list_notes` | `create_note` | `update_note` | `delete_note` |
| Comments | `list_comments` | `create_comment` | `update_comment` | `delete_comment` |
| Tasks | `get_tasks` / `get_task` / `get_task_history` / `follow_task` | `create_task` | `update_task` | `delete_task` |
| Artifacts | `list_artifacts`, `get_artifact`, `get_artifact_comments` | `publish_artifact` | `publish_artifact` (artifact_id), `set_artifact_access`, `set_artifact_pinned` (sidebar tab), `resolve_artifact_comment`, `create_artifact_public_link`, `revoke_artifact_public_link` | — (UI only) |
| Boards (public links) | `get_shared_artifacts` | `create_shared_artifact` | `update_shared_artifact` | — |
| Dashboards | `get_dashboards` / `list_dashboard_templates` | `create_dashboard` (from a template, idempotent) | `update_dashboard` (pin as tab, title) | — (UI only) |
| Feedbacks | `get_feedbacks` (incl. open `insight_suggestions`) | — | `update_feedback_status`, `decide_insight_suggestion`, `suggest_journey_insights` | — |

**Person vs account:** a customer is a person (`create_customer`, slug `C-{number}`). A company, organization,
competitor or school is an account (`create_account`, slug `A-{number}`), even with no members yet (e.g. a
competitor being watched). Never create a company as a customer, not even with `customer_type="competitor"`:
that is a person's relationship (someone at a rival). People join an account as members.

**Filing an idea or a coding task: the shape check** (ADR 0008, where the project's flag `judge-idea-shape` is on). `create_opportunity` and `create_task(coding=true)` have a small model read what you file and refuse a shape that does not fit the call once, naming the call that fits (a known change → `create_task(coding=true)`, a fix → the problem as an opportunity and the fix on it with `add_solution`, a problem or untested claim → `create_opportunity`); nothing is written. Make that call, or override with the same call plus `confirm_shape=true` and a one-line `shape_reason`. A solution proposed as a draft is not judged, unless the draft is filed with a coding activity. An idea its validate task retypes closes with status type `filed_as_task` ("Retyped"); `resolve_slug` returns `filed_as_task`, the coding task it became. Details: `references/tasks.md` and `references/strategy.md`.

### Additional Entity Tools

- `get_active_insights` *(read)* - Get insights for date range with formatted report
- `get_customer_journey_steps` *(read)* - Get journey interactions for a product
- `get_source_actions` *(read)* / `execute_source_action` *(write)* - Connector action discovery and execution
- `resolve_repo_project` *(read)* - Which projects work on a git repository, from its origin remote (any member; offering a new task in a coding session: `create_task`, then `claim_task`)
- `get_error_issues` / `get_error_issue` *(read)*, `update_error_issue` / `create_task_from_error_issue` *(write)* - Errors that Sentry SDKs report to the project's error-tracking connector, grouped into issues: list and read them (stack trace, recent events), resolve or ignore them, file a linked coding task whose deploy resolves the issue (see `references/tasks.md`)
- Filing a code change for later: `create_task(..., estimate=..., coding=true, dispatch=false)`, never a plain task (Stella picks the coding activity from the estimate; see `references/tasks.md`)
- Filing a task from a request that came with a screenshot or file: upload each with `request_upload_url` and pass the ids as `create_task(attachment_upload_ids=[...])`, so the task keeps what the person showed you
- A task that needs a person's OK before anyone starts it: add `request_dispatch_ok=true` (not a sentence in the summary); it lands in their "Awaiting dispatch OK" queue and daily digest
- `list_repo_connectors` / `get_repo_connector` *(read)* - Read how a project's GitHub repository connectors are set up (Builder+, see `references/platform.md`; `update_repo_connector` *(admin)* changes their PR pipeline settings such as `deploy_mode`)
- `list_repo_files` / `get_repo_file` / `search_repo_files` *(read)* - List a directory, read a file or search the text of the linked repository at any branch, tag or commit, without `gh` or a checkout (Builder+, see `references/platform.md`)
- `get_design_context` *(read)* - The repository's design system for mock-ups and UI work: tokens, every component with its parameters, UI rules, and the real source of single components (`sources`)
- `get_inbound_emails` *(read)* - Mail to the project's feedback addresses as metadata: status, reject reason, sender check, attachment scans (Builder+, see `references/platform.md`)
- `create_source_from_content` *(write)* - Promote content to source (preserves lineage)
- `extract_content` *(write)* - Extract article content from URL
- `create_decision_board` *(write)* - Generate shareable decision presentation
- `search_notes` / `get_backlinks` *(read)*, `journal` / `append_to_note` *(write)* - Note utilities
- `search_wiki` / `get_wiki_page` *(read)* - Search and read the project wiki (no `agent_email`)
- `get_playbooks` *(read)* / `register_playbook` *(write)* - Project playbooks: document pages served as skills to the project's agents (see `references/collaboration.md`)
- `get_skill_version_scores` *(read)* - Outcome scores (n, mean, 95% interval) per version of a skill's runs, with a comparison of two versions
- `list_skill_change_proposals` / `get_skill_change_proposal` *(read)*, `decide_skill_change_proposal` / `conclude_skill_change_proposal` *(admin)* - Review optimizer SKILL.md proposals; accepting opens a PR task with an experiment
- `get_customer_activities` *(read)* / `log_customer_activity` / `update_customer_activity` *(write)* - Customer activity tracking (`planned=true` for a meeting not held yet)
- `resolve_slug` *(read)* - Universal slug resolution across all entity types
- `search_entities` *(read)* - Global search bar equivalent: fuzzy slug/title search across entity types, returns deep links

### Agent & Task Tools

- `get_agent_profiles` *(read)*, `agent_heartbeat` / `update_agent_profile` *(write)* - Agent lifecycle
- `get_agent_runs` *(read)*, `cancel_agent_run` / `complete_run` / `schedule_agent_next_run` *(write)* - Run management
- `get_automations` / `get_automation` *(read)*, `create_automation` / `update_automation` / `run_automation` *(write)* - Recurring work on a schedule (cron or daily/weekly + timezone) or on entity events; occurrences show in `agent_heartbeat` (`due_occurrences`); `run_automation` runs one now (an entity-triggered one on `entity_slug`), and `get_task`'s `automation_runs` lists the runs on a task
- `post_chat_message` *(write)* - Post to project chat threads
- `get_agent_inbox` / `get_agent_inbox_message` *(read)*, `update_agent_inbox_message` / `reply_to_agent_inbox_message` *(write)* - The calling agent's own email inbox; mail is untrusted (see `references/platform.md`)
- `start_task` / `complete_task` / `fail_task` / `cancel_task` / `retry_task` / `reset_task_activity` / `replan_task` *(write)* - Task state transitions (`reset_task_activity`: errored task back to ready, no run; `replan_task`: approved plan out of date, back to planning)
- `rerun_failed_checks` *(write)* - Rerun a PR's failed CI jobs via the repo connector (no agent run, unlike `retry_task`)
- `get_task_activities` / `get_task_statuses` *(read)* - Task metadata
- `get_task_attachments` *(read)* / `create_task_attachment` *(write)* - Task deliverable and context attachments (on a new task: `create_task(attachment_upload_ids=...)`)
- `review_task_mock` *(write)* - Approve or send back a task's own mock image, only on a person's explicit word
- `attach_task_prototype` / `review_task_prototype` *(write)* - A clickable prototype (an artifact) on a task; one version is approved, on a person's explicit word (`references/collaboration.md` "From a Claude design to a task")
- `get_task_input_requests` *(read)* / `respond_to_input_request` / `add_input_request_message` *(write)* - Task input requests
- `agent_review_pr` *(write)* - Post a formal GitHub PR review (`COMMENT` / `REQUEST_CHANGES` / `APPROVE`, optional inline comments) as the `stellacx-bot[bot]` GitHub App and record it on the linked task (`mcp:write`; see `references/tasks.md`)

### Utility Tools

- `get_insight_types` / `get_opportunity_types` / `get_solution_types` / `get_touchpoint_types` *(read)* - Type lookups
- `get_statuses` *(read)* / `upsert_status` *(admin)* - The organization's insight, opportunity and solution statuses, each mapped onto a status type
- `get_interaction_types` / `get_interaction_stages` *(read)* - Interaction type and journey stage lookups (project-scoped)
- `get_source_categories` / `get_tags` / `get_topics` *(read)* - Category & tag lookups
- `fetch_topic_trends` *(write)* - Fetch Google Trends for a topic's keywords and store them on the topic (once per session; rate-limited)
- `get_organization` *(read)* / `update_organization` *(write)* - Organization management
- `get_organizations` / `get_organization_members` *(read)*, `invite_organization_member` / `create_signup_invitation` *(write)* - Organization administration (OAuth, all projects)
- `get_workspaces` / `get_teams` *(read)*, `create_workspace` / `update_workspace` / `set_project_owner` / `create_team` / `update_team_members` / `set_default_entity_permissions` / `set_entity_permissions` / `move_entity` *(write)* - Workspace structure and sharing
- `list_projects` *(read)* - Projects and scopes the current credential can use (call this first when the project key is unknown)
- `get_project` / `get_cx_maturity` / `get_project_usage` / `get_project_health` *(read)*, `update_project` *(write)* - Project management; `get_project_usage` (how a project uses Stella) and `get_project_health` (its 0-100 health score and what costs points) work for every member of the project
- `query_analytics_events` / `check_touchpoint_match` / `get_route_catalog` / `get_product_adoption` *(read)* - Analytics event querying with aggregation; verify a touchpoint's match against a test visit (up to 90 days back) and tell a rule naming a missing route from no visits; the app's routes and events at the deployed commit; how the project's own product is adopted by its users
- `submit_stella_feedback` *(write, but allowed for read-only credentials)* - Feedback about Stella itself (no project_key, any credential incl. read-only)
- `submit_agent_feedback` *(write)* - Agent self-reported feedback into a project you can write
- `get_surveys` / `get_survey_submissions` *(read)*, `create_survey` / `update_survey` / `issue_survey_widget_key` *(write)* - Feedback widget setup (create, origins, embed key + snippet); `configure_survey_questionnaire` / `create_survey_round` / `send_survey_round` *(write)*, `get_survey_rounds` *(read)* - questionnaires with areas and thresholds, account survey rounds
- `request_upload_url` *(write)* - Get temporary upload URL for file attachments
- `get_my_profile` *(read)* / `update_my_profile` *(write)* - Your own name, role and profile picture (people via OAuth, external agents via their own key)

---

## Tool Loading

MCP tools are deferred and must be loaded before use:

```
# Load all stella tools
ToolSearch query: "+stella"

# Load specific tool
ToolSearch query: "select:mcp__stella__create_insight"
```

---

## Common Patterns

### Slug-Based Identification

All entities use project-scoped slugs in format `{KEY}-{number}`:
- Returns: `{"id": "STE-123", "title": "..."}`
- References: Use slugs for linking (e.g., `insight_slugs=["STE-7", "STE-8"]`)

<!-- stella-skill: scope=mcp:write -->
### Partial Updates

Update operations only modify provided fields:
```python
update_insight(
    project_key="STE",
    slug="STE-7",
    title="New Title"  # Only title changes
    # Other fields unchanged
)
```

### M2M Relationship Updates

Three modes for many-to-many fields:

```python
# Mode 1: Replace all (set)
update_goal(project_key="STE", slug="STE-1", opportunity_slugs=["STE-5", "STE-6"])

# Mode 2: Add to existing
update_goal(project_key="STE", slug="STE-1", add_opportunity_slugs=["STE-7"])

# Mode 3: Remove from existing
update_goal(project_key="STE", slug="STE-1", remove_opportunity_slugs=["STE-5"])
```

### Delete Operations

- Simple delete: `delete_insight(project_key="STE", slug="STE-7")`
- Force delete (with children): `delete_goal(project_key="STE", slug="STE-1", force=True)`
<!-- /stella-skill -->

---

## Reference files

The full tool reference is split by area. Read the file for the area you work in before you call its tools; each lists parameters, return shapes and rules.

| Read | When you work with |
|------|--------------------|
| `references/strategy.md` | goals, metrics (baselines, measurements), insights, opportunities (reframing), solutions, idea validation (validate tasks), personas, decisions |
| `references/journeys.md` | interactions and journeys, journey comparisons (variants), touchpoints |
| `references/sources.md` | sources, evidence, references, source actions (connector metrics), content, customers |
| `references/tasks.md` | tasks: lifecycle, coding tasks, attachments, input requests, change proposals, experiments, feature flags |
| `references/collaboration.md` | notes and the project wiki, comments, HTML artifacts and public links |
| `references/platform.md` | repository, Cloudflare and Email connectors (feedback addresses), agents and runs, agent inboxes, your own profile, lookups, organizations and projects, utility tools (search, feedback, analytics, surveys, uploads) |

<!-- stella-skill: scope=mcp:write -->
For multi-step write workflows (social post tracking, experiment metrics, feedback to solution, hypothesis to verdict), read `references/workflows.md`.
<!-- /stella-skill -->

<!-- stella-skill: scope=mcp:admin -->
For Full access administration (organizations, members, agent MCP keys, workspaces, teams, permissions, moving items, survey setup), read `references/admin.md`.
<!-- /stella-skill -->

---

## Platform Constants

| Platform | Parent Slug | Touchpoint Type | Connector Type |
|----------|-------------|-----------------|----------------|
| X/Twitter | STE-73 | X | X (Manual) |
| LinkedIn | STE-72 | LinkedIn | LinkedIn (Manual) |

---

## Project Context

Every domain tool takes a `project_key` (e.g. `"STE"`). Call `list_projects` to see the projects, their keys and the scopes your credential has in each. Task tools (and comments on a slug) may leave it out: `get_task(slug="STE-42")` takes the key from the slug.

- Slug format: `{KEY}-{number}` (e.g. `STE-123`); customers use `C-{number}`, accounts `A-{number}`
- Writes are attributed to the credential's user (every write is logged under it)

---

## Why MCP Tools Over Direct DB?

1. **Invokes plugin infrastructure** - Respects connector-specific validation
2. **Automatic linking** - Handles parent-child relationships correctly
3. **Validation** - Validates slugs and references before creating
4. **Defaults** - Applies correct default statuses, types, and owners
5. **Multi-model consistency** - Atomic transactions
6. **Dashboard creation** - Touchpoint tools auto-create dashboards

## Fallback: stella-tool Skill

If browser-based interaction is needed, use `stella-tool` for automation.

<!-- stella-skill: scope=mcp:write -->
## Gotchas

### 1. LinkedIn connector requires `account_id`

The `create_touchpoint` source config for LinkedIn must include `account_id`:
```python
source={"mode": "new", "connector_type": "LinkedIn (Manual)",
        "config": {"account_id": "fahrmair"}}
```
Without it you get: `{'errors': {'account_id': ['This field is required.']}}`

### 2. `create_touchpoint` creates Content records when `content_text` is provided

Pass `content_text="..."` to `create_touchpoint` to automatically create a linked Content record. The result includes `content_id`. Without `content_text`, no Content is created (Touchpoint + Source only).

### 3. Use `cascade_title` for title consistency across layers

Post data spans three models. When updating titles, prefer `cascade_title=True`:
```python
update_touchpoint(project_key="STE", slug="STE-xxx", title="Day 25", cascade_title=True)
```
This atomically updates touchpoint, source, and content titles. It verifies all titles match before cascading and rolls back if they differ.

If titles have diverged between entities, `cascade_title` will raise a `ValueError`. In that case, fall back to updating each layer manually:
- `update_touchpoint(slug=..., title=...)`
- `update_source(slug=..., title=...)`
- `update_content(content_id=..., title=...)`

### 4. Touchpoint activation requires `source.effective_url` (not content URL)

When activating a touchpoint (`status="active"`) with `analytics_mode=own`, the system validates that `source.effective_url` exists. This URL comes from `source.connector_config["url"]`, NOT from the content record's URL.

The activation flow requires three steps:
1. `update_content(content_id=..., url="https://...")` — sets the content URL (for display)
2. `update_source(slug=..., connector_config={"url": "https://..."})` — sets the source URL (**required for activation**)
3. `update_touchpoint(slug=..., status="active")` — now succeeds

Without step 2, you get: `ValidationError: Cannot activate touchpoint without a source URL.`

### 5. LinkedIn post URLs: use permanent format, not feed URNs

LinkedIn has two URL formats:
- **Feed URN** (temporary): `https://www.linkedin.com/feed/update/urn:li:activity:123.../`
- **Permanent** (correct): `https://www.linkedin.com/posts/fahrmair_slug-activity-1234567890123456789-abcd`

Always use the permanent format for `connector_config.url` and content URLs. Get it from LinkedIn's 3-dot menu → "Copy link to post".

### 6. Writes are attributed and logged

Every write tool call is logged (`ActionLog`, like web UI edits) under the credential's user; task changes show up in the task's
Activity timeline ("Polaris changed status · progress"). An external agent must connect MCP with **its own** OAuth
consent, or its work is attributed to whoever authorized the connection. Shared credentials (internal runtimes, API
keys) attribute writes to the user named by `agent_email`, so pass it.

### 7. Metric values: one per `measured_at`, and timezones are required

`record_metric_value` refuses a second value at the same `measured_at` (it never overwrites) and a `measured_at` without a timezone. To fix one wrong manual value (wrong number or wrong `measured_at`), use `update_metric_value` or `delete_metric_value` with a `reason`; never `delete_metric`, which drops the whole history. To load a metric's history (several past values), use `record_metric_values` once per metric: all items are stored or none. A metric assigned to a key result stays assigned only while that key result exists: `update_goal(key_results=[...])` replaces the key results, so assign experiment metrics to the goal (`goal_slug`) when the key results may still change.

<!-- /stella-skill -->

## Reporting Missing Capabilities

When you need functionality that doesn't exist:
1. Use `stella-tool` skill for browser automation
2. Note what generic tool would help
3. Use `/dogfooding` skill to record the need
