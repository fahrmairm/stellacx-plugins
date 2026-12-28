# DVF Framework Reference

This document provides detailed guidance on the Desirability-Viability-Feasibility (DVF) framework for evaluating solutions in stella.

## Overview

The DVF framework evaluates proposed solutions across three critical dimensions to ensure balanced decision-making that considers customer needs, business sustainability, and technical reality.

**Origin**: DVF framework comes from IDEO's human-centered design methodology, balancing innovation with pragmatism.

**Purpose in Stella**: DVF is a thinking aid for comparing the proposed solutions of one opportunity and finding the weak side of each (0.0-1.0 scale). It is no calculation of value: what a solution captures, costs and pays back is estimated with the method in `value_and_roi.md`.

**Three Dimensions:**
1. **Desirability**: Do customers want this?
2. **Viability**: Is it economically sustainable?
3. **Feasibility**: Can we build it?

**Balanced Solutions**: High scores across all three dimensions indicate strong solution candidates. Weak scores in any dimension signal risk.

## Desirability: Do Customers Want This?

### Definition

**Desirability** measures whether the solution addresses a real customer need or problem that customers care about.

**Core Question**: "Will customers actually use this, and does it solve their problem?"

**Evidence Sources:**
- User research and interviews
- Customer feedback and feature requests
- Usability testing and A/B tests
- Market research and competitive analysis
- Journey insights and pain points

### Scoring Guidelines (0.0-1.0)

**0.9-1.0: Extremely High Desirability**
- Strong evidence from multiple independent sources
- Customers explicitly request this (10+ requests)
- Usability testing shows clear preference
- Addresses high-impact pain point (experience_impact < -1.0)
- No-brainer feature that competitors all have

**Examples:**
- "Dark mode for mobile app" (highly requested, proven need)
- "Offline mode for travel app" (clear use case, high value)
- "One-click checkout" (e-commerce standard, proven demand)

**0.7-0.8: High Desirability**
- Good evidence from 2-3 sources
- Customers mention this (3-5 requests)
- Addresses moderate pain point (experience_impact -0.5 to -1.0)
- Competitive feature that differentiates

**Examples:**
- "Export to PDF" (common request, clear use case)
- "Keyboard shortcuts for power users" (niche but valuable)
- "Advanced filters for search" (improves existing feature)

**0.5-0.6: Moderate Desirability**
- Some evidence, but limited
- Customers mention occasionally (1-2 requests)
- Nice-to-have, not must-have
- Marginal improvement to experience

**Examples:**
- "Change app icon color" (cosmetic, low impact)
- "Alternative sorting options" (minor convenience)
- "Additional chart type" (nice but not essential)

**0.3-0.4: Low Desirability**
- Weak or anecdotal evidence
- No direct customer requests
- Assumption-based, not validated
- Minimal improvement to experience

**Examples:**
- "Animated transitions" (aesthetic, unvalidated)
- "Easter egg features" (fun but not valuable)
- "Complex customization options" (power users only)

**0.0-0.2: Very Low Desirability**
- No evidence of customer need
- Contradicts customer feedback
- Solves non-existent problem
- Known to be unwanted

**Examples:**
- "Mandatory tutorial" (customers want to skip)
- "Gamification for B2B tool" (wrong context)
- "Feature customers explicitly don't want"

### Evaluation Process

**Step 1: Gather Evidence**
- Review insights linked to opportunity
- Check customer feedback and feature requests
- Review competitive analysis
- Consult user research findings

**Step 2: Assess Breadth**
- How many customers want this?
- Is it a niche need or widespread?
- Does it apply to all personas or just one?

**Step 3: Assess Depth**
- How much do customers care?
- Is it a "must-have" or "nice-to-have"?
- What's the impact on their experience?

**Step 4: Score**
- Weight breadth × depth
- Adjust for evidence quality
- Consider competitive context

### Red Flags (Low Desirability)

**Warning Signs:**
- "I think customers would like..."
- "It would be cool if..."
- "Customers should want..."
- "Competitors don't have this, so we'll stand out"

**Common Mistakes:**
- Building what you want, not what customers need
- Assuming features are desired without validation
- Over-emphasizing novelty over utility
- Ignoring customer feedback that contradicts idea

## Viability: Is It Economically Sustainable?

### Definition

**Viability** measures whether the solution makes business sense from a financial and strategic perspective.

**Core Question**: "Will this contribute to business success, or is it a distraction?"

**Considerations:**
- Revenue impact (direct or indirect)
- Cost to build and maintain
- Strategic alignment with business model
- Competitive positioning
- Resource allocation (opportunity cost)

### Scoring Guidelines (0.0-1.0)

**0.9-1.0: Extremely High Viability**
- Direct revenue impact (new sales, upgrades, reduced churn)
- Low ongoing costs
- Core to business model or strategy
- Unlocks new market segments
- Pays back even in the low case

**Examples:**
- "Subscription tier upgrade features" (direct revenue)
- "Enterprise SSO integration" (enables B2B sales)
- "API for integrations" (platform strategy)

**0.7-0.8: High Viability**
- Indirect revenue impact (retention, engagement)
- Moderate ongoing costs
- Strong strategic fit
- Competitive parity or advantage
- Pays back in the expected case

**Examples:**
- "Improved onboarding" (reduces churn = revenue retention)
- "Mobile app version" (expands addressable market)
- "Performance optimizations" (retention driver)

**0.5-0.6: Moderate Viability**
- Unclear revenue impact
- Moderate costs with uncertain returns
- Aligned with strategy but not critical
- Competitive nice-to-have
- Payback unknown, or only in the high case

**Examples:**
- "Additional integrations" (useful but not essential)
- "Customization options" (niche value)
- "Advanced analytics" (nice-to-have for some)

**0.3-0.4: Low Viability**
- No clear revenue impact
- High costs relative to value
- Misaligned with business model
- Competitive feature but not important
- Unlikely to pay back

**Examples:**
- "Free tier expansion" (reduces conversion)
- "Complex features for small segment" (high cost, low reach)
- "Technology experiments" (learning value, not business value)

**0.0-0.2: Very Low Viability**
- Actively harmful to business
- Prohibitive costs
- Contradicts business model
- Strategic distraction
- Does not pay back in any case

**Examples:**
- "Cannibalizing paid features in free tier"
- "Unsustainable discounting"
- "Features that train customers to need competitors"

### Evaluation Process

**Step 1: Assess Revenue Impact**
- Does this drive new sales?
- Does it reduce churn?
- Does it enable upsells or cross-sells?
- Does it improve conversion?

**Step 2: Assess Costs**
- What's the build cost? (time, resources)
- What are ongoing maintenance costs?
- Are there infrastructure or licensing costs?
- What's the opportunity cost? (what else could we build?)

**Step 3: Assess Strategic Fit**
- Does this align with our business model?
- Does it support our positioning?
- Does it enable future opportunities?
- Does it strengthen competitive advantage?

**Step 4: Take over the return, don't recalculate it**
- Opportunity of size M or larger: read value per year, payback and first-year ROI from the solution's estimate (`value_and_roi.md`)
- XS and S, or no data: judge from steps 1–3 and say that no return was estimated

**Step 5: Score**
- Weight revenue impact + strategic fit
- Adjust for costs
- Consider opportunity cost

### Red Flags (Low Viability)

**Warning Signs:**
- "This would be cool, but I'm not sure how it makes money"
- "Let's build it and figure out monetization later"
- "Customers want it for free, so we should give it for free"
- "It's not aligned with our model, but let's try anyway"

**Common Mistakes:**
- Building features that undermine pricing strategy
- Pursuing prestige projects without business value
- Over-investing in small market segments
- Ignoring total cost of ownership

## Feasibility: Can We Build It?

### Definition

**Feasibility** measures whether the solution is technically achievable given current skills, resources, and constraints.

**Core Question**: "Can we actually build this with our team, tech stack, and timeline?"

**Considerations:**
- Technical complexity
- Team skills and experience
- Available time and resources
- Technology dependencies
- Risk and unknowns

### Scoring Guidelines (0.0-1.0)

**0.9-1.0: Extremely High Feasibility**
- Well-understood problem with proven solution
- Team has done this before
- Simple implementation (days to a week)
- No dependencies or external blockers
- Low technical risk

**Examples:**
- "Add a new form field" (straightforward)
- "Export data to CSV" (standard library)
- "Send email notification" (existing infrastructure)

**0.7-0.8: High Feasibility**
- Understood problem with clear approach
- Team has relevant skills
- Moderate implementation (1-2 weeks)
- Minor dependencies, manageable
- Low to moderate risk

**Examples:**
- "Add PDF export" (using existing library)
- "Implement search filtering" (standard patterns)
- "Integrate with common API" (documented, stable)

**0.5-0.6: Moderate Feasibility**
- Some unknowns, but approach exists
- Team has some skills, needs learning
- Significant implementation (1-2 months)
- Multiple dependencies
- Moderate risk

**Examples:**
- "Real-time collaboration" (WebSockets, new infrastructure)
- "AI-powered recommendations" (ML model, training data needed)
- "Mobile app version" (new platform, skills gap)

**0.3-0.4: Low Feasibility**
- Many unknowns, unclear approach
- Team lacks key skills
- Large implementation (3-6 months)
- Complex dependencies
- High risk

**Examples:**
- "Custom ML model training pipeline" (requires ML expertise)
- "Blockchain integration" (unfamiliar technology)
- "Offline-first sync" (complex conflict resolution)

**0.0-0.2: Very Low Feasibility**
- Unsolved problem or cutting-edge research
- Team completely lacks skills
- Massive implementation (6+ months)
- Dependency on unavailable technology
- Extreme risk

**Examples:**
- "General AI assistant" (unsolved problem)
- "Real-time video processing" (infrastructure cost prohibitive)
- "Features requiring tech that doesn't exist yet"

### Evaluation Process

**Step 1: Assess Technical Complexity**
- How complex is the implementation?
- Are there edge cases or unknowns?
- What's the degree of coupling with existing code?
- What's the testing burden?

**Step 2: Assess Team Capability**
- Do we have the skills needed?
- Have we done something similar before?
- How steep is the learning curve?
- Do we need to hire or train?

**Step 3: Assess Dependencies**
- What external services or libraries are needed?
- Are they mature and stable?
- What's the risk if they fail or change?
- Are there licensing or cost issues?

**Step 4: Assess Resource Availability**
- How much time do we have?
- How many people can work on this?
- What else competes for resources?
- Are there hard deadlines (events, commitments)?

**Step 5: Score**
- Weight complexity + skills + dependencies
- Adjust for time and resources
- Factor in risk tolerance

### Red Flags (Low Feasibility)

**Warning Signs:**
- "We'll figure it out as we go"
- "It shouldn't be that hard"
- "We just need to learn [completely new technology]"
- "There's a library for that" (unproven or unmaintained)

**Common Mistakes:**
- Underestimating complexity
- Overestimating team capabilities
- Ignoring dependencies and integration challenges
- Assuming technology is easier than it is
- Not accounting for testing, documentation, maintenance

## DVF Scoring in Practice

### Calculating Overall Rating

**Formula:**
```python
rating = (desirability + viability + feasibility) / 3
```

**Interpretation** (it rates the idea; the decision is a person's and is made on the opportunity):
- **0.8-1.0**: Excellent solution candidate (build now)
- **0.6-0.7**: Good solution candidate (prioritize)
- **0.4-0.5**: Questionable solution (investigate further)
- **0.0-0.3**: Poor solution (defer or reject)

### Balanced vs Imbalanced Scores

**Balanced Example** (Recommended):
- Desirability: 0.8
- Viability: 0.7
- Feasibility: 0.9
- **Average: 0.80** (strong candidate)

**Imbalanced Example** (Risky):
- Desirability: 1.0 (customers love it)
- Viability: 0.3 (doesn't make business sense)
- Feasibility: 0.2 (can't build it)
- **Average: 0.50** (appears moderate, but actually high-risk)

**Warning**: Imbalanced scores are risky even if average is moderate. Look for weakness in any single dimension.

### Decision Matrix

| Desirability | Viability | Feasibility | Decision |
|--------------|-----------|-------------|----------|
| High | High | High | **Build now** |
| High | High | Medium | **Build soon** (de-risk feasibility) |
| High | High | Low | **Defer** (redesign for feasibility) |
| High | Medium | High | **Reconsider** (improve business case) |
| Medium | High | High | **Validate** (confirm desirability) |
| Low | * | * | **Reject** (no customer need) |
| * | Low | * | **Reject** (doesn't make business sense) |
| * | * | Low | **Defer** (not achievable now) |

### Example Evaluations

**Example 1: Dark Mode for Mobile App**
- **Desirability**: 0.9 (highly requested, 20+ feature requests)
- **Viability**: 0.7 (retention driver, competitive parity)
- **Feasibility**: 0.8 (well-understood, standard implementation)
- **Rating**: 0.80
- **Decision**: Build in next sprint

**Example 2: AI-Powered Personalization Engine**
- **Desirability**: 0.9 (customers want personalized experience)
- **Viability**: 0.8 (engagement and retention driver)
- **Feasibility**: 0.4 (requires ML expertise, training data, infrastructure)
- **Rating**: 0.70 (but imbalanced)
- **Decision**: Defer until team builds ML capability, or start with simpler rule-based personalization

**Example 3: Blockchain-Based Feature**
- **Desirability**: 0.3 (no clear customer need)
- **Viability**: 0.4 (unclear business value)
- **Feasibility**: 0.2 (team lacks blockchain skills)
- **Rating**: 0.30
- **Decision**: Reject

**Example 4: Export to PDF**
- **Desirability**: 0.8 (requested by 5 users, clear use case)
- **Viability**: 0.7 (competitive feature, minor revenue impact)
- **Feasibility**: 0.9 (standard library available, simple)
- **Rating**: 0.80
- **Decision**: Quick win, build soon

## Alternative Frameworks

When DVF doesn't fit your context, consider these alternatives:

### RICE (Reach × Impact × Confidence / Effort)

**Use When**: Prioritizing across many options quantitatively

**Formula**: `(Reach × Impact × Confidence) / Effort`

**Components:**
- **Reach**: How many customers affected (per time period)
- **Impact**: Improvement magnitude (0.25=minimal, 3=massive)
- **Confidence**: How certain are you? (0%-100%)
- **Effort**: Person-months required

**Output**: Numeric score for ranking

### MoSCoW (Must-have, Should-have, Could-have, Won't-have)

**Use When**: Defining MVP scope or release requirements

**Categories:**
- **Must-have**: Critical for launch
- **Should-have**: Important but not critical
- **Could-have**: Nice-to-have
- **Won't-have**: Out of scope

**Output**: Categorized feature list

### Kano Model

**Use When**: Understanding customer satisfaction drivers

**Categories:**
- **Basic Needs**: Must-haves (absence = dissatisfaction)
- **Performance Needs**: More is better (linear satisfaction)
- **Delighters**: Unexpected features (high satisfaction)
- **Indifferent**: Customers don't care
- **Reverse**: Customers actively dislike

**Output**: Prioritize delighters + performance needs, ensure basic needs met

### Eisenhower Matrix (Urgent/Important)

**Use When**: Time-sensitive prioritization

**Quadrants:**
1. **Urgent + Important**: Do immediately
2. **Important, Not Urgent**: Schedule
3. **Urgent, Not Important**: Delegate
4. **Neither**: Eliminate

**Output**: Time-based priority queue

## Using DVF in Stella

A solution is proposed as a draft task or epic on its opportunity, and its check holds the result of the DVF thinking:

| Dimension | Where it goes in the check (`decision_check`) |
|---|---|
| Desirability | `verdict`, and the evidence in `speaks_for` / `speaks_against` |
| Viability | the captured share (`shares`) with its reason; Stella computes value, cost and payback |
| Feasibility | `size`, and technical risks in `speaks_against` |

- A draft has no fields for the three scores. Name the weakest dimension in the check's `summary`: one weak side matters more than the average.
- Older `Solution` records store the scores (`rating_desirability_score`, `rating_viability_score`, `rating_feasibility_score`) and show their average as the rating. Read them as the judgement at that time.
- New evidence before the decision changes the check. After the decision, leave it as it was: the outcome is recorded as the result and the realized value, not by re-scoring.

## Summary

**Key Takeaways:**

1. **Balanced Evaluation**: DVF ensures solutions are customer-desired, business-viable, and technically achievable
2. **0.0-1.0 Scoring**: Each dimension scored independently on consistent scale
3. **Evidence-Based**: Scores should reflect evidence, not assumptions
4. **Beware Imbalance**: A weak score in any dimension is a red flag
5. **Iterate before the decision**: new evidence changes the check; afterwards the result is recorded, not a new score
6. **Alternatives Exist**: DVF isn't always the right framework (see RICE, MoSCoW, Kano)

For applying DVF to stella solution evaluation, see the main stella-methodology skill. For ranking opportunities, see `prioritization_matrices.md`; for value, cost and payback, `value_and_roi.md`.
