<!-- stella-skill-file: scope=mcp:write -->
# Specialized workflows

Multi-step write workflows: social post tracking, experiment metrics, feedback to solution, hypothesis to verdict. Part of the `stella-mcp` skill; start with its `SKILL.md`.

## Social Media Post Tracking

**Step 1: Create touchpoint with new analytics source**
```python
create_touchpoint(
    project_key="STE",
    title="Day 14 - NPS Critique",
    touchpoint_type="X",
    parent_slug="STE-73",
    tags=["build-in-public-jan-2026"],
    source={
        "mode": "new",
        "connector_type": "X (Manual)",
        "config": {"url": "https://x.com/isekainocto/status/123..."},
        "description": "Brief summary of the post"
    },
    content_text="Full post content here..."
)
```

**Step 2: Add metrics via `execute_source_action`**

Use `get_source_actions(source_slug)` first to discover available fields per connector type.

**X (Manual) example:**
```python
execute_source_action(
    source_slug="STE-181",
    action_name="add_data",
    data={
        "recorded_at": "2026-01-30",
        "impressions": 1250,
        "likes": 45,
        "replies": 8,
        "reposts": 3,
        "bookmarks": 12,
        "video_views": 0
    }
)
```

**LinkedIn (Manual) example:**
```python
execute_source_action(
    source_slug="STE-187",
    action_name="add_data",
    data={
        "recorded_at": "2026-02-09",
        "impressions": 121,
        "reach": 64,           # Members reached (unique)
        "reactions": 2,
        "comments": 0,
        "reposts": 0,
        "saves": 0,
        "sends": 0,            # Sends on LinkedIn
        "profile_viewers": 1,
        "followers_gained": 0,
        "video_views": 0       # Video posts only
    }
)
```

**Note:** Field names differ between connectors. Always use `get_source_actions()` to discover the correct fields for a source's connector type.

---

## Experiment Metrics (metric, baseline, measurements, evidence)

Keep an experiment readable entirely inside Stella:

```python
# 1. Define the metric, assigned to the goal it measures
m = create_metric(project_key="STE", name="experiments_readable_share", unit="%",
                  description="Share of experiments whose metric, baseline and verdict live in Stella",
                  target_value=80, goal_slug="STE-12")
# 2. Record the baseline, then every measurement, each with its own measured_at
record_metric_value(project_key="STE", metric_slug=m["id"], value=0,
                    measured_at="2026-11-21T09:00:00Z", source="STE-1155 baseline")
record_metric_value(project_key="STE", metric_slug=m["id"], value=66.7,
                    measured_at="2026-12-19T09:00:00Z", source="weekly review", notes="2 of 3")
# 3. Read the history back (oldest first)
get_metrics(project_key="STE", metric_slug=m["id"], include_history=True)
# Fix a wrong target or a missing key result assignment without losing the values
update_metric(project_key="STE", metric_slug=m["id"], target_value=75, add_key_result_ids=[42])
# 4. Link the evidence: insights that support the solution under test
update_solution(project_key="STE", slug="STE-40", add_insight_slugs=["STE-31"])
```

---

## Feedback-to-Solution Funnel

```python
# 1. Create insight from customer signal
create_insight(
    project_key="STE",
    title="Users confused by complex setup",
    summary="Setup wizard has too many steps",
    insight_type="pain",
    tag_names=["onboarding", "ux"]
)

# 2. Add evidence to validate the insight
create_evidence_bulk(
    project_key="STE",
    insight_slug="STE-179",
    evidence_items=[
        {
            "title": "Users report confusion during setup",
            "reasoning": "Multiple reviews cite difficulty completing initial configuration",
            "relevance_score": 8,
            "references": [
                {"source_slug": "STE-150", "quote": "Setup was confusing", "datapoint_id": 42},
                {"source_slug": "STE-150", "quote": "Too many steps before I could use it", "datapoint_id": 87},
            ]
        }
    ]
)
# insight.validation is now auto-computed from evidence scores

# 3. Create opportunity linking validated insights
create_opportunity(
    project_key="STE",
    title="Simplify onboarding experience",
    summary="Reduce setup steps from 8 to 3",
    description="Full analysis...",
    insight_slugs=["STE-179", "STE-180"]
)

# Creating an opportunity files its validate task "Validate: <title>" (ADR 0006, where switched
# on). Its agent triages it, links evidence and recommends; a person decides with
# validation_decide. See strategy.md "Idea validation".

# 3b. Size M or larger: what solving it is worth per year (needed before a "go")
create_value_driver(
    project_key="STE", opportunity_slug="STE-50", driver_type="cost_to_serve",
    params={"baseline": 400, "projected": {"low": 300, "mid": 200, "high": 100},
            "cost_per_unit": 12, "periods_per_year": 1},
    reason="Assumed: support estimates 400 setup tickets a year at 12 EUR each"
)

# 4. Propose solutions on it: draft tasks nobody can start yet
add_solution(project_key="STE", slug="STE-50", title="Quick-start wizard",
             summary="Single-page setup with smart defaults")            # -> task_slug STE-51
create_task(project_key="STE", title="Setup by importing a template", is_draft=True,
            content_type="opportunity", content_slug="STE-50", rival_slugs=["STE-51"])  # -> STE-52

# 4a. Check each: four answers and one advice, how big is it, which share of the value does it capture
update_task(project_key="STE", slug="STE-51", decision_check={
    "verdict": "holds_up", "summary": "Most drop-offs are in steps 3 to 6, which it removes",
    "answers": {
        "gain": "Setup takes minutes instead of an hour. Importing old data stays manual; the template import would solve that too",
        "cost": "About a week, nothing extra to run. The template import costs twice as much",
        "fail": "The defaults may not fit. Cheapest test: five new teams on a clickable page",
        "undo": "Yes, the old setup stays reachable"},
    "advice": "build", "risk": "Defaults that do not fit send teams back to support",
    "still_open": ["The draft has no acceptance criteria"],
    "speaks_for": ["5 of 8 reviews name the number of steps"], "speaks_against": ["Defaults do not fit every team"],
    "ui_change": True, "size": "M",
    "shares": [{"opportunity_slug": "STE-50", "low": 0.3, "mid": 0.5, "high": 0.7, "reason": "Assumed: half of the tickets are about these steps"}]
})
get_solution_roi(project_key="STE", opportunity_slug="STE-50")   # cost, value per year, payback

# 4b. The person's decision: one per opportunity. STE-52 closes as superseded
decide_opportunity(project_key="STE", slug="STE-50", outcome="build", chosen_slugs=["STE-51"],
                   measure={"label": "Setup tickets per year", "before": "400", "goal": "200"})
# STE-51 is now a normal task: add acceptance criteria, then dispatch or claim it. Once it is live a
# person answers record_opportunity_result(...) and, later, record_realized_value(...).

# 5. Link an existing task to the opportunity (a task linked elsewhere keeps that
#     primary link and gets an additional link here)
update_opportunity(project_key="STE", slug="STE-50", add_task_slugs=["STE-1696"])

# 6. Link the opportunity to a goal
update_goal(
    project_key="STE",
    slug="STE-1",
    add_opportunity_slugs=["STE-50"]
)
```

---

## Hypothesis → Experiment → Verdict

```python
# 1. The belief, as a theory insight (skip if it already exists)
create_insight(project_key="STE", insight_type="theory",
               title="Most 5xx errors come from deploy restarts")

# 2. The task that runs the test, linked to what it tests; no dispatch
create_task(project_key="STE", title="Experiment: zero-downtime deploys cut 5xx",
            summary="If deploys are zero-downtime, weekly 5xx share drops 2.08% -> <0.2%. Kill >=1.0%. Guardrail: p95 +10% max.",
            content_type="insight", content_slug="STE-<theory>", dispatch=False)

# 3. Pre-register before start_task (whole object; guardrails and window.length_days required).
#    The response's experiment_registration says complete/missing; Stella stamps registered_at.
update_task(project_key="STE", slug="STE-<task>", results={"experiment": {..., "window": {"length_days": 7}}})

# 4. The change is live. Coding task: the window opens when its PR is Online.
#    No repository: open it yourself.
experiment_start_window(project_key="STE", slug="STE-<task>", started_at="2026-11-27T09:00:00+01:00")

# 5. Re-measure while verifying
experiment_record_reading(project_key="STE", slug="STE-<task>",
                          values={"primary": 0.0015, "guardrails": {"origin_p95_ms": 910}},
                          measured_at="2026-12-04T09:00:00+01:00", source="cloudflare zone analytics")

# 6. Verdict: verified | fixing | kept_new_hypothesis | kept_followup (+ follow_up_task) |
#    reverting (+ verdict). Posts a comment and
#    writes evidence on hypothesis_insight (+ if supported, - if refuted).
experiment_set_outcome(project_key="STE", slug="STE-<task>", outcome="verified",
                       learning="We observed 5xx at 0.15% with p95 within +2%, so we keep zero-downtime deploys.")

# 7. If the verdict changes the plan: create_decision(...)
```

Do not write `phase` or `verdict` with `update_task`: the outcome tools set them and act on them. A coding task's own acceptance criterion that can only be read in production is not an experiment: register it as a custom check under `results.verification` on that task and use `verification_record_reading` / `verification_set_outcome` (most coding tasks need none; the standard check after deploy covers them). The full loop for people new to Stella is the `verified-improvement-loop` skill.

Gaps (as of 2026-11-25): baseline, kill threshold and guardrails have no Metric fields; they stay in `results.experiment`. Attach an assumption (`theory` insight) to the opportunity it is about with `update_opportunity(add_insight_slugs=[...])` (a `Solution` record: `update_solution(add_insight_slugs=[...])`). `get_solution` returns `task_slugs`, so tasks linked to a solution are visible via MCP.
