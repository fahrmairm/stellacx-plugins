# Implementation Handoff Framework

This document defines the boundary between product strategy (human-owned) and implementation execution (agent-owned) in stella's solution lifecycle.

## The Handoff Boundary

```
Human-Owned (Strategic)          │  Agent-Owned (Execution)
─────────────────────────────────┼────────────────────────────────
Signal → Insight → Opportunity → │  Solution Design → Implementation
                  Solution       │  → Testing → Deployment
                  Direction      │
```

**Handoff Point**: When a Solution reaches `approved` status with a clear direction, it's ready for implementation handoff.

## Handoff Levels Comparison

| Handoff Point | Agent Receives | Agent's Responsibility | Risk Level | When to Use |
|---------------|----------------|------------------------|------------|-------------|
| **Opportunity** | Problem statement | Design + Implement | High | High-trust, exploratory work |
| **Solution (abstract)** | Direction + constraints | Design specifics + Implement | Medium | Standard workflow |
| **Solution (detailed)** | Full specification | Just implement | Low | Critical/sensitive features |

### Recommendation: Hand off at Abstract Solution Level

For most cases, the **abstract solution level** provides the best balance:

1. **Human maintains strategic control**: The "what to build" decision considers business context, user research, brand voice
2. **Agent has tactical creativity**: The "how to build it" benefits from code exploration and implementation expertise
3. **Clear accountability**: Wrong direction = human fault, poor execution = agent fault

## Solution Readiness Criteria

A Solution is ready for handoff when it has:

### Required Elements

| Element | Description | Example |
|---------|-------------|---------|
| **Title** | Clear, action-oriented name | "Add contextual helper text to Key Result input" |
| **Summary** | One-sentence description | "Display guidance text that nudges users toward outcome-focused phrasing" |
| **Direction** | The approach being taken | "Use placeholder/hint text, not AI validation" |
| **Scope Boundaries** | What's explicitly in/out | "Out of scope: AI-powered suggestions" |
| **Acceptance Criteria** | How to verify success | "Helper text visible, distinguishes outcomes from tasks" |

### Solution Status Flow for Handoff

```
open          → Human exploring solution options
evaluating    → Human assessing DVF scores
approved      → READY FOR HANDOFF
implementing  → Agent working on implementation
implemented   → Complete, ready for verification
declined      → Not proceeding
```

**Key Status**: `approved` = "We've decided this is the right approach, ready for implementation"

## What the Agent Should Do

When receiving an approved Solution:

### 1. Understand Context
- Read the linked Opportunity to understand the "why"
- Read the linked Insight(s) to understand customer pain points
- Review existing code patterns in the target area

### 2. Design Specifics
- Propose concrete implementation details
- Consider: exact wording, placement, styling, error handling
- Document design decisions made

### 3. Implement
- Follow project code standards
- Write tests for new functionality
- Keep scope tight to the solution direction

### 4. Review
- A reviewing agent posts a formal GitHub review with `agent_review_pr` (as `stellacx-bot[bot]`): `REQUEST_CHANGES` with inline comments for what must change, `APPROVE` when it is ready, `COMMENT` otherwise
- The review is recorded on the task (`results.github.reviews`)

### 5. Update Solution Record
- Set `implementation` progress (0.0 to 1.0)
- Add implementation notes to description or custom_fields
- Move status to `implemented` when complete

## What the Human Should Do

### Before Handoff
- Ensure solution direction is clear and defensible
- Set appropriate DVF scores (Desirability, Viability, Feasibility)
- Define scope boundaries (what's in, what's out)
- Write acceptance criteria

### After Handoff
- Review agent's design decisions
- Verify implementation meets acceptance criteria
- Update status and close out solution

## Example: Complete Handoff

### The Problem (Insight #22)
> "Users confuse Key Results with Tasks - they phrase key results as activities/tasks rather than measurable outcomes."

### The Opportunity (#9)
> "Guide users to write outcome-focused Key Results"
> - Customer Value: 0.7
> - Business Value: 0.5
> - Effort: LOW

### The Solution (Ready for Handoff)

**Title**: Add contextual helper text to Key Result input

**Summary**: Display guidance text in the Key Result input field that nudges users toward outcome-focused phrasing.

**Direction**: Use placeholder/helper text in the input field. This is a content/UX change, not a technical feature.

**Scope**:
- IN: Placeholder text, tooltip, or inline hint
- OUT: AI-powered validation, redesigning goal creation flow, adding templates

**Acceptance Criteria**:
- [ ] Helper text visible in Key Result input
- [ ] Text clearly distinguishes outcomes from tasks
- [ ] Consistent with existing UI patterns

**Status**: `approved`
**DVF**: Desirability 0.8, Viability 0.9, Feasibility 0.9
**Validation**: 1.0 (direction confirmed)
**Implementation**: 0.0 (not started)

### Agent's Design Decisions (During Implementation)

After reviewing the codebase, the agent might decide:
- Use placeholder text (not tooltip) for visibility
- Exact wording: "Describe a measurable outcome, e.g., 'Customer satisfaction reaches 8.5'"
- Location: the key result form template
- Pattern: Match existing placeholder patterns in other forms

### After Implementation

- Implementation: 1.0
- Status: `implemented`
- Notes: "Added placeholder text to key result title input, following existing form patterns"

## Tasks vs Key Results vs Solution Implementation

Stella has three related concepts that can cause confusion:

| Concept | Purpose | Scope | Example |
|---------|---------|-------|---------|
| **Key Results** | Measurable outcomes for Goals | Business metrics | "Customer satisfaction reaches 8.5" |
| **Tasks** | Work items linked to Goals/Solutions | Activities | "Implement helper text for KR input" |
| **Solution Implementation** | Building the solution | Technical execution | Code changes, testing, deployment |

### When to Create Tasks

Create Tasks (linked to a Solution) when:
- Implementation requires multiple discrete steps
- Work spans multiple sessions or people
- Progress tracking at granular level is needed

For simple solutions, the Solution's `implementation` field may suffice without separate Tasks.

## Integration with Stella's Data Model

### Relevant Solution Fields

```python
# Status tracking
status = ForeignKey(SolutionStatus)  # open → evaluating → approved → implementing → implemented

# Progress tracking
validation = FloatField()      # 0.0-1.0: How validated is the direction?
implementation = FloatField()  # 0.0-1.0: How complete is the implementation?

# DVF scores (help decide if ready for handoff)
rating_desirability_score = FloatField()  # 0.0-1.0
rating_viability_score = FloatField()      # 0.0-1.0
rating_feasibility_score = FloatField()    # 0.0-1.0

# Traceability
opportunities = ManyToManyField(Opportunity)  # What this addresses
tasks = ManyToManyField(Task)                 # Implementation work items
goals = ManyToManyField(Goal)                 # Related goals
```

### Traceability Chain

```
Solution → addresses → Opportunity → derived from → Insights → linked to → Interactions
    ↓
  Tasks (implementation work items)
    ↓
  Goals (optional strategic alignment)
```

This ensures every piece of implementation work traces back to customer needs.

## Anti-Patterns to Avoid

### 1. Handing Off Too Early (at Opportunity)
**Problem**: Agent doesn't know which approach to take
**Symptom**: Over-engineering, wrong direction, wasted effort
**Fix**: Always specify solution direction before handoff

### 2. Handing Off Too Late (over-specified)
**Problem**: Agent has no room for creativity or optimization
**Symptom**: Missed opportunities, rigid implementation
**Fix**: Specify direction and constraints, not exact implementation

### 3. No Acceptance Criteria
**Problem**: No way to verify success
**Symptom**: Endless back-and-forth, scope creep
**Fix**: Always define measurable acceptance criteria

### 4. Skipping the Funnel
**Problem**: Jumping from signal directly to solution
**Symptom**: Building wrong thing, no traceability
**Fix**: Document insight and opportunity before solution

### 5. No Scope Boundaries
**Problem**: Agent doesn't know what's out of scope
**Symptom**: Scope creep, over-building
**Fix**: Explicitly state what's NOT included
