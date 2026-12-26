---
name: stella-methodology
description: This skill should be used when applying Stella's customer-experience method - explaining its terminology (interactions vs touchpoints vs stages, insight vs opportunity vs solution, volume vs experience metrics), mapping a customer journey, turning a signal or idea into a validated proposal and tasks (signal -> insight -> opportunity -> solution, each idea validated on its validate task -> implement task, or an experiment first), scoring and prioritizing opportunities and solutions (value/effort, DVF), deciding or deferring, or handing a solution to implementation. For the tool calls, use the stella-mcp skill; for running an experiment step by step, use the verified-improvement-loop skill.
---

# Stella methodology: customer journeys to measured change

Stella turns customer signals into product decisions that can be traced and checked:

1. **Map** the journey: personas, stages, interactions, touchpoints, sentiment.
2. **Extract insights**: claims about the customer, backed by evidence.
3. **Abstract them into opportunities**: problems worth solving, scored by value and effort.
4. **Propose solutions**: changes evaluated with DVF (desirability, viability, feasibility).
5. **Validate, then build**: every new idea gets a validate task. An idea that turns out to be a known change is retyped into a coding task; the others get an evidence search scaled to their size and a person's decision, and a claim that needs testing gets an experiment with a pre-registered block (metric, baseline, target, kill, guardrails) before anything is built.
6. **Close the loop**: the verdict goes back to the insight as evidence, and new feedback starts the next round.

Every decision stays traceable: Solution → Opportunity → Insights → Interactions, Personas and Sources.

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
| **Opportunity** | business | Is this problem worth solving now? ("How might we …?") | `value_customer_score`, `value_business_score` (0..1), `effort` (1–5), insights |
| **Solution** | technical | Which change will move the outcome? | DVF scores (0..1), `complexity` (1–5), `validation`, `implementation`, acceptance criteria, opportunities |

- **Insight types carry the epistemic status.** Observations are `pain` and `gain`: they need verification, i.e. is it true? Hypotheses are `theory`, the default type: they need validation, i.e. does the evidence or an experiment support it? An `idea` is a proto-solution, so use 5 Whys to find the need behind it. A `question` is an open unknown. Never present a hypothesis as an observation. An **assumption** that a solution depends on is a `theory` insight linked to that solution; mark it `mandatory` when the solution must not be approved before the assumption is validated.
- **Opportunity value** = (customer + business) / 2. One opportunity groups many insights and can span journeys.
- **Solution rating** = (D + V + F) / 3. Strategic fit is decided on the opportunity, not in DVF (see Decisions below).

## The method in brief

Detail for every phase: `references/methodology_detail.md`. Worked examples: `references/example_workflows.md`.

1. **Discovery**: 3–7 personas, stages, interactions in the customer's own language, touchpoints, emotions and sentiment from evidence.
2. **Analysis**: extract specific insights linked to the interactions and personas where they occur. Use **5 Whys** to get past the surface request. Back each insight with evidence (`create_evidence`, `create_evidence_bulk`): each evidence item has a relevance from -10 (refutes) to +10 (supports) and references to exact quotes. An insight's `validation` is computed as `(avg(relevance) + 10) / 20`. `get_unreferenced_datapoints` finds feedback not used yet.
3. **Opportunities**: group insights into themes and reframe them as "How might we …?". Score customer and business value, estimate effort (1 = hours … 5 = quarters), and place each opportunity on an impact-versus-effort matrix (`references/prioritization_matrices.md`).
4. **Solutions**: generate several options per opportunity, rate DVF (`references/dvf_framework.md`), assess complexity, and link the solution to every opportunity it addresses. The decision is binary: approve or decline.
5. **Validate progressively**:
   - Level 1, evidence.
   - Level 2, DVF assessment.
   - Level 3, prototype and test.
   - Level 4, pilot or A/B test.
   - Level 5, post-launch measurement.

   Levels 1–2 need no build, while levels 3–5 are experiments. A solution's status transitions (`open → evaluating → approved → implementing → implemented`) are the phase gates. "Approved" is the human call that there is enough validation to build.
6. **Close the loop**: once the change is live, the original pain should fade in new feedback, and sentiment on the affected interactions should recover.

## Idea flow: signal → idea → validation → tasks

Full procedure and checklist: `references/idea_flow.md`.

- **The filing rule** (ADR 0008): file a task (`create_task(coding=true)`) when you know what to change and why; file an idea (`create_opportunity` worded as a problem, or `create_solution` for a fix to a stated problem) when you would want to know first whether it is worth doing. An open question, not the size, makes it an idea: a known change goes straight to a coding task, with its "why" in the insight or feedback it links, and needs no measure-first block.
- **Stella checks the shape when you file** (ADR 0008, where the project's flag `judge-idea-shape` is on). `create_task(coding=true)`, `create_opportunity` and `create_solution` have a small model read the filing first; a shape that does not fit the call (a known change filed as an idea, a fix worded as an opportunity, an untested claim filed as a coding task) is **refused once** with the shape it read, why, and the call that fits, and nothing is written. Make that call. Only when the filing is right as it is, repeat the call with `confirm_shape=true` and a one-line `shape_reason` (override); a coding task filed over a claim then gets a comment asking its owner whether it should be an idea. People in the create forms see the same judgement as a hint and are never refused. A model that does not answer never blocks: the item is filed as `unjudged`.
- **A signal is an Insight**, for example a piece of feedback, a source, a measurement or a customer remark. Search before creating: a duplicate adds evidence and creates nothing new.
- **An idea is an Opportunity** linked to its insights. An "opportunity" that names a change ("Edge-cache static assets") is a solution: turn it into one with `reframe_opportunity_as_solution`, which writes the problem behind it as its own opportunity.
- **The proposal is a Solution.** Link the opportunity to an existing solution where one fits; otherwise draft a new one.
- **Every new idea is validated on a task of its own** (ADR 0006). Creating an opportunity or solution files "Validate: <title>" with the `validate` activity, assigned to the project's validation agent; a person may take it over. Its steps:
  1. **Triage**: problem, solution or task, size (XS–XXL), value, effort, confidence (`validation_record_triage`). A solution-shaped opportunity is reframed. An idea that is a task (a concrete change, no open question) is **retyped**: a coding task is filed (not dispatched), the idea closes as "Retyped" (status type `filed_as_task`; `custom_fields.filed_as_task` names the task) and validation ends. Size never decides this; it only scales the evidence step.
  2. **Evidence**: search insights, sources and metrics, link what bears on the idea and log the confidence it leaves (`validation_link_evidence`).
  3. **Recommendation**: `go`, `needs_experiment`, `park` or `kill`, with the reason (`validation_recommend`). `needs_experiment` carries a complete measure-first block as its draft.
  4. **Decision**: always a person's, the task's owner or a project admin, at the gate `validation_decision` (`validation_decide` or the task page); agents are refused. The task then acts on it: `go` approves the idea and files the implement task (a solution) or waits for a proposed solution (an opportunity); `park` / `kill` set the idea's status and record a Decision; `needs_experiment` files a theory insight and an "Experiment:" task with the approved block, and the verdict brings the task back to the decision.
- **A session that explores an open question validates it while it works** (`references/idea_flow.md`, "Validating an idea in the session that explores it"): ask once, before the research, whether to validate it as an idea; on yes file, claim, brainstorm, record evidence, recommend, a person decides; on no, file nothing.
- **The work is implement task(s), plus an experiment task when a claim needs testing.** The implement tasks (`implement_solution`, linked to the solution) build the change. An experiment task tests a hypothesis; when it measures the change itself, the implement tasks are its predecessors, never its successors.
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
- **On the experiment task** as the registration, in `results.experiment`: filed by the validate task after a person approves `needs_experiment`, or by hand with `create_task(task_activity_name="experiment", experiment={...}, content_type="solution", content_slug=...)`, checked first with `check_experiment_block`.
- **Not on the idea.** Opportunities, solutions and insights carry no structured block (ADR 0006); the idea tools refuse `experiment`. A proposed measurement goes into the validate task's recommendation (`experiment_draft`) or, without a validate task, into a "Proposed measurement" section of the description.
- **Not on implement tasks.** "A task is not a hypothesis." An implement task is verified against its acceptance criteria by its coding activity, not tested as a claim. It carries a custom check after deploy (`results.verification`) only when one of its criteria can only be read in production, and that check is capped by its estimate: XS 1 h, S 24 h, M 72 h after Online. Stella clips a longer window to that cap unless `window.override_reason` says why. A task estimated L, XL or XXL is split first. Write such a criterion as a registered check, not as Metric/Kill prose in the task description; the task's plan names it in `production_criteria`.

**Source of truth.** This skill is Stella's generic method for every organization. A project can register its own playbook for the same flow; for example, project STE has the wiki playbook `signal-to-task`. A playbook adds that project's roles, approval gates, templates and routines, and where the two differ, the project playbook wins for that project. Neither copies the other: the playbook should point here for the method, and this skill points to the playbook for project practice. Before running the flow, check the project's playbooks in `skills/list`.

## Experiments in one paragraph

Claims live in the funnel (insights, opportunities, solutions). Tests live in experiments. Metric definitions live once, with goals, key results and Metrics. An experiment tests a claim on its **own task** (`results.experiment`, `kind: "product"`): it pre-registers a hypothesis, a primary metric, a baseline, a target, a kill threshold, at least one guardrail and a window (default 7 days). It ends in a verdict of `supported`, `refuted`, `inconclusive` or `guardrail_breach`, and the verdict is written back as evidence on the tested insight.

Not everything after a deploy is an experiment:
- **Verification** checks a coding task's acceptance criteria. Its coding activity declares it in three stages: before merge (tests, CI, review), the standard check after deploy (Online plus the post-deploy health snapshot, configured per project), and a **custom check after deploy** (`results.verification`) only when a criterion can only be read in production. It has no hypothesis, and most tasks have no custom check.
- **A follow-up task** (cleanup, a backfill, a smoke check) measures nothing against a threshold: a normal task whose predecessor is the change task.

Concepts, verification versus experiment, phases and the kill policy: `references/experiments.md`. The procedure: the `verified-improvement-loop` skill.

## Decisions, strategic fit and deferral

Full rationale: `references/decisions_and_deferral.md`.

- **There is no "defer" status.** "Is it worth doing?" (approve or decline) and "when?" (now or later) are separate axes.
- **"Not now"** means an `approved` solution not yet `implementing`, ranked by DVF and value. **"Not here"** means a `rejected` opportunity, which resurfaces when strategy changes.
- **Strategic fit is screened on the opportunity, never as a DVF axis.** A solution is dormant when all its opportunities are rejected, and it revives without a DVF re-score.
- **Record choices** with `create_decision`, for example a go/no-go linked to the opportunity and the chosen solution.
- **Strategy is the backdrop.** Strategy lives in the organization and project descriptions (`get_organization`, `get_project`): read them before any judgement call, and flag them when they are empty. Goals are the measurable targets.

## Implementation handoff

Detail and anti-patterns: `references/implementation_handoff.md`.

Hand off at the **abstract solution** level. People own the path from signal to solution direction; the implementing agent owns design, build and test. A solution is ready when it is `approved` and has a title, a summary, a direction, a scope (what is in and out), acceptance criteria written as input → expected result and DVF scores. Its validate task records how it was validated: the triage, the evidence and the person's decision, or the experiment's verdict. A reviewing agent posts a formal review with `agent_review_pr` (inline comments; `REQUEST_CHANGES` or `APPROVE`).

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
- **Prioritize**: Quick wins first, plan strategic bets, skip time sinks. RICE, MoSCoW and Kano are alternatives (`references/prioritization_matrices.md`).
- **Reuse catalogs**: organization-wide touchpoints and stages, personas per project, and opportunities across journeys. Build them incrementally and review them regularly.
- **One change per metric at a time**, so that the effect can be attributed.

## Working in Stella

Detail: `references/working_in_stella.md`.

- **The hierarchy**: Organization (tenant; the touchpoint catalog) → Workspace → Project (journeys, insights, opportunities, solutions, tasks, wiki).
- **Two views**: the journey board is a table of stages × rows (description, sentiment, personas, insights …) with PDF export. The whiteboard is a free canvas for drafts.
- **Journey variants** compare a `baseline` with a `proposed`, `experiment` or `legacy` journey step by step. Each mapped step gets a change kind and a disposition, and open differences become solutions or tasks.
- **Agents help but don't decide**: AI proposes insights, journeys, sentiment, scores and options, and a person reviews and decides. Coding-agent sessions synced by the `stella` CLI are a source of signals like any other.

## References

| File | Read when |
|---|---|
| `references/terminology.md` | you need the full definitions and examples |
| `references/stella_data_model.md` | you need field names, scales and relations |
| `references/methodology_detail.md` | you run a phase (discovery, analysis, opportunities, solutions, validation levels) |
| `references/idea_flow.md` | you turn a signal or idea into a proposal and tasks, or work on a validate task |
| `references/experiments.md` | you explain experiment kinds, phases, verdicts and the kill policy |
| `references/decisions_and_deferral.md` | you decide, defer or re-screen after a strategy change |
| `references/implementation_handoff.md` | you hand a solution to implementation |
| `references/dvf_framework.md` | you rate desirability, viability and feasibility |
| `references/prioritization_matrices.md` | you rank opportunities or solutions |
| `references/journey_stages_reference.md` | you choose or customize stages |
| `references/visualization_guide.md` | you pick a board, whiteboard or chart |
| `references/best_practices.md` | you check quality (5 Whys, evidence, sentiment, reuse) |
| `references/ambition_and_validation.md` | you raise ambition, challenge an estimate, run a test funnel or decide whether a build is meant to learn or to stay |
| `references/applications.md` | you use journeys to scope a prototype or MVP, or work on a mobile app |
| `references/example_workflows.md` | you want worked end-to-end examples |
| `references/working_in_stella.md` | you need the data hierarchy, views, variants or agent support |
