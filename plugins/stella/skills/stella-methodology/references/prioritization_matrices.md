# Prioritization Matrices Reference

This document provides detailed guidance on using prioritization matrices, particularly the Impact vs Effort matrix, to make data-driven product decisions in stella.

## Overview

Prioritization matrices help answer the critical question: **"What should we build next?"**

**Challenge**: Limited resources (time, team, budget) + many potential opportunities = need for systematic prioritization

**Solution**: Plot opportunities on a matrix to visualize trade-offs and identify optimal choices

**Most Common Matrix**: Impact vs Effort (also called Value vs Effort or Benefit vs Cost)

## Impact vs Effort Matrix

### Core Concept

**Two Dimensions:**
- **X-Axis**: Effort (how hard to implement)
- **Y-Axis**: Impact/Value (how much benefit to customers and business)

**Visual:**
```
Impact
  ^
  |
Hi|    [Strategic        [Quick
  |     Bets]             Wins]
  |
  |
Med
  |
  |
Lo|    [Time             [Fill-
  |     Sinks]            Ins]
  |
  +----------------------------->
     Hi   Med   Lo    Effort
```

**Four Quadrants:**

1. **Quick Wins** (Low Effort, High Impact):
   - **Priority**: Highest - do immediately
   - **Examples**: Bug fixes, small UX improvements, quick integrations
   - **Strategy**: Ship fast, build momentum, demonstrate value

2. **Strategic Bets** (High Effort, High Impact):
   - **Priority**: High - plan carefully and commit resources
   - **Examples**: Platform features, major redesigns, AI capabilities
   - **Strategy**: Dedicate significant time, ensure success

3. **Fill-Ins** (Low Effort, Low Impact):
   - **Priority**: Low - do if time permits, otherwise skip
   - **Examples**: Minor tweaks, cosmetic changes, edge case handling
   - **Strategy**: Batch together, delegate, or defer indefinitely

4. **Time Sinks** (High Effort, Low Impact):
   - **Priority**: Lowest - avoid or re-scope
   - **Examples**: Over-engineered solutions, niche features, gold-plating
   - **Strategy**: Reject, redesign to reduce effort, or split into smaller pieces

### Scores or a Range?

| Opportunity | Rank it by |
|---|---|
| size XS or S, or no data yet | the 0–1 value scores and the effort below |
| size M or larger | what solving it is worth per year and what its solutions pay back (`value_and_roi.md`); the scores only pre-sort the list |

A score is a judgement on a scale, not money. Don't convert one into the other.

### The Value Score

**In stella, the score on the Y-axis is:**

```python
value_score = (value_customer_score + value_business_score) / 2
```

**Where:**
- `value_customer_score`: 0.0-1.0 (benefit to customers)
- `value_business_score`: 0.0-1.0 (benefit to business)

**Effort in Stella:**

- Scale: `size` from XS to XXL (`get_opportunity`), read from the solutions, or the guess `size_guess` before one has an estimate
- The older `effort` (1-5) stays readable: 1 = M, 2 = L, 3 = XL, 4 and 5 = XXL
- Represents: Implementation effort (time, resources)

**Plotting on Matrix:**

```python
# Get all opportunities for project
opportunities = Opportunity.objects.filter(project=project)

# Plot each opportunity
for opp in opportunities:
    x = opp.effort                 # X-axis (1-5)
    y = opp.value                  # Y-axis (0.0-1.0)
    # Place at coordinates (x, y)
```

### Scoring Guidelines

**Impact/Value Scoring (0.0-1.0):**

| Score | Category | Customer Impact | Business Impact (a judgement; from size M on, estimate it in money) |
|-------|----------|-----------------|-----------------|
| 0.9-1.0 | Transformative | Solves major pain, 10x improvement | Large revenue impact, strategic advantage |
| 0.7-0.8 | High | Significant improvement, clear value | Meaningful revenue, competitive parity |
| 0.5-0.6 | Moderate | Noticeable improvement, some value | Small revenue impact, nice-to-have |
| 0.3-0.4 | Low | Minor improvement, marginal value | Minimal business benefit |
| 0.0-0.2 | Negligible | No real benefit, purely cosmetic | No business justification |

**Effort Scoring (1-5):**

| Score | Category | Time Estimate | Team Size | Complexity |
|-------|----------|---------------|-----------|------------|
| 5 | EXTENSIVE | 3+ months | Full team | High complexity, many unknowns |
| 4 | HIGH | 1-3 months | Multiple people | Significant complexity |
| 3 | MEDIUM | 2-4 weeks | 1-2 people | Moderate complexity |
| 2 | LOW | 3-7 days | 1 person | Low complexity, well-understood |
| 1 | MINIMAL | Hours to 2 days | 1 person | Trivial, straightforward |

**Calibration Tips:**
- Compare opportunities relative to each other
- Use past projects as reference points
- Update scores as new evidence about the problem emerges, before the decision
- Involve team in scoring (avoid individual bias)

### Decision Rules

**Priority Order:**

1. **Quick Wins** (Low Effort, High Impact):
   - Effort ≤ 2, Value ≥ 0.7
   - **Action**: Ship within 1-2 weeks
   - **Rationale**: Maximum value for minimum investment

2. **Strategic Bets** (High Effort, High Impact):
   - Effort ≥ 4, Value ≥ 0.7
   - **Action**: Plan carefully, allocate 30-40% of capacity
   - **Rationale**: Long-term competitive advantage

3. **High-Value Medium Effort**:
   - Effort = 3, Value ≥ 0.7
   - **Action**: Include in regular sprint/iteration cycle
   - **Rationale**: Balanced investment with good returns

4. **Low-Effort Any Value**:
   - Effort ≤ 2, Value < 0.7
   - **Action**: Do if capacity allows, otherwise defer
   - **Rationale**: Quick wins even if low value

5. **Everything Else**:
   - Effort ≥ 3, Value < 0.7
   - **Action**: Reject, redesign to reduce effort, or wait for value to increase
   - **Rationale**: Low value for the effort

### Capacity Allocation (Solo Founder / Small Team)

**Recommended Split:**
- **60-70%**: Quick Wins + Medium Effort/High Value
  - Build momentum, demonstrate progress
  - Rapid feedback cycles
- **30-40%**: Strategic Bets
  - Long-term differentiation
  - Platform capabilities
- **0%**: Time Sinks
  - Avoid entirely or re-scope

**Example Week:**
```
Monday-Wednesday: Quick win (low effort, high value)
Thursday-Friday: Progress on strategic bet (high effort, high value)
Weekend: Fill-ins or exploration (low effort, low value)
```

### Adjusting for Context

**Adjust Impact When:**
- **Early-stage MVP**: Prioritize customer value over business value (prove value first)
- **Growth stage**: Balance customer and business value equally
- **Mature product**: Emphasize business value (revenue, retention)

**Adjust Effort When:**
- **Technical debt**: Increase effort estimates (more complex than appears)
- **New technology**: Increase effort (learning curve)
- **Well-trodden path**: Decrease effort (team experience)
- **External dependencies**: Increase effort (coordination overhead)

## Alternative Prioritization Methods

### RICE Score

**Formula**: `(Reach × Impact × Confidence) / Effort`

**Components:**
- **Reach**: Number of users affected per time period (e.g., 1000 users/month)
- **Impact**: Improvement magnitude per user (0.25=minimal, 3=massive)
- **Confidence**: How certain are you? (0%-100% as decimal, e.g., 0.8 = 80%)
- **Effort**: Person-months required

**Output**: Numeric score for ranking (higher = better)

**Example:**
```
Feature: Export to PDF
- Reach: 500 users/month
- Impact: 1 (moderate improvement)
- Confidence: 0.9 (90% sure)
- Effort: 0.5 person-months

RICE = (500 × 1 × 0.9) / 0.5 = 900
```

**When to Use:**
- Quantitative prioritization needed
- Clear metrics available (reach, impact)
- Comparing many options (10+ opportunities)

**Pros:**
- Objective, data-driven
- Confidence factor reduces bias
- Works well at scale

**Cons:**
- Requires good metrics
- Effort estimation in person-months can be imprecise
- Doesn't account for strategic value

### MoSCoW Method

**Categories:**
- **Must-have**: Critical for launch, non-negotiable
- **Should-have**: Important but not critical, can delay if needed
- **Could-have**: Nice-to-have, include if time allows
- **Won't-have**: Out of scope for this iteration

**When to Use:**
- Defining MVP scope
- Release planning with hard deadlines
- Stakeholder alignment on priorities

**Process:**
1. List all potential features/opportunities
2. Categorize each as M, S, C, or W
3. Build only M and S for MVP
4. Defer C and W to future iterations

**Pros:**
- Simple, easy to understand
- Forces hard trade-offs
- Good for time-boxed releases

**Cons:**
- Subjective (what's "must-have"?)
- No consideration of effort
- Can lead to scope creep ("should-have" becomes "must-have")

### Kano Model

**Categories based on customer satisfaction:**

1. **Basic Needs** (Must-haves):
   - Absence → Dissatisfaction
   - Presence → Neutral (expected)
   - Example: App doesn't crash

2. **Performance Needs** (More is better):
   - Absence → Some dissatisfaction
   - Presence → Proportional satisfaction
   - Example: App performance (faster is better)

3. **Delighters** (Wow factors):
   - Absence → Neutral (not expected)
   - Presence → High satisfaction
   - Example: Surprise feature, thoughtful UX touch

4. **Indifferent**:
   - Customer doesn't care either way
   - Example: Features users never notice

5. **Reverse**:
   - Presence → Dissatisfaction
   - Example: Intrusive ads, forced features

**When to Use:**
- Understanding customer satisfaction drivers
- Balancing "table stakes" vs differentiation
- Avoiding over-investment in basics

**Process:**
1. Survey customers with functional/dysfunctional question pairs
2. Categorize each feature based on responses
3. Prioritize: Basic needs first, then delighters, then performance needs

**Pros:**
- Deep customer insight
- Identifies differentiation opportunities
- Prevents over-building basics

**Cons:**
- Requires customer research
- Time-consuming
- Categories can shift over time (delighters become basics)

### Eisenhower Matrix (Urgent/Important)

**Quadrants:**

```
Importance
     ^
     |
High | URGENT +         | NOT URGENT +
     | IMPORTANT        | IMPORTANT
     | (Do First)       | (Schedule)
     |
     | URGENT +         | NOT URGENT +
     | NOT IMPORTANT    | NOT IMPORTANT
     | (Delegate)       | (Eliminate)
Low  |
     +-------------------------------->
          High        Low    Urgency
```

**When to Use:**
- Time-sensitive prioritization
- Fire-fighting vs strategic work balance
- Personal task management

**Decision Rules:**
1. **Urgent + Important**: Do immediately
2. **Important, Not Urgent**: Schedule dedicated time
3. **Urgent, Not Important**: Delegate or minimize time
4. **Neither**: Eliminate

**Pros:**
- Simple, intuitive
- Helps avoid urgency trap
- Encourages strategic thinking

**Cons:**
- Subjectivity (what's "important"?)
- Doesn't account for effort or impact
- Can be overwhelmed by urgent tasks

### Weighted Scoring Model

**Process:**
1. Define criteria (e.g., customer value, business value, effort, strategic fit, risk)
2. Assign weight to each criterion (total = 100%)
3. Score each opportunity on each criterion (e.g., 1-10)
4. Calculate: `Total Score = Σ(criterion_score × criterion_weight)`
5. Rank by total score

**Example:**
```
Criteria Weights:
- Customer Value: 40%
- Business Value: 30%
- Effort (inverted): 20%
- Strategic Fit: 10%

Feature: Dark Mode
- Customer Value: 8/10 × 0.4 = 3.2
- Business Value: 6/10 × 0.3 = 1.8
- Effort (inverted): 7/10 × 0.2 = 1.4 (low effort = high score)
- Strategic Fit: 5/10 × 0.1 = 0.5
- Total: 6.9/10
```

**When to Use:**
- Multiple criteria matter (not just impact/effort)
- Need to justify decisions quantitatively
- Comparing diverse opportunities

**Pros:**
- Customizable to your context
- Transparent scoring
- Accounts for multiple factors

**Cons:**
- Can feel over-engineered
- Weights are subjective
- Gaming the system (inflate scores)

## Common Pitfalls and Anti-Patterns

### Pitfall 1: HiPPO (Highest Paid Person's Opinion)

**Problem**: Prioritizing based on seniority, not evidence

**Example**:
- CEO says: "We need feature X"
- Team: "But data shows customers want Y"
- Result: Build X, customers don't use it

**Solution**:
- Use objective scoring frameworks (RICE, Impact/Effort)
- Require evidence for all opportunities
- Make prioritization transparent

### Pitfall 2: Shiny Object Syndrome

**Problem**: Chasing latest trends without customer validation

**Example**:
- "Everyone's doing AI, we need AI too"
- No evidence customers want AI in your product
- Result: Time sink, low adoption

**Solution**:
- Validate desirability before building
- Ask of each solution what gets better for the customer, and what doing nothing would cost
- Stick to customer needs, not industry hype

### Pitfall 3: Ignoring Effort

**Problem**: Prioritizing only by value, ignoring implementation cost

**Example**:
- "This is high value, so let's do it"
- Turns out it takes 6 months to build
- Result: Opportunity cost (could have shipped 10 quick wins)

**Solution**:
- Always consider effort alongside value
- Use Impact vs Effort matrix
- Prefer quick wins early (build momentum)

### Pitfall 4: Analysis Paralysis

**Problem**: Over-analyzing, never deciding

**Example**:
- Spend weeks scoring and re-scoring opportunities
- Debate minutiae of prioritization framework
- Result: No progress, no shipping

**Solution**:
- Set time limits for prioritization (e.g., 1 hour)
- Use "good enough" scores, not perfect scores
- Iterate priorities based on results

### Pitfall 5: Feature Factories

**Problem**: Optimizing for output (features shipped), not outcomes (customer value)

**Example**:
- Team ships 20 features per quarter
- None move key metrics
- Result: Busy work, no impact

**Solution**:
- Prioritize by outcomes (retention, revenue, NPS)
- Measure feature impact post-launch
- Kill features that don't deliver value

### Pitfall 6: Ignoring Technical Debt

**Problem**: Always prioritizing new features over maintenance

**Example**:
- "Tech debt can wait, customers want features"
- Codebase becomes unmaintainable
- Result: Velocity grinds to halt

**Solution**:
- Allocate 20-30% capacity to tech debt
- Treat tech debt as opportunities (effort = varies, value = long-term velocity)
- Make tradeoffs explicit

### Pitfall 7: Sandbagging Effort

**Problem**: Inflating effort estimates to make priorities shift

**Example**:
- Engineer doesn't want to build feature X
- Estimates 3 months instead of 3 weeks
- Result: Feature X deprioritized unfairly

**Solution**:
- Collaborative estimation (not solo)
- Historical calibration (track actual vs estimated)
- Breakdown tasks to expose sandbagging

## Practical Application in Stella

### Step-by-Step Prioritization Process

**Step 1: Collect Opportunities**
```python
opportunities = Opportunity.objects.filter(
    project=project,
    status__name='Open'
)
```

**Step 2: Score Each Opportunity**
For each opportunity, score:
- `value_customer_score` (0.0-1.0)
- `value_business_score` (0.0-1.0)
- `effort` (1-5)

**Step 3: Calculate Impact (Value)**
```python
for opp in opportunities:
    opp.value = (opp.value_customer_score +
                 opp.value_business_score) / 2
```

**Step 4: Plot on Impact/Effort Matrix**
```python
# Group by quadrant
quick_wins = opportunities.filter(
    value__gte=0.7,
    effort__lte=2
)

strategic_bets = opportunities.filter(
    value__gte=0.7,
    effort__gte=4
)

fill_ins = opportunities.filter(
    value__lt=0.7,
    effort__lte=2
)

time_sinks = opportunities.filter(
    value__lt=0.7,
    effort__gte=3
)
```

**Step 5: Prioritize**
0. For opportunities of size M or larger, compare the potential and the payback of their solutions instead of the score
1. Ship all quick wins first
2. Schedule strategic bets
3. Defer fill-ins
4. Reject or re-scope time sinks

**Step 6: Learn from the Result**
- After shipping, answer "Is the problem solved?" on the opportunity and record the realized value (`value_and_roi.md`)
- Leave the scores as they were: they are what you believed when you decided, and overwriting them with the outcome hides how good the estimate was
- Use what you learned, and the track record of earlier estimates, for the next opportunity

### Visualization Example

**Generate Matrix Visualization:**
```python
import matplotlib.pyplot as plt

# Extract data
x = [opp.effort for opp in opportunities]
y = [opp.value for opp in opportunities]
labels = [opp.title for opp in opportunities]

# Plot
plt.figure(figsize=(10, 8))
plt.scatter(x, y, s=100)

# Add labels
for i, label in enumerate(labels):
    plt.annotate(label, (x[i], y[i]))

# Add quadrant lines
plt.axhline(y=0.7, color='gray', linestyle='--')
plt.axvline(x=2.5, color='gray', linestyle='--')

# Labels
plt.xlabel('Effort (1=Minimal, 5=Extensive)')
plt.ylabel('Value (0.0-1.0)')
plt.title('Opportunity Prioritization Matrix')

# Quadrant labels
plt.text(1, 0.85, 'Quick Wins', fontsize=12, color='green')
plt.text(4, 0.85, 'Strategic Bets', fontsize=12, color='blue')
plt.text(1, 0.4, 'Fill-Ins', fontsize=12, color='orange')
plt.text(4, 0.4, 'Time Sinks', fontsize=12, color='red')

plt.show()
```

### Prioritization Checklist

Before finalizing priorities, ask:

- [ ] Are scores based on evidence (not assumptions)?
- [ ] Did multiple people review scores (avoid bias)?
- [ ] Are quick wins actually quick? (verify effort)
- [ ] Are strategic bets truly strategic? (alignment with long-term goals)
- [ ] Have we accounted for technical debt?
- [ ] Do priorities reflect current capacity?
- [ ] Have we considered opportunity cost?
- [ ] Are we balanced between short-term and long-term?
- [ ] Have we validated with stakeholders?
- [ ] Is the plan achievable? (not overly ambitious)

## Summary

**Key Takeaways:**

1. **Impact vs Effort Matrix**: Most practical for day-to-day prioritization
2. **Quick Wins First**: Build momentum with low-effort, high-value opportunities
3. **Strategic Bets Second**: Dedicate 30-40% capacity to high-impact, high-effort work
4. **Avoid Time Sinks**: Reject or re-scope high-effort, low-value opportunities
5. **Evidence-Based**: Score opportunities based on data, not opinions
6. **Iterate**: Use results for the next priorities, and keep the old scores
7. **Balance**: Short-term wins + long-term strategic investments
8. **Context Matters**: Adjust frameworks to fit your stage, market, and constraints

**Alternative Frameworks:**
- **RICE**: For quantitative, metrics-driven prioritization
- **MoSCoW**: For MVP scoping and release planning
- **Kano**: For understanding customer satisfaction drivers
- **Eisenhower**: For time-sensitive, urgent/important decisions
- **Weighted Scoring**: For multi-criteria, custom prioritization

For methodology guidance on creating and evaluating opportunities, see the main stella-methodology skill. For the DVF scores of older records, see `dvf_framework.md`; for value in money and payback, `value_and_roi.md`.
