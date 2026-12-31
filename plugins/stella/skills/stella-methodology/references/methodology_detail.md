# Journey mapping for innovation: the phases in detail

## Core Methodology: Journey Mapping for Innovation

This section outlines the step-by-step process for using customer journey mapping to drive product innovation.

### Discovery Phase

**Goal**: Map the complete customer experience with sufficient detail to identify opportunities.

**Step 1: Define Personas**
- Identify distinct customer segments or archetypes
- Document: Goals, challenges, behaviors, daily activities
- Keep 3-7 personas maximum (avoid over-segmentation)
- Include demographics, psychographics, and motivations

**Step 2: Map Journey Stages**
- Determine relevant stages for your context (use standard or custom)
- Typical stages: Awareness → Consideration → Purchase → Usage → Retention → Advocacy
- Align team on stage definitions
- Consider: Does customer lifecycle match these stages?

**Step 3: Identify Interactions**
- Within each stage, list specific customer actions or moments
- Focus on observable behaviors (what customers do)
- Capture: Title, description, emotions
- Use customer language (not internal jargon)
- Include both digital and offline interactions

**Step 4: Catalog Touchpoints**
- Identify all channels/platforms where interactions occur
- Document touchpoint capabilities and limitations
- Note: One interaction can occur across multiple touchpoints
- Create organization-wide touchpoint catalog for reuse

**Step 5: Capture Emotions and Sentiment**
- For each interaction, document emotional state
- Use qualitative emotions ("frustrated", "excited") and quantitative sentiment (-2.0 to +2.0)
- Base on evidence: feedback, interviews, support tickets, analytics
- Look for patterns: Where do emotions shift?

**Deliverable**: A complete journey map with stages, interactions, touchpoints, personas, and sentiment scores.

### Analysis Phase

**Goal**: Extract actionable insights from the journey map using customer feedback and evidence.

**Step 1: Extract Insights**
- Review each interaction for customer needs or issues
- Use evidence: Customer feedback, user interviews, analytics, support tickets
- Ask: What problems do customers face? What do they need?
- Create insights as specific, evidence-based observations
- Link insights to: Interactions where they occur, personas who experience them

**Step 2: Use "5 Whys" to Uncover Root Causes**
- Don't accept surface-level complaints as insights
- Example:
  ```
  Customer: "I want dark mode"
  Why? "My eyes hurt"
  Why? "I use the app at night"
  Why? "I check updates before bed"
  Why? "I want to stay informed"

  Real insight: "Users need non-disruptive ways to stay informed at night"
  Solutions: Dark mode, summary emails, quiet hours, etc.
  ```
- This prevents building features customers request without addressing underlying needs

**Step 3: Validate with Evidence**
- Create evidence records linking insights to specific quotes from sources via MCP tools (`create_evidence`, `create_evidence_bulk`)
- Each evidence item has a `relevance_score` (-10 contradicts to +10 supports) and references pointing to exact quotes within sources
- The insight's `validation` score is **auto-computed** from evidence: `(avg(relevance_score) + 10) / 20` → 0.0 to 1.0
- Use `get_unreferenced_datapoints` to find feedback items not yet used as evidence
- Mark low-validation insights (few or weak evidence) for further research
- Avoid assumptions without evidence

**Step 4: Calculate Experience Impact**
- For each insight, assess impact on customer experience
- Use -2.0 to +2.0 scale:
  - Positive: Unmet needs or delighters (+0.5 to +2.0)
  - Negative: Pain points or blockers (-2.0 to -0.5)
- Consider: Frequency, severity, number of customers affected

**Deliverable**: Evidence-based insights linked to specific journey moments and personas.

### Opportunity Identification

**Goal**: Group insights into prioritizable business opportunities.

**Step 1: Group Related Insights**
- Look for themes across multiple insights
- Combine granular observations into cohesive opportunities
- Example: 10 insights about "onboarding confusion" → 1 opportunity "Simplify onboarding"

**Step 2: Reframe as Positive Opportunities**
- Use "How might we...?" framing
- Transform pain points into improvement opportunities
- Example:
  - Insight: "Users struggle finding help documentation"
  - Opportunity: "How might we improve discoverability of help content?"

**Step 3: Score Customer and Business Value**
- **Customer Value Score** (0.0-1.0): How much does solving this improve customer experience?
  - Consider: Impact breadth (how many affected), depth (severity), frequency
- **Business Value Score** (0.0-1.0): How much business value does this create?
  - Consider: Revenue impact, cost savings, strategic alignment, competitive advantage

**Step 4: Estimate Implementation Effort**
- Use 1-5 scale:
  - 1: MINIMAL (hours)
  - 2: LOW (days)
  - 3: MEDIUM (weeks)
  - 4: HIGH (months)
  - 5: EXTENSIVE (quarters)
- Be realistic: Include design, development, testing, documentation, deployment

- These scores are enough for an opportunity of size XS or S, or while there is no data. From size M on, also record what solving it is worth per year as value drivers (`value_and_roi.md`).

**Step 5: Prioritize Using Impact vs Effort Matrix**
- Plot opportunities on 2x2 matrix:
  - X-axis: Effort (low to high)
  - Y-axis: Value (low to high)
- Focus on:
  - **Quick Wins**: Low effort, high value
  - **Strategic Bets**: High effort, high value (for long-term)
  - Avoid: Low value opportunities regardless of effort

**Deliverable**: Prioritized list of opportunities with clear value propositions and effort estimates.

### Solution Development

**Goal**: Propose specific implementations that address opportunities.

**Step 1: Propose Solutions**
- Propose each one as a draft task or epic on the opportunity, and mark alternatives as rivals ("either this or that")
- For each high-priority opportunity, brainstorm potential solutions
- Consider multiple approaches (don't commit to first idea)
- Example: "Improve help discoverability" could be addressed by:
  - Contextual help tips
  - Improved search
  - AI chatbot
  - Better information architecture

**Step 2: Answer Four Questions**

One or two sentences each, compared with the other solutions and with doing nothing. "We don't know" is a valid answer. A small solution that is easy to take back needs one line per question.
- What gets better, and what stays unsolved?
- What does it cost to build and keep running?
- What is most likely to make it fail, and what is the cheapest way to find out?
- Can we take it back?

Give no scores. End with one advice: build it, try it small first, or not now.

**Step 3: Check Each Solution**
- Record on the draft whether it holds up, the four answers, the advice, the risk, the open questions, what speaks for and against it, its size (XS–XXL) and the share of the opportunity's value it captures; Stella computes cost and payback from them (`value_and_roi.md`)
- Consider: Technical challenges, integration points, testing requirements

**Step 4: Keep the Traceability**
- Solution (task or epic) → Opportunity → Insights → Interactions
- One solution can address several opportunities: link it to each, with a captured share per opportunity

**Step 5: Decide Once per Opportunity**
- A person chooses among all proposed solutions in one decision: build one or several, not now, or close. The rivals of a chosen one close with it; the others stay drafts for "Later" unless the person says no to them.
- The advice is no decision: a person may choose against it.
- **Strategic fit is not decided here.** It is screened *upstream* at the opportunity layer (see below). Its solutions are proposed and checked once the problem is approved; the check judges the solution, not strategic priority.
- There is deliberately **no "defer" status** for a solution: "not now" is an answer of the decision on the opportunity. For how "do it later", deferral, and blocking work without one, see `decisions_and_deferral.md`.

**Deliverable**: One decision on the opportunity, with the chosen task or epic, the estimate behind it and the measure that will show that the problem is solved.

### Solution Validation Lifecycle

Solution validation follows progressive levels of confidence, drawing from classical CX methodology, design thinking, and evidence-based innovation management.

#### Validation Levels (Progressive Confidence)

| Level | Method | Input | Confidence |
|-------|--------|-------|------------|
| **1. Evidence-Based** | Signal analysis | Insights, sources, personas | Low-Medium |
| **2. Check of the solution** | Four answers and an advice | Verdict, advice, size, captured share | Medium |
| **3. Prototype & Test** | User testing | Prototype feedback, usability results | Medium-High |
| **4. Pilot / A/B Test** | Controlled experiment | Analytics, conversion, retention metrics | High |
| **5. Post-Launch** | Production measurement | Real CX metrics vs original pain points | Very High |

**Key Insight**: Levels 1-2 are pre-implementation (signal-driven). Levels 3-5 require some form of implementation. This creates a natural boundary: signal-based validation can only take you so far before you need to build something to validate further.

#### Evidence-Based Validation (Level 1)

The cheapest form of validation. "Is there enough signal that this problem is real and worth solving?"

**Components already tracked in stella:**
- **Insight count**: How many independent signals point to this problem? (`total_transitive_insights`)
- **Source diversity**: Do signals come from different channels? (Insights -> Sources)
- **Persona coverage**: Does it affect multiple personas? (`total_transitive_personas`)
- **Experience impact severity**: How painful is the current experience? (`avg_experience_impact`)

**Auto-computation potential**: The `validation` field could be auto-computed as a weighted composite of these signals rather than manually entered.

#### Check of the solution (Level 2)

Four plain questions, answered as the check on the draft task: verdict, answers, advice, open questions, what speaks for and against, size and captured share.

**Relationship to validation**: The check informs the decision but doesn't replace evidence-based validation. A convincing answer that rests on little evidence is an open question: name it as one, and prefer to try it small first.

#### Prototype & Test (Level 3)

From design thinking methodology. Build a prototype, test with real users, measure outcomes. Research shows organizations with formalized CX Labs improve innovation speed by 26% and reduce failed implementation costs by 32% (Forrester 2025).

**Methods**: Service prototyping, user testing sessions, PDSA (Plan-Do-Study-Act) cycles.

#### Pilot / A/B Test (Level 4)

Closed-loop validation: deploy to a subset, compare against control, measure actual CX metrics (NPS, CSAT, retention, conversion).

#### Post-Launch Measurement (Level 5)

Full deployment with ongoing measurement. Success indicator: the original insights/pain points that motivated the solution should fade in frequency and severity in new feedback.

#### The gates between the levels

- **The decision on the problem** (the opportunity's validate task): is it worth solving?
- **The decision on its solutions** (on the opportunity): which draft becomes the work? This is the human judgment call that says "enough validation, let's build", and no percentage replaces it.

The progress of a chosen solution is that of its task or epic. Older `Solution` records carry two progress values instead: `validation` while `open` or `evaluating`, `implementation` from `approved` on.

**Mandatory dependency gates**: Insights and opportunities can be marked `mandatory` when a dependency is a hard prerequisite rather than contextual evidence. A mandatory insight blocks linked opportunity/solution approval until the insight reaches the `validated` status. A mandatory opportunity blocks linked solution approval until the opportunity reaches `approved` or `implemented`. Blocking is derived from the current dependency graph and is not stored as a separate status. The MVP uses a global item-level `mandatory` flag; per-link mandatory scoping is deferred.

#### After the build: closing the loop

Two checks and one figure, each in one place (`value_and_roi.md`):

- **"Does what we built work?"** On each chosen task or epic: acceptance criteria and the check after deploy.
- **"Is the problem solved?"** On the opportunity, once everything chosen is live, answered by a person against the measure set with the decision. No keeps the opportunity open for another solution.
- **What was it worth?** The realized value a person records, compared with the estimate kept with the decision.

What to look at for the second question, back along the evidence chain:
- **Insight fade**: do new signals still mention the same pain points?
- **Sentiment shift**: did the dip on the affected journey interactions flatten or improve?
- **Touchpoint metrics**: before and after the change, for example engagement or conversion.
- **Persona satisfaction**: do the affected personas report better experiences?

When the cause has to be proven and not only observed, run an experiment (`experiments.md`).

**Why this matters**: Without these answers, teams keep building without knowing if their work actually helped. This is the difference between a feature factory and an evidence-driven product organization.
