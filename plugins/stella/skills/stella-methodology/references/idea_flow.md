# Idea flow: signal → idea → validation → tasks

How a new signal becomes validated work in Stella, for any project. This is the generic method. If your project has registered a playbook for it (for example a `signal-to-task` playbook served as `skill://stella/<project-key>/signal-to-task`), follow the playbook as well: it adds that project's roles, approval gates, templates and routines, and where the two differ, the project playbook wins. This reference doesn't repeat the playbook, and the playbook doesn't need to repeat it.

## Task or idea: the filing rule

Decide first what you are filing (ADR 0008): file a task (`create_task(coding=true)`) when you know what to change and why; file an idea (`create_opportunity` worded as a problem, or `create_solution` for a fix to a stated problem) when you would want to know first whether it is worth doing.

- **A task** is a known change with no open question, such as a friction a customer hit with a clear fix, a bug or a technical change. It has acceptance criteria, an estimate and a repository, and no measure-first block; its "why" stays on the task through the insight or feedback it links (`resolves_feedback_ids`).
- **An idea** carries an open question: is the problem real, is this the right fix, will customers care? An opportunity states the problem; a solution proposes a fix to a problem that is already stated. Each gets a validate task (below).
- The size does not decide it: a two-line copy change can rest on an untested claim, a large upgrade on none.

## The mapping

| Step | Stella record | Tool calls (see the `stella-mcp` skill) |
|---|---|---|
| **Signal**: feedback, a source, a measurement, a customer remark | **Insight** (`pain`, `gain`, `question`, `idea` or `theory`), with evidence | `get_feedbacks`, `get_sources`; `create_insight`; `create_evidence` |
| **Idea**: a problem worth solving | **Opportunity** linked to its insights ("How might we …?") | `search_entities` / `get_opportunities` first; `create_opportunity(insight_slugs=[...])` |
| **Proposal**: the change that should move the outcome | **Solution** linked to the opportunity: an existing one if it fits, otherwise a new draft | `get_solutions`; `update_solution(add_opportunity_slugs=...)` or `create_solution(opportunity_slugs=[...])` |
| **Validation** | a **validate task** per new opportunity and solution, filed by Stella | `validation_record_triage`, `validation_link_evidence`, `validation_recommend`; a person: `validation_decide` |
| **Work** | **implement task(s)** for the change, filed by the validate task on `go` or the fast lane; an **experiment task** when a claim needs testing first | filed for you, or `create_task(task_activity_name="implement_solution", content_type="solution", ...)` / `create_task(task_activity_name="experiment", ...)` by hand |

Rules of the mapping:
- Search before creating: a duplicate signal adds evidence to the existing insight, opportunity or task, and creates nothing new.
- Keep the problem (insight, opportunity) separate from the proposal (solution). Use "5 Whys" to get from a requested feature to the need behind it.
- An opportunity that names a change rather than a problem ("Edge-cache static assets", "Intent field on every call") is a solution. Turn it into one with `reframe_opportunity_as_solution(slug, problem_slug=... | problem_text=...)`: the solution takes the text, links and comments, the problem keeps the value scores, the original closes as reframed and its slug resolves to the solution. The validate task's triage does this itself when it finds a solution-shaped opportunity.
- A known change goes straight to a task by the filing rule above, such as a real blocker a customer hit (linked to the feedback with `resolves_feedback_ids`). Everything you would want to know first whether it is worth doing goes through an opportunity or a solution first.

## The validate task

Every new opportunity and solution gets a task "Validate: <title>" with the `validate` activity (ADR 0006), linked to the idea, owned by the idea's owner and assigned to the project's validation agent. A person may take it over. The work and its result are on the task (`results.validation`); the idea's status only follows. The task shows its step as its status:

| Step | What happens | Who | Tool |
|---|---|---|---|
| **Triage** | shape (problem or solution), size XS–L, customer and business value, effort, confidence (0–1), reason; the scores go to the idea | agent (or a person) | `validation_record_triage` |
| **Reframed** | a solution-shaped opportunity becomes a solution; the task follows the solution | automatic after triage | — |
| **Fast lane** | XS or S and confidence at the project's threshold (default 0.6): a coding task is filed, not dispatched, and validation ends | automatic after triage | — |
| **Evidence** | search insights, sources and metrics; link each one that bears on the idea with what it shows and the confidence it leaves | agent | `validation_link_evidence(kind=insight\|source\|metric, ...)` |
| **Recommendation** | `go`, `needs_experiment`, `park` or `kill`, with the reason and a summary of the evidence | agent | `validation_recommend` |
| **Needs decision** | the gate `validation_decision`: the task's owner or a project admin decides, for every size | person | `validation_decide`, or the task page |
| **Waiting for experiment** | after `needs_experiment`: a theory insight and an "Experiment:" task with the approved block; the verdict brings the task back to Needs decision | — | the experiment's own tools |
| **Proposing solutions** | after `go` on an opportunity: propose one or more solutions and link them to it; each gets its own validate task | agent | `create_solution(opportunity_slugs=[...])` |
| **Decided** | `go` (status of type approved; a solution's implement task is filed, not dispatched), `park` (blocked) or `kill` (declined), each with a Decision | — | — |

Rules:
- **The agent decides only the easy calls**: the triage, the fast lane, the reframe and its own confidence. Go, park, kill and running an experiment are a person's, and the tools refuse an agent at the gate.
- **A `needs_experiment` recommendation carries the complete block** as `experiment_draft` (check it with `check_experiment_block` first; an incomplete one is refused), so the person approves a block that can be filed as it is. A measurement that needs instrumentation first names it as `instrumentation` (`{title, description, size}`): a coding task the experiment waits for.
- **One open validate task per idea.** Do not file one by hand. Ideas filed before validate tasks were switched on get one only when a person picks them from a one-time backlog review: a list of the triaged backlog with a checkbox per idea, whose ticked rows a person files with `validation_file_backlog` (agents are refused).
- **Where validate tasks are off** (they are switched on per project), nothing is filed. Validate by hand in the same order: triage, evidence, then the decision-maker's call, recorded with `create_decision`. Write the proposed measurement into the idea's description as a "Proposed measurement" section and file any experiment on its own task.

## The measure-first block

No experiment starts without this block, and no build that is meant to test a claim starts before its experiment is registered:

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

1. **On the validate task, as a draft.** A `needs_experiment` recommendation carries it as `experiment_draft`; once a person approves, the validate task files the experiment with it. Without a validate task, write the proposed measurement into the idea's description, as a "Proposed measurement" section. Ideas carry no structured block (ADR 0006): `create_*` / `update_*` of opportunities, solutions and insights refuse `experiment`.
2. **On the experiment task, as the registration.** Filed by the validate task, or by hand: check the block with `check_experiment_block`, then file it with `create_task(task_activity_name="experiment", experiment={...}, content_type="solution", content_slug=...)`: it goes into the task's `results.experiment`, and Stella stamps `registered_at`. The block must be complete. The experiment task is titled "Experiment: <short hypothesis>", never takes a repository and never blocks anything.
3. **Not on the implement tasks.** "A task is not a hypothesis." An implement task links the solution and is **verified** against its acceptance criteria by its coding activity: tests and review before merge, the standard check after deploy (Online plus the post-deploy health snapshot), and a **custom check** (`results.verification`) only when a criterion can only be read in production, capped by the estimate (XS 1 h, S 24 h, M 72 h after Online; L is split first). Most implement tasks have no custom check, and that is not a gap. Anything that needs a week or more, or adoption, behaviour or KPI movement, belongs on the experiment task.

## Ordering the work

- When the experiment measures a change, the implement tasks are **predecessors** of the experiment task (`predecessor_slugs` on the experiment task). The experiment is never a predecessor of anything, because its successors would stay blocked for the whole window.
- The experiment stays Registered until its predecessors close, and then its window opens. A change without a repository (pricing, copy, a process) opens its window by hand with `experiment_start_window` once the change is live.
- Readings, the verdict and what happens on kill or a neutral result follow the `verified-improvement-loop` skill and `references/experiments.md`. A change counts as verified only when the target is reached **and** every guardrail holds.
- The verdict goes back to the insight as evidence (positive if supported, negative if refuted), and the validate task that filed the experiment returns to its decision with the verdict. A changed plan gets a Decision.

## Checklist: a proposal is ready when

- [ ] the signal is an insight with evidence, and the idea is an opportunity linked to it
- [ ] the solution is linked to the opportunity (an existing one if it fits), and the problem is an opportunity of its own, not a solution in disguise
- [ ] its validate task is decided: fast lane, or `go` from a person after the evidence, or an experiment whose verdict supports it (without validate tasks: the same steps by hand, with a Decision)
- [ ] a claim that still needs testing has a registered experiment (metric, baseline with date and source, target, kill, guardrails with tolerance), not a block on the idea
- [ ] acceptance criteria are written as input → expected result, and non-goals are named
- [ ] nothing is dispatched without the decision-maker's OK (`create_task(..., dispatch=false, request_dispatch_ok=true)`: the ask is recorded and queued for them, not only written in prose)
