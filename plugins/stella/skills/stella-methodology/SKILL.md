---
name: stella-methodology
description: This skill should be used when applying Stella's customer-experience method - explaining its terminology (interactions vs touchpoints vs stages, insight vs opportunity vs solution, volume vs experience metrics), mapping a customer journey, turning a signal or idea into a validated proposal and tasks (signal -> insight -> opportunity, validated on its validate task -> solutions proposed as draft tasks -> one decision -> build, or an experiment first), scoring and prioritizing opportunities (value/effort), estimating what a problem is worth and what a solution pays back (value drivers, ROI, realized value), checking solutions (four questions, one advice), deciding or deferring, or handing a solution to implementation. For the tool calls, use the stella-mcp skill; for running an experiment step by step, use the verified-improvement-loop skill.
---

# Stella methodology: customer journeys to measured change

Stella turns customer signals into product decisions that can be traced and checked:

1. **Map** the journey: personas, stages, interactions, touchpoints, sentiment.
2. **Extract insights**: claims about the customer, backed by evidence.
3. **Abstract them into opportunities**: problems worth solving, scored by value and effort, and from size M on with what solving them is worth per year.
4. **Validate the problem**: every new opportunity gets a validate task. One that turns out to be a known change is retyped into a coding task; the others get an evidence search scaled to their size and a person's decision, and a claim that needs testing gets an experiment with a pre-registered block (metric, baseline, target, kill, guardrails) before anything is built.
5. **Propose solutions, decide once, build**: each solution is a draft task or epic on the opportunity with its own check (does it hold up, how big is it, which share of the value does it capture). One decision per opportunity chooses among them.
6. **Close the loop**: does what we built work, is the problem solved, and what was it worth? Verdicts go back to the insight as evidence, and new feedback starts the next round.

Every decision stays traceable: Solution (a task or epic) → Opportunity → Insights → Interactions, Personas and Sources.

**Which skill for what:** this skill is the method (concepts, judgement, order of work). The `stella-mcp` skill is the tool reference (exact calls and fields). The `verified-improvement-loop` skill is the step-by-step experiment procedure. A project may also have its own playbooks (served as `skill://stella/<project-key>/<name>`); see "Source of truth" below.

## Terminology

Full reference: `references/terminology.md`. Field-level detail: `references/stella_data_model.md`.

**Interactions, not "steps".** An interaction is a moment or activity the customer performs, with a title, description, emotions and a sentiment score from -2.0 to +2.0. There are three types:
- **STEP**: one moment.
- **PATH**: an ordered journey of child interactions.
- **MESH**: a map of several journeys with branches.

Interactions have parents and children, predecessors (flow), a stage, personas and touchpoints.

**Touchpoints: how, not what.** A touchpoint is the channel or place where an interaction happens: app, email, phone, store. Interaction = what the customer does ("Requests assistance"). Touchpoint = where or how they do it (email, chat, phone). The relation is many-to-many. Touchpoints are organization-scoped and reusable across projects, can be nested, and have a lifecycle (planned, active, retired).

**Metrics: volume vs experience.** Ask: "Does this metric need journey context to be meaningful?"
- **No → touchpoint metric** (volume or reach): impressions or views, visitors, engagement or clicks. These are comparable across any channel.
- **Yes → interaction metric** (experience or quality): NPS, CSAT, CES, sentiment, tied to a journey moment.
- **Goal and experiment metrics** are a third kind: recorded `custom` metrics with a unit and dated readings, assigned to the goal or key result they measure (`create_metric`, `record_metric_value`).

**Journey stages** group interactions by phase. The defaults are Awareness, Consideration, Purchase or Acquisition, Usage or Onboarding, Retention or Engagement, and Advocacy, and they can be customized per project (`references/journey_stages_reference.md`).

**Sentiment**: -2.0 (anger, blocker) through 0 (neutral) to +2.0 (delight). Base scores on evidence, such as star ratings, NPS bands or the tone of feedback, and update them as data changes. Dips mark the moments to fix.

### Insight → Opportunity → Solution

| Layer | Perspective | Question | Key fields |
|---|---|---|---|
| **Insight** | customer | What is true or believed about the customer? | type, `experience_impact` (-2..+2), `validation` (from evidence), personas, interactions, sources |
| **Opportunity** | business | Is this problem worth solving now? ("How might we …?") | `value_customer_score`, `value_business_score` (0..1), `size_guess` (XS–XXL), insights |
| **Solution** | technical | Which change will move the outcome? | a **draft task or epic** on the opportunity: size (XS–XXL), its check (verdict, four answers, advice, open questions, captured share), rivals, acceptance criteria |

- **Insight types carry the epistemic status.** Observations are `pain` and `gain`: they need verification, i.e. is it true? Hypotheses are `theory`, the default type: they need validation, i.e. does the evidence or an experiment support it? An `idea` is a proto-solution, so use 5 Whys to find the need behind it. A `question` is an open unknown. Never present a hypothesis as an observation. An **assumption** that a solution depends on is a `theory` insight linked to the opportunity and named in the solution's check. `mandatory` on it stops people from setting the opportunity to approved by hand; the decisions themselves do not check it, so say that it is open.
- **Opportunity value score** = (customer + business) / 2. One opportunity groups many insights and can span journeys. From size M on it also has a potential in money per year (see "Value and return").
- **Four questions judge a proposed solution**, compared with the other solutions and with doing nothing: what gets better and what stays unsolved; what it costs to build and run; what is most likely to make it fail and the cheapest way to find out; whether it can be taken back. "We don't know" is a valid answer. The check ends with one advice: build it, try it small first, or not now. They replace the desirability, viability and feasibility (DVF) scores, which only older records carry. Strategic fit is decided on the opportunity (see Decisions below).
- **Older `Solution` records.** Solutions filed before draft tasks existed are records of their own type, with stored DVF scores, `complexity`, `validation` and `implementation`. Read one as a proposed solution of its opportunity: it stands next to the drafts in the same decision. Propose new solutions as draft tasks.

## The method in brief

Detail for every phase: `references/methodology_detail.md`. Worked examples: `references/example_workflows.md`.

1. **Discovery**: 3–7 personas, stages, interactions in the customer's own language, touchpoints, emotions and sentiment from evidence.
2. **Analysis**: extract specific insights linked to the interactions and personas where they occur. Use **5 Whys** to get past the surface request. Back each insight with evidence (`create_evidence`, `create_evidence_bulk`): each evidence item has a relevance from -10 (refutes) to +10 (supports) and references to exact quotes. An insight's `validation` is computed as `(avg(relevance) + 10) / 20`. `get_unreferenced_datapoints` finds feedback not used yet.
3. **Opportunities**: group insights into themes and reframe them as "How might we …?". Score customer and business value, guess the size (XS–XXL; an estimated solution replaces the guess), and place each opportunity on an impact-versus-effort matrix (`references/prioritization_matrices.md`). From size M on, record what solving it is worth (`references/value_and_roi.md`).
4. **Solutions**: propose several options per opportunity as draft tasks, mark which are "either this or that", and check each: verdict, four answers, advice, open questions, size, captured share. One decision on the opportunity then chooses.
5. **Validate progressively**:
   - Level 1, evidence.
   - Level 2, the check of each proposed solution (four answers, advice, size, share of the value).
   - Level 3, prototype and test.
   - Level 4, pilot or A/B test.
   - Level 5, post-launch measurement.

   Levels 1–2 need no build, while levels 3–5 are experiments. The phase gates are two calls of a person: the decision on the problem (is it worth solving?) and the decision on its solutions (which one do we build?).
6. **Close the loop**: once the change is live, the original pain should fade in new feedback, and sentiment on the affected interactions should recover. A person answers "Is the problem solved?" on the opportunity.

## Value and return

Full method: `references/value_and_roi.md`. It is the only ROI method in Stella (ADR 0007).

- **Scores or a range?** The 0–1 scores are enough for an opportunity of size XS or S, or while there is no data. From size M on, value drivers and the ROI range apply; without a driver that has a figure, Stella refuses to recommend `go` or `needs_experiment`.
- **Potential, on the opportunity.** The sum of its value drivers per year, as low, mid and high. Types: `retention`, `expansion`, `pipeline` (basis: customer accounts and deals), `conversion`, `cost_to_serve`, `custom` (basis: a metric, else assumed with a reason) and `recurring_cost` (a negative one).
- **Capture, cost and ROI, per proposed solution.** Its share of the potential, its one-time cost from the task's size, its running cost, and from these the value per year, the payback and the first-year ROI. The estimate is kept with the decision.
- **Unknown is not zero**, an assumption is named as one, and an agent never makes up a figure.
- **Two checks after building.** "Does what we built work?" is answered on the task or epic, "Is the problem solved?" on the opportunity.
- **Realized value.** A person records what a decision was really worth, next to the estimate. Below the low estimate (where a metric allows a ratio) is a miss: they write why, and Stella keeps that as an insight about the estimate, not about the problem.
- **Track record.** From five delivered decisions on, Stella shows how earlier estimates turned out. It corrects nothing by itself.

## Idea flow: signal → idea → validation → tasks

Full procedure and checklist: `references/idea_flow.md`.

- **The filing rule** (ADR 0008): file a task (`create_task(coding=true)`) when you know what to change and why; file an idea (`create_opportunity` worded as a problem, or `add_solution` for a fix to a stated problem) when you would want to know first whether it is worth doing. An open question, not the size, makes it an idea: a known change goes straight to a coding task, with its "why" in the insight or feedback it links, and needs no measure-first block.
- **Stella checks the shape when you file** (ADR 0008, where the project's flag `judge-idea-shape` is on). `create_task(coding=true)` and `create_opportunity` have a small model read the filing first (a solution proposed with `add_solution` is not judged); a shape that does not fit the call (a known change filed as an idea, a fix worded as an opportunity, an untested claim filed as a coding task) is **refused once** with the shape it read, why, and the call that fits, and nothing is written. Make that call. Only when the filing is right as it is, repeat the call with `confirm_shape=true` and a one-line `shape_reason` (override); a coding task filed over a claim then gets a comment asking its owner whether it should be an idea. People in the create forms see the same judgement as a hint and are never refused. A model that does not answer never blocks: the item is filed as `unjudged`.
- **A signal is an Insight**, for example a piece of feedback, a source, a measurement or a customer remark. Search before creating: a duplicate adds evidence and creates nothing new.
- **An idea is an Opportunity** linked to its insights. An "opportunity" that names a change ("Edge-cache static assets") is a solution: `reframe_opportunity_as_solution` makes it a draft on the problem behind it, which becomes its own opportunity and is checked.
- **A solution is proposed as a draft task or epic on its opportunity**: `add_solution`, or `create_task(is_draft=true, content_type="opportunity", ...)` to give it a description or rivals at once. Nobody can start, claim or dispatch a draft. It is checked where it stands, on the draft itself (`update_task(decision_check={...})`): verdict, the four answers, one advice, open questions, what speaks for and against, size, and the share of the value it captures.
- **One decision per opportunity** chooses among its solutions (`decide_opportunity`): build one or several, not now, or close. What is chosen goes on as a normal task. Its rivals close; every other one stays a draft for "Later" unless the person says no to it. Two rivals can both be built when a test decides between them. "Is the problem solved?" is answered on the opportunity once everything chosen is live.
- **Every new problem is validated on a task of its own** (ADR 0006). Creating an opportunity files "Validate: <title>" with the `validate` activity, assigned to the project's validation agent; a person may take it over. Its steps:
  1. **Triage**: problem, solution or task, size (XS–XXL), value, confidence (`validation_record_triage`). A solution-shaped opportunity becomes a draft on its problem, and the check goes on with the problem. An idea that is a task (a concrete change, no open question) is **retyped**: a coding task is filed (not dispatched), the idea closes as "Retyped" (status type `filed_as_task`; `custom_fields.filed_as_task` names the task) and validation ends. Size never decides this; it only scales the evidence step.
  2. **Evidence**: search insights, sources and metrics, link what bears on the idea and log the confidence it leaves (`validation_link_evidence`).
  3. **Recommendation**: `go`, `needs_experiment`, `park` or `kill`, with the reason (`validation_recommend`). `needs_experiment` carries a complete measure-first block as its draft.
  4. **Decision**: always a person's, the task's owner or a project admin, at the gate `validation_decision` (`validation_decide` or the task page); agents are refused. The task then acts on it: `go` approves the problem, and the task moves on to proposing and checking solutions; `park` / `kill` set the idea's status and record a Decision; `needs_experiment` files a theory insight and an "Experiment:" task with the approved block, and the verdict brings the task back to the decision.
- **A session that explores an open question validates it while it works** (`references/idea_flow.md`, "Validating an idea in the session that explores it"): ask once, before the research, whether to validate it as an idea; on yes file, claim, brainstorm, record evidence, recommend, a person decides; on no, file nothing.
- **The work is the chosen task or epic, plus an experiment task when a claim needs testing.** The chosen task builds the change, so no second implement task is filed for it (only an older `Solution` record gets one). An experiment task tests a hypothesis; when it measures the change itself, the tasks that build it are its predecessors, never its successors.
- **Where validate tasks are not on yet** (a project flag), nothing is filed: validate the idea by hand in the same order, write a proposed measurement into its description and file any experiment on its own task.

**Measure-first block.** No experiment starts without:
- a **metric**: exact definition and direction, referencing a key result or Metric;
- a **baseline**: value, date and source;
- a **success / target** value;
- a **kill** threshold, set before work starts;
- **guardrails**: each with a baseline and a tolerance; one nobody measures yet stays in the block, marked `awaiting_source` with the reason, never parked in `notes`;
- an owner, a due date and a window.

If a field is unknown, the first task is to measure it.

**Where the block lives:**
- **On the experiment task** as the registration, in `results.experiment`: filed by the validate task after a person approves `needs_experiment`, or by hand with `create_task(task_activity_name="experiment", experiment={...}, content_type="insight", content_slug=...)`, linked to the `theory` insight it tests and checked first with `check_experiment_block`.
- **Not on the idea.** Opportunities, solutions and insights carry no structured block (ADR 0006); the idea tools refuse `experiment`. A proposed measurement goes into the validate task's recommendation (`experiment_draft`) or, without a validate task, into a "Proposed measurement" section of the description.
- **Not on implement tasks.** "A task is not a hypothesis." An implement task is verified against its acceptance criteria by its coding activity, not tested as a claim. It carries a custom check after deploy (`results.verification`) only when one of its criteria can only be read in production, and that check is capped by its estimate: XS 1 h, S 24 h, M 72 h after Online. Stella clips a longer window to that cap unless `window.override_reason` says why. A task estimated L, XL or XXL is split first. Write such a criterion as a registered check, not as Metric/Kill prose in the task description; the task's plan names it in `production_criteria`.

**Source of truth.** This skill is Stella's generic method for every organization. A project can register its own playbook for the same flow; for example, project STE has the wiki playbook `signal-to-task`. A playbook adds that project's roles, approval gates, templates and routines, and where the two differ, the project playbook wins for that project. Neither copies the other: the playbook should point here for the method, and this skill points to the playbook for project practice. Before running the flow, check the project's playbooks in `skills/list`.

## Experiments in one paragraph

Claims live in the funnel (insights, opportunities, proposed solutions). Tests live in experiments. Metric definitions live once, with goals, key results and Metrics. An experiment tests a claim on its **own task** (`results.experiment`, `kind: "product"`): it pre-registers a hypothesis, a primary metric, a baseline, a target, a kill threshold, at least one guardrail and a window (default 7 days). It ends in a verdict of `supported`, `refuted`, `inconclusive` or `guardrail_breach`, and the verdict is written back as evidence on the tested insight.

Not everything after a deploy is an experiment:
- **Verification** checks a coding task's acceptance criteria. Its coding activity declares it in three stages: before merge (tests, CI, review), the standard check after deploy (Online plus the post-deploy health snapshot, configured per project), and a **custom check after deploy** (`results.verification`) only when a criterion can only be read in production. It has no hypothesis, and most tasks have no custom check.
- **A follow-up task** (cleanup, a backfill, a smoke check) measures nothing against a threshold: a normal task whose predecessor is the change task.

Concepts, verification versus experiment, phases and the kill policy: `references/experiments.md`. The procedure: the `verified-improvement-loop` skill.

## Decisions, strategic fit and deferral

Full rationale: `references/decisions_and_deferral.md`.

- **There is no "defer" status.** "Is it worth doing?" (approve or decline) and "when?" (now or later) are separate axes.
- **"Not now"** is an answer of the decision on the opportunity: it is parked and its proposed solutions stay open. A chosen task that nobody has started yet is simply queued, ranked by value and effort. **"Not here"** means a declined opportunity, which resurfaces when strategy changes.
- **Strategic fit is screened on the opportunity, never in the check of a solution.**
- **Record choices.** The decision over an opportunity's solutions is recorded with `decide_opportunity`, any other choice with `create_decision`.
- **Strategy is the backdrop.** Strategy lives in the organization and project descriptions (`get_organization`, `get_project`): read them before any judgement call, and flag them when they are empty. Goals are the measurable targets.

## Implementation handoff

Detail and anti-patterns: `references/implementation_handoff.md`.

Hand off at the **abstract solution** level. People own the path from signal to solution direction; the implementing agent owns design, build and test. A solution is ready when it was **chosen** (the draft became a task or epic) and has a title, a summary, a direction, a scope (what is in and out), a size and acceptance criteria written as input → expected result. The opportunity records why: the validated problem, the check of each solution and the decision. A reviewing agent posts a formal review with `agent_review_pr` (inline comments; `REQUEST_CHANGES` or `APPROVE`).

## Ambition and validation

Full tools: `references/ambition_and_validation.md`. When agents make building cheap, the bottleneck moves to verifying, deciding and killing.

- **Ambition ladder** (2x / 5x / 10x / 100x): name the rung you are on and the bottleneck of the next one; rungs can be skipped, checks cannot.
- **Estimate challenge**: divide the estimate by 30, ask what would have to be true, and sort the blockers into real constraints, assumed constraints and missing verification.
- **Test funnel** inside validation levels 3–4: many real prototypes → dogfood → five-user tests → fake door or small cohort → A/B.
- **Build to learn vs build to maintain**: a learning build gets its measure-first block before launch, a kill decision due by the decide-by date and a limited blast radius.
- **Failed-attempts list**: record task, prompt, context and failed check, and re-run with better input and newer models.

## Best practices

More: `references/best_practices.md`.

- **5 Whys before any solution.** "We need dark mode" is a solution. "Users get eye strain using the app at night" is the insight.
- **Evidence over assertion**: several independent sources beat one loud one. Low validation means more research, not a build.
- **Consistent sentiment**: use the same scale everywhere and update it with real data after tests and after launch.
- **Prioritize**: Quick wins first, plan strategic bets, skip time sinks. From size M on, compare by value per year and payback, not by scores. RICE, MoSCoW and Kano are alternatives (`references/prioritization_matrices.md`).
- **Reuse catalogs**: organization-wide touchpoints and stages, personas per project, and opportunities across journeys. Build them incrementally and review them regularly.
- **One change per metric at a time**, so that the effect can be attributed.

## Working in Stella

Detail: `references/working_in_stella.md`.

- **The hierarchy**: Organization (tenant; the touchpoint catalog) → Workspace → Project (journeys, insights, opportunities, solutions, tasks, wiki).
- **Two views**: the journey board is a table of stages × rows (description, sentiment, personas, insights …) with PDF export. The whiteboard is a free canvas for drafts.
- **Journey variants** compare a `baseline` with a `proposed`, `experiment` or `legacy` journey step by step. Each mapped step gets a change kind and a disposition, and open differences become proposed solutions or tasks.
- **Agents help but don't decide**: AI proposes insights, journeys, sentiment, scores and options, and a person reviews and decides. Coding-agent sessions synced by the `stella` CLI are a source of signals like any other.

## References

| File | Read when |
|---|---|
| `references/terminology.md` | you need the full definitions and examples |
| `references/stella_data_model.md` | you need field names, scales and relations |
| `references/methodology_detail.md` | you run a phase (discovery, analysis, opportunities, solutions, validation levels) |
| `references/idea_flow.md` | you turn a signal or idea into a proposal and tasks, or work on a validate task |
| `references/value_and_roi.md` | you estimate what a problem is worth, what a solution captures, costs and pays back, or record and read a realized value |
| `references/experiments.md` | you explain experiment kinds, phases, verdicts and the kill policy |
| `references/decisions_and_deferral.md` | you decide, defer or re-screen after a strategy change |
| `references/implementation_handoff.md` | you hand a solution to implementation |
| `references/dvf_framework.md` | you rate desirability, viability and feasibility |
| `references/prioritization_matrices.md` | you rank opportunities by value and effort scores |
| `references/journey_stages_reference.md` | you choose or customize stages |
| `references/visualization_guide.md` | you pick a board, whiteboard or chart |
| `references/best_practices.md` | you check quality (5 Whys, evidence, sentiment, reuse) |
| `references/ambition_and_validation.md` | you raise ambition, challenge an estimate, run a test funnel or decide whether a build is meant to learn or to stay |
| `references/applications.md` | you use journeys to scope a prototype or MVP, or work on a mobile app |
| `references/example_workflows.md` | you want worked end-to-end examples |
| `references/working_in_stella.md` | you need the data hierarchy, views, variants or agent support |
