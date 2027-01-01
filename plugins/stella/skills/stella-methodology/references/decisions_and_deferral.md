# Decisions, strategic fit and deferral

### Decisions, Strategic Fit, and Deferral

**How it works today.** The rationale below was written when every solution was a `Solution` record with its own approval. Its conclusions still hold; three things are now done in one place, on the opportunity:

- **One decision per opportunity** chooses among its proposed solutions, which are draft tasks or epics: `build`, `not_now` or `close` (`idea_flow.md`, "Proposing, checking and choosing solutions"). "Not now" parks the opportunity and leaves the solutions open. Parking and closing need a reason (`note`).
- **A solution waits with its opportunity.** A draft cannot be started, so nothing separate has to mark it as blocked. One that is not picked when others are chosen is "Later": this is read from the opportunity's decision and is no status of the solution. It closes as "Won't do" only when a person says no to it.
- **The order of what waits** follows value and effort, from size M on the value per year and the payback (`value_and_roi.md`), and people can rank the roadmap by hand.

Where the text says "approved solution", read "chosen task" for new solutions; for older `Solution` records it applies as written.

**Design rationale (decided 2026-06-13).** A recurring question: solutions can only be approved or declined — how do we "defer" one we don't want to reject but also don't want to build right now? The conclusion: **do not add a "defer" status.** A defer bucket conflates two independent axes and rots into a graveyard of undecided items. Resolve it by separating the axes instead. This section records that conclusion so the discussion does not need to be repeated.

**The two axes.** Every parked item answers two different questions, and a single status field must not carry both:
- **Decision axis** — *is this worth doing?* (approve / decline) — evidence- and strategy-driven.
- **Scheduling axis** — *when do we do it?* (now / later) — capacity-driven.

"Defer" feels like a third decision, but it is really a scheduling answer wearing decision clothing. Keep the decision binary; express timing separately and as a *derived* property (see below).

**Two genuinely different reasons to "do it later" — keep them apart:**

| | "Not now" (capacity-bound) | "Not here" (premise-bound) |
|---|---|---|
| What's uncertain | timing / capacity | the strategic premise |
| Meaning | validated, worth doing, no slack yet | good idea, doesn't fit *current* strategy |
| Where it lives | an `approved` solution not yet `implementing` | a `rejected` **opportunity** |
| Resurfaces when | capacity frees (pull the next item) | strategy / goal changes |
| Wrong move | declining it | ranking it in the backlog / declining the solution |

A flat "later" bucket that mixes these loses signal: "not now" is a stable, rankable backlog item, while "not here" has *no stable rank* because its position is purely a function of the current strategy.

> **DVF below** means the scores of older `Solution` records. A solution proposed today is checked with four questions and an advice instead; what this section says about strategic fit holds for that check too.

**Strategic fit is an opportunity-level gate, not a solution-level (DVF) concern.** This is the key structural decision and it matches stage-gate / portfolio literature: strategic fit is an early **screening** criterion applied at the **opportunity** layer (which already has its own `evaluating → approved → rejected` decision). DVF is downstream *solution-stage* evaluation of execution merit. Consequences:
- **DVF stays goal-stable.** Desirability = customer merit; Feasibility = buildability; Viability = the *approach's* economics / business-model fit. None of the three encodes "is this problem strategically important right now" — that is the opportunity's job. A goal change therefore never forces a DVF re-score.
- **No 4th DVF axis.** We considered promoting strategic fit to a fourth axis ("Alignment", DVFA) and rejected it: it would duplicate the strategic signal the opportunity already carries (**double encoding**) and bend an established framework. Strategy is encoded *before* DVF, in the opportunity.
- **Decline becomes a transparent diagnosis** instead of a black box: low **D** = customers don't want it; low **F** = we can't build it; low **V** = the economics / approach don't work; **opportunity rejected** = "good idea, wrong time" (premise-bound). The same signal drives re-surfacing.

**Blocking: solutions inherit strategic fit from their opportunities (derived, not stored).** A solution is *blocked / dormant* when it has **no strategically-live opportunity backing it** — i.e. **all** of its linked opportunities are `rejected`. This is an **OR over opportunities**, because one solution can address several; a cross-cutting solution survives a strategy shift that kills only one of its opportunities, and revives automatically when a killed opportunity flips back — **with DVF never recomputed.** "Blocked" is **derived from the existing solution → opportunity link**, not a new status enum and not a manual flag. If the opportunity link is (or is made) mandatory, no new relation is needed at all — to be confirmed in code. It is a computed view over the dependency graph, nothing more.

**"Not now" ordering is derived too — no horizon / priority field.** An `approved` solution that has not moved to `implementing` *is* the "later" pile; its position was meant as a **derived rank** (by DVF / value), not a stored horizon field. The capacity cut-off is exactly the `approved → implementing` transition. Anti-rot comes from the pile being a live, ranked queue that gets pulled as capacity frees — not from any new field.

**Re-surfacing on goal change — bidirectional, notify don't mutate.** When goals / strategy change, re-screen **opportunities** (DVF is untouched):
- **Revive:** a `rejected` opportunity that now fits → surface it and its now-unblocked solutions. This is the payoff: a strategy pivot self-dredges exactly the ideas it unlocks, with no manual re-review.
- **Demote:** an `approved` opportunity now strategically unfit → flag for re-decision and dormant its solutions — but **never auto-kill in-flight work.** If solutions are already `implementing`, mark "needs review" rather than hard-rejecting.
- **Surface flips, recompute broadly.** Recompute across the set silently; only *notify* on items that cross the decision threshold. A goal change must neither dump the whole population into a review queue (rots) nor auto-mutate state (yanks the rug from active work).

**Note on opportunity `implementing` / `implemented` status.** Opportunity status carries two things on one field: a *decision* (`evaluating / approved / rejected`, which the gate uses) and an *execution rollup* (`implementing / implemented`, which really reflect what the opportunity's *solutions* are doing — a problem is not "implemented", its solutions are). For gating, only `rejected` matters; everything else reads as "live." The rollup labels are a candidate for later cleanup (derive them from linked solutions, or rename as rollup states) but are not load-bearing for this model.

**Data-model decisions (summary):**
- ✅ Decision stays **binary** at each layer (opportunity and solution each keep `evaluating → approved → rejected`).
- ✅ Strategic fit lives **only** at the opportunity layer (no double encoding).
- ❌ No "defer" status. ❌ No 4th DVF axis. ❌ No horizon / priority field. ❌ No new solution status enum.
- 🔶 The one candidate code change: a **derived "blocked"** concept for solutions, computed from their (possibly mandatory) opportunity links. Verify whether the existing relation already suffices before adding anything.
