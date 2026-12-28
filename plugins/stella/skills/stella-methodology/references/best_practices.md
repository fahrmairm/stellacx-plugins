# Best practices in detail

## Best Practices

### Distinguishing Insights, Opportunities, Solutions (Use "5 Whys")

**Problem**: Users often confuse feature requests with insights, leading to building the wrong things.

**Solution**: Use "5 Whys" technique to uncover underlying needs.

**Example:**
```
User Request: "Add dark mode to the app"

Why do you want dark mode?
→ "Because the app is too bright"

Why is that a problem?
→ "It hurts my eyes at night"

Why are you using it at night?
→ "I check it before bed"

Why do you check it before bed?
→ "I want to stay informed about updates"

Why is timing important?
→ "I don't want to miss important notifications"

Real Insight: "Users need non-disruptive ways to stay informed in the evening"

Opportunities:
- "How might we provide evening-friendly notification summaries?"
- "How might we reduce screen brightness impact during evening usage?"

Solutions:
- Dark mode (original request) ✓
- Daily summary email (alternative)
- Scheduled "quiet hours" with batched notifications
- Voice-based updates (screenless)
```

**Key Distinctions:**
- **Insight**: Observation or hypothesis about a need or problem (customer perspective)
- **Opportunity**: Reframed as improvement area (business perspective)
- **Solution**: Specific implementation (technical perspective)

**Anti-Pattern:**
```
❌ Insight: "We need dark mode"
   (This is a solution, not an insight)

✅ Insight: "Users experience eye strain during evening usage"
   (This is the underlying need)
```

### Evidence-Based Validation

**Principle**: Never present an assumption as an observation. Record beliefs as `theory` insights and link evidence (or run an experiment) so their validation reflects reality.

**Evidence Architecture:**
Stella separates **Evidence** (interpreted claims) from **References** (raw proof):
- **Evidence**: "Multiple users report difficulty completing setup" — the claim, with reasoning and a relevance score (-10 to +10)
- **Reference**: A specific quote from a specific source (e.g., Review #482: "I couldn't figure out how to set up my profile")
- One Evidence can have multiple References (corroboration pattern — avoids duplicating the same claim for each supporting quote)

**Evidence Types:**
- **Direct feedback**: Customer interviews, surveys, support tickets
- **Behavioral data**: Analytics showing where users struggle or drop off
- **Reviews**: App store reviews, G2/Capterra reviews, social mentions
- **Research**: User testing sessions, usability studies
- **Competitive**: Competitor reviews revealing market gaps

**Validation Scoring (Auto-Computed):**
Insight `validation` is automatically calculated from evidence: `(avg(relevance_score) + 10) / 20`
- **High (0.8-1.0)**: Evidence strongly supports — multiple items with scores 6-10
- **Medium (0.5-0.7)**: Mixed evidence or moderate support
- **Low (0.0-0.4)**: Weak or contradicting evidence
- **No evidence**: `validation = 0.0`

**Process:**
1. Create insight based on observation
2. Create evidence via MCP tools (`create_evidence` or `create_evidence_bulk`) linking to specific quotes in sources
3. Validation score auto-updates as evidence is added, modified, or deleted
4. Use `get_unreferenced_datapoints` to find feedback not yet used as evidence
5. Mark low-validation insights for further research

**Example:**
```
Insight: "Users struggle with onboarding"
Evidence:
- 5 user interviews mentioned confusion (Source 1-5)
- Analytics show 65% drop-off at step 2 (Source 6)
- 23 app store reviews mention "confusing setup" (Source 7)
Validation: 0.9 (HIGH - multiple independent sources confirm)
```

### Consistent Sentiment Tracking

**Principle**: Use sentiment scores consistently across all interactions to enable meaningful comparisons.

**Scoring Guidelines:**
- **+2.0**: Extreme delight (rare - only for standout positive moments)
- **+1.0**: Clearly positive (satisfaction, relief, happiness)
- **+0.5**: Mildly positive (pleasant, smooth)
- **0.0**: Neutral (neither positive nor negative)
- **-0.5**: Mildly negative (minor annoyance)
- **-1.0**: Clearly negative (frustration, disappointment)
- **-2.0**: Extreme negative (anger, despair, blocker)

**Evidence-Based Sentiment:**
- Base on actual customer feedback, not assumptions
- Use review star ratings: 5★ → +2.0, 4★ → +1.0, 3★ → 0.0, 2★ → -1.0, 1★ → -2.0
- Use NPS scores: Promoters (+1 to +2), Passives (0), Detractors (-1 to -2)
- Use qualitative feedback tone: "Love it!" → +1.5, "It's okay" → +0.3, "Frustrating" → -1.2

**Update Sentiment as Data Changes:**
- Initial map: Best guess based on available evidence
- After user testing: Update with actual measured sentiment
- After launch: Update with real customer feedback
- Track changes: Did our improvements increase sentiment?

**Visualization:**
- Plot sentiment across journey stages as line chart
- Identify dips (areas needing improvement)
- Track trend over time (is overall sentiment improving?)

### Prioritization Frameworks (Impact vs Effort Matrix)

**Framework**: Plot opportunities on 2x2 matrix to guide prioritization.

**Axes:**
- **X-axis**: Effort (1=MINIMAL to 5=EXTENSIVE)
- **Y-axis**: Value (0.0=none to 1.0=maximum)
  - Value = (customer_value + business_value) / 2

**Quadrants:**
1. **Quick Wins** (Low Effort, High Value): Do first
2. **Strategic Bets** (High Effort, High Value): Plan carefully, commit resources
3. **Fill-Ins** (Low Effort, Low Value): Do if time permits, otherwise skip
4. **Time Sinks** (High Effort, Low Value): Avoid entirely

**Decision Rules:**
- **Size M or larger**: compare what solving it is worth per year and what its solutions pay back (`references/value_and_roi.md`), not the scores
- **Quick Wins**: Ship ASAP (days to weeks)
- **Strategic Bets**: Include in roadmap, allocate significant time (months)
- **Fill-Ins**: Backlog, revisit if value changes
- **Time Sinks**: Reject or re-scope to reduce effort

**Example Matrix:**
```
Value
  ^
1.0|           [Strategic Bet]     [Quick Win]
   |         (AI insights)      (PDF export)
   |
0.5|      [Time Sink]          [Fill-In]
   |   (Complex API)        (Minor UI tweak)
   |
0.0|________________________________>
   0    1    2    3    4    5   Effort
```

**Alternative Frameworks:**
- **RICE**: Reach × Impact × Confidence / Effort
- **MoSCoW**: Must-have, Should-have, Could-have, Won't-have
- **Kano Model**: Basic needs, Performance needs, Delighters

See `references/prioritization_matrices.md` for detailed guidance.

### Reusability Patterns

**Principle**: Build organization-wide catalogs to reduce duplication and increase consistency.

**Reusable Elements:**

**1. Touchpoints** (Organization-scoped):
- Create once, use across all projects
- Examples: "Mobile App", "Email", "Customer Support Call"
- Update touchpoint details → affects all journeys using it
- Benefits: Consistency, easier touchpoint-level analysis

**2. Personas** (Project-scoped, but can be copied):
- Define personas per project
- Can export/import between projects for similar contexts
- Update persona → affects all journeys linked to it
- Benefits: Consistency in customer understanding

**3. Opportunities** (Cross-journey):
- One opportunity can address issues in multiple journey maps
- Example: "Improve mobile performance" applies to all mobile journeys
- Link opportunity to multiple projects if applicable
- Benefits: Consolidated prioritization, avoid duplicate work

**4. Journey Stage Definitions** (Organization-scoped):
- Define standard stages once, reuse across projects
- Customizable per project if needed
- Benefits: Common vocabulary across organization

**Best Practices:**
- Build catalogs incrementally (don't over-engineer upfront)
- Review catalogs quarterly (remove unused items, consolidate duplicates)
- Establish naming conventions (e.g., "Mobile App - iOS" vs "iOS App")
- Document catalog items (add descriptions so others understand)
