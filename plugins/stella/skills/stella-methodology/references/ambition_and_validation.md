# Ambition and validation: judgement tools for cheap building

When coding agents make building cheap, the work moves from building to **verifying, deciding and killing**. The tools below help a team ask for more, check what comes back and drop what does not work. They are paraphrased from Addy Osmani's essay "Your Ambition is your Agent's Bottleneck" (2026). The essay's tables are images, so the ladder and grids here are written from its prose.

Two estimates hold a team back: its own, and the model's, which repeats people's memories of how long work takes. Past them, the limit is what the team can check and decide. The aim is validated production, not just more production: real speed is what you would ship and stand behind this week.

## Ambition ladder: 2x, 5x, 10x, 100x

**Ask what you would do if the work were 2, 5, 10 or 100 times cheaper.** Each rung breaks at a different bottleneck. Find the rung you are really on (most teams are at 2x and believe they are at 10x) and build what the next rung needs.

| Rung | What changes | Bottleneck that appears | Signal to watch |
|---|---|---|---|
| 2x | Same plan, faster hands: the agent writes what a person would have written | Review: the queue of changes waiting for a person | Review wait time |
| 5x | Same plan, many tasks in parallel | Verification: without a spec for "good", the model guesses, and wrong output gets cheap too | Revert rate (watch it first) |
| 10x | The plan changes: scope, backlog order, what is worth a meeting | Deciding: finished work waits for a choice and becomes inventory | Time from evidence to decision |
| 100x | The product changes: what a new team would build today | Killing: every build that stays has to be maintained | Share of missed thresholds killed on time |

- **Start with the hardest version you can check.** Rungs can be skipped; checks cannot.
- **Earn each zero.** If the revert rate climbs, go back a rung and build the missing checks before asking for more.
- **Hand over the goal, not the steps.** Give the agent the bigger goal, the guardrails and a clear definition of done. An agent that only gets small tasks only looks good for small tasks.

## Estimate challenge: why not tomorrow?

**Divide the estimate by 30 and ask what would have to be true to hit that date.** Each answer is a blocker; sort it into one of three groups.

| Group | What it is | What to do |
|---|---|---|
| Real constraint | Something outside the build: a security review, a customer's IT team, a contract, a legal check | Start on it first; it sets the real date |
| Assumed constraint | Process left over from slow building: a handoff, a sign-off, a sprint boundary nobody needs now | Question it with its owner and drop it if nobody can name its purpose |
| Missing verification | You cannot tell whether the result is right: no test, no metric, no spec for "good" | Build the check before the feature |

Example: single sign-on scoped for a quarter. The coding is days; the security review and the customer's IT coordination are the real constraints, so they start on day one. Speed matters because evidence arrives sooner, not because the date looks good.

The same question works on a backlog: what would it take to ship the top fifty items this month? Sort the backlog by risk and by how it can be verified, not only by priority. Let automated checks carry the routine items and spend human judgement on the few that need it.

## Test funnel: build instead of arguing

**When building a variant takes less time than the meeting about it, build it.** Inside validation levels 3 (prototype and test) and 4 (pilot or A/B test), run a funnel where each rung is a cheaper test than the next and only the survivors move on:

| Rung | Test | Typical count | Validation level |
|---|---|---|---|
| 1 | Real, working prototypes of different directions | about ten | 3 |
| 2 | Dogfood: the team uses them for a day | the ones that hold up | 3 |
| 3 | Five-user tests | three to five | 3 |
| 4 | Fake door or a small cohort | two or three | 4 |
| 5 | A/B test | the last one | 4 |

- **The prototype is the spec.** What people do with it says more than a document about it.
- **Keep a learning log.** One line per rung on what was dropped and why; it becomes the requirements document.
- Each rung that measures against a threshold is an experiment and gets the measure-first block; rungs that only sort options do not.

## Build to learn vs build to maintain

Cheap to build means cheap to find out, not cheap to keep. Say which one a build is **before** it starts.

- **Build to maintain**: the change is meant to stay. It is handed off and verified as usual.
- **Build to learn**: the change exists to answer a question. It needs:
  - **the measure-first block before launch**, with the metric and kill threshold set up front (see the idea flow in SKILL.md; do not repeat it here);
  - **a decide-by date** (the end of the experiment window), by which the kill decision must be made, not just considered;
  - **a limited blast radius**: behind a flag, for a small cohort, or labelled experimental.

A missed kill threshold asks the decider, who reverts the change or decides otherwise. Reverting automatically is an explicit opt-in that a person sets on the block, never the default; the decision and revert rules are in `references/experiments.md`. Reward killing: a learning build that is removed on time and leaves its learning as evidence is a success.

## Failed-attempts list

**Keep a list of what the agent failed at.** Many "impossible" tasks were only underspecified. For each attempt, record:

| Field | What to write |
|---|---|
| Task | What was asked, in one line |
| Prompt | The exact prompt or a link to it |
| Context | What the agent had: files, data, tools, model |
| Failed check | Which check failed, and how |

Re-run each entry with better input, better checks and each newer model. Remove an entry once it passes, and note what made the difference.

## Closing exercise

Pick a postponed project. Divide its estimate by 30, list what stands in the way, start on the real constraints and build the missing checks first. Then hand the agent the goal, the guardrails and a definition of done. Token budgets are real: start with one ambitious task.
