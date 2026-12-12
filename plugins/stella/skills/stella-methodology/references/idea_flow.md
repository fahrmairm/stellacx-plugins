# Idea flow: signal → idea → proposal → tasks

How a new signal becomes measured work in Stella, for any project. This is the generic method. If your project has registered a playbook for it (for example a `signal-to-task` playbook served as `skill://stella/<project-key>/signal-to-task`), follow the playbook as well: it adds that project's roles, approval gates, templates and routines, and where the two differ, the project playbook wins. This reference doesn't repeat the playbook, and the playbook doesn't need to repeat it.

## The mapping

| Step | Stella record | Tool calls (see the `stella-mcp` skill) |
|---|---|---|
| **Signal**: feedback, a source, a measurement, a customer remark | **Insight** (`pain`, `gain`, `question`, `idea` or `theory`), with evidence | `get_feedbacks`, `get_sources`; `create_insight`; `create_evidence` |
| **Idea**: a problem worth solving | **Opportunity** linked to its insights ("How might we …?") | `search_entities` / `get_opportunities` first; `create_opportunity(insight_slugs=[...])` |
| **Proposal**: the change that should move the outcome | **Solution** linked to the opportunity: an existing one if it fits, otherwise a new draft | `get_solutions`; `update_solution(add_opportunity_slugs=...)` or `create_solution(opportunity_slugs=[...])` |
| **Work** | an **experiment task** for the hypothesis, plus **implement task(s)** for the change | `create_task(task_activity_name="experiment", ...)`; `create_task(task_activity_name="implement_solution", content_type="solution", ...)` |

Rules of the mapping:
- Search before creating: a duplicate signal adds evidence to the existing insight, opportunity or task, and creates nothing new.
- Keep the problem (insight, opportunity) separate from the proposal (solution). Use "5 Whys" to get from a requested feature to the need behind it.
- A real blocker a customer hit can go straight to a task (linked to the feedback with `resolves_feedback_ids`). Everything else goes through an opportunity first.

## The measure-first block

No idea becomes a proposal, and no work starts, without this block:

| Field | What it holds |
|---|---|
| **Metric** | one primary metric with a direction and an exact definition (numerator / denominator, window, data source); reference a goal key result or a Metric, don't redefine it |
| **Baseline** | measured, never guessed: value, **date** and **source** |
| **Success / target** | the value that counts as success by the due date |
| **Kill** | the value that counts as failure, fixed before the work starts |
| **Guardrails** | at least one metric that must not get worse, each with a baseline and a tolerance |
| Owner, due date, window | who measures and decides; when the verdict is due (`window.length_days`) |

If a field is unknown, the first task is to measure it, not to build.

## Where the block lives

1. **On the idea or proposal, as a draft.** Write it on the opportunity or solution: `create_opportunity(experiment=...)`, `create_solution(experiment=...)` or `update_*(experiment=...)`. It is stored in `custom_fields.experiment`, an incomplete block stays a draft, and `experiment_registration.missing` lists what it still lacks.
2. **On the experiment task, as the registration.** `create_task(task_activity_name="experiment", content_type="solution", content_slug=...)` without an `experiment` argument copies the draft unchanged into the task's `results.experiment`, and Stella stamps `registered_at`. The block must be complete by then. The experiment task is titled "Experiment: <short hypothesis>", never takes a repository and never blocks anything.
3. **Not on the implement tasks.** "A task is not a hypothesis." An implement task links the solution and is **verified** against its acceptance criteria by its coding activity: tests and review before merge, the standard check after deploy (Online plus the post-deploy health snapshot), and a **custom check** (`results.verification`) only when a criterion can only be read in production, capped by the estimate (XS 1 h, S 24 h, M 72 h after Online; L is split first). Most implement tasks have no custom check, and that is not a gap. Anything that needs a week or more, or adoption, behaviour or KPI movement, belongs on the experiment task.

## Ordering the work

- The implement tasks are **predecessors** of the experiment task (`predecessor_slugs` on the experiment task). The experiment is never a predecessor of anything, because its successors would stay blocked for the whole window.
- The experiment stays Registered until its predecessors close, and then its window opens. A change without a repository (pricing, copy, a process) opens its window by hand with `experiment_start_window` once the change is live.
- Readings, the verdict and what happens on kill or a neutral result follow the `verified-improvement-loop` skill and `references/experiments.md`. A change counts as verified only when the target is reached **and** every guardrail holds.
- The verdict goes back to the insight as evidence (positive if supported, negative if refuted). A changed plan gets a Decision.

## Checklist: a proposal is ready when

- [ ] the signal is an insight with evidence, and the idea is an opportunity linked to it
- [ ] the solution is linked to the opportunity (an existing one if it fits)
- [ ] the solution or opportunity carries a complete measure-first block (metric, baseline with date and source, target, kill, guardrails with tolerance)
- [ ] acceptance criteria are written as input → expected result, and non-goals are named
- [ ] nothing is dispatched without the decision-maker's OK (`create_task(..., dispatch=false, request_dispatch_ok=true)`: the ask is recorded and queued for them, not only written in prose)
