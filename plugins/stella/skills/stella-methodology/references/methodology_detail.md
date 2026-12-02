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
- For each high-priority opportunity, brainstorm potential solutions
- Consider multiple approaches (don't commit to first idea)
- Example: "Improve help discoverability" could be addressed by:
  - Contextual help tips
  - Improved search
  - AI chatbot
  - Better information architecture

**Step 2: Evaluate Desirability, Viability, Feasibility (DVF)**
- **Desirability** (0.0-1.0): Do customers want this? Will it solve their problem?
  - Evidence: User research, feedback, surveys
- **Viability** (0.0-1.0): Is it economically sustainable? Aligned with business model?
  - Consider: Cost, revenue model, strategic fit
- **Feasibility** (0.0-1.0): Can we build it? Do we have skills/resources/time?
  - Consider: Technical complexity, team skills, dependencies

**Step 3: Assess Complexity**
- Similar to effort (1-5 scale), but specific to implementation
- Consider: Technical challenges, integration points, testing requirements

**Step 4: Link Solutions to Opportunities**
- Maintain traceability: Solution → Opportunity → Insights → Interactions
- One solution can address multiple opportunities
- Document which opportunities each solution resolves

**Step 5: Make Build/Decline Decisions**
- Solutions with high DVF scores (>0.7) and acceptable complexity are strong candidates
- Solutions with low desirability, viability, or feasibility may need redesign or decline
- **Strategic fit is not decided here.** It is screened *upstream* at the opportunity layer (see below). A solution is only DVF-evaluated once its opportunity is strategically approved; DVF measures execution merit, not strategic priority.
- The decision is binary (approve / decline) — there is deliberately **no "defer" status**. For how "do it later", deferral, and blocking work without one, see **Decisions, Strategic Fit, and Deferral** below.

**Deliverable**: Evaluated solutions with DVF scores, complexity ratings, and clear links to opportunities.

### Solution Validation Lifecycle

Solution validation follows progressive levels of confidence, drawing from classical CX methodology, design thinking, and evidence-based innovation management.

#### Validation Levels (Progressive Confidence)

| Level | Method | Input | Confidence |
|-------|--------|-------|------------|
| **1. Evidence-Based** | Signal analysis | Insights, sources, personas | Low-Medium |
| **2. DVF Assessment** | Expert evaluation | Desirability, Viability, Feasibility scores | Medium |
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

#### DVF Assessment (Level 2)

Expert judgment on desirability, viability, and feasibility. Already captured via `rating_desirability_score`, `rating_viability_score`, `rating_feasibility_score`.

**Relationship to validation**: DVF scores inform the go/no-go decision but don't replace evidence-based validation. High DVF with low evidence = risky. High evidence with low DVF = correctly deprioritized.

#### Prototype & Test (Level 3)

From design thinking methodology. Build a prototype, test with real users, measure outcomes. Research shows organizations with formalized CX Labs improve innovation speed by 26% and reduce failed implementation costs by 32% (Forrester 2025).

**Methods**: Service prototyping, user testing sessions, PDSA (Plan-Do-Study-Act) cycles.

#### Pilot / A/B Test (Level 4)

Closed-loop validation: deploy to a subset, compare against control, measure actual CX metrics (NPS, CSAT, retention, conversion).

#### Post-Launch Measurement (Level 5)

Full deployment with ongoing measurement. Success indicator: the original insights/pain points that motivated the solution should fade in frequency and severity in new feedback.

#### Current Data Model for Validation/Implementation

Stella tracks two progress floats on solutions:
- `validation` (0.0-1.0): How validated is the solution direction?
- `implementation` (0.0-1.0): How complete is the implementation?

The `progress_fraction` property switches between them based on status:
- **open, evaluating** -> shows `validation`
- **approved, implementing, implemented** -> shows `implementation`

**Status transitions serve as the phase gates**: Moving from "evaluating" to "approved" is the human judgment call that says "enough validation, let's build." The status change IS the threshold, not a percentage marker.

**Mandatory dependency gates**: Insights and opportunities can be marked `mandatory` when a dependency is a hard prerequisite rather than contextual evidence. A mandatory insight blocks linked opportunity/solution approval until the insight reaches the `validated` status. A mandatory opportunity blocks linked solution approval until the opportunity reaches `approved` or `implemented`. Blocking is derived from the current dependency graph and is not stored as a separate status. The MVP uses a global item-level `mandatory` flag; per-link mandatory scoping is deferred.

#### Post-Implementation ROI / Outcome Tracking (Future Extension)

After a solution reaches `implemented` status and is fully rolled out, the methodology loop isn't closed until we answer: **"Did this actually reduce the pain point?"**

**The Feedback Loop Closure:**
```
Insights (pain) --> Opportunity --> Solution --> Implementation --> Rollout
    ^                                                                |
    |_____________ New feedback: Did the pain decrease? ____________|
```

**What to measure (linked back to the original evidence chain):**
- **Insight fade**: Do new signals still mention the same pain points? If the original insights had `experience_impact: -1.5` and new feedback no longer mentions the issue, the solution worked.
- **Sentiment shift**: Re-measure sentiment on the affected journey interactions. Did the dip flatten or improve?
- **Touchpoint metrics**: If the solution changed a touchpoint, compare before/after volume metrics (views, engagement, conversion).
- **Persona satisfaction**: Are the affected personas (`total_transitive_personas`) reporting better experiences?

**Partly covered by experiments** (see "Hypotheses, Experiments and Metrics" below): a solution's outcome is measured by an experiment linked to it, with a pre-registered metric, baseline, target, kill threshold and guardrails. Still open for a fuller model:
- A new `outcome` or `roi` field on Solution (or a related model)
- Ability to link "before" insights/metrics to "after" measurements
- Time-windowed comparison (e.g., 30 days pre vs 30 days post rollout)
- Automatic detection: if new insights are created that reference the same opportunity, the pain hasn't been fully resolved

**Why this matters**: Without outcome tracking, teams keep building without knowing if their work actually helped. This is the difference between a feature factory and an evidence-driven product organization.
