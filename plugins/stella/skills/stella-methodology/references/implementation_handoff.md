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

**Handoff Point**: When a person chooses a proposed solution on its opportunity, its draft task or epic becomes the work, and it can be handed off once its direction is clear. (An older `Solution` record is handed off when it is `approved`, through a task linked to it.)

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

### From Draft to Done

```
draft         → proposed on the opportunity; checked, not startable
chosen        → READY FOR HANDOFF once the elements above are there and a person gave the OK to start
in progress   → agent working on design, build and test
online        → live; the acceptance criteria are verified
result        → "Is the problem solved?" is answered on the opportunity
```

## What the Agent Should Do

When receiving the chosen task:

### 1. Understand Context
- Read the linked Opportunity to understand the "why", and the check and decision to see what the choice rests on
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

### 5. Keep the Task Current
- Link the pull request, so that Stella follows it through review, merge and deploy
- Write deviations from the direction as a comment on the task
- Never answer "Is the problem solved?" or record a realized value: both are a person's

## What the Human Should Do

### Before Handoff
- Ensure solution direction is clear and defensible
- Weigh the check: the four answers, the advice, the open questions, size and captured share
- Define scope boundaries (what's in, what's out)
- Write acceptance criteria

### After Handoff
- Review agent's design decisions
- Verify implementation meets acceptance criteria
- Once everything chosen is live, answer "Is the problem solved?" on the opportunity

## Example: Complete Handoff

### The Problem (Insight #22)
> "Users confuse Key Results with Tasks - they phrase key results as activities/tasks rather than measurable outcomes."

### The Opportunity (#9)
> "Guide users to write outcome-focused Key Results"
> - Customer Value: 0.7
> - Business Value: 0.5
> - Effort: LOW

### The Solution (a Draft Task on the Opportunity, Chosen)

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

**Size**: S
**Check**: holds up. For: matches how users described the confusion. Against: a hint can be overlooked. Captures about half of the value (0.3 / 0.5 / 0.7)
**Decision**: build; the problem counts as solved when fewer than 1 in 10 new key results is a task

### Agent's Design Decisions (During Implementation)

After reviewing the codebase, the agent might decide:
- Use placeholder text (not tooltip) for visibility
- Exact wording: "Describe a measurable outcome, e.g., 'Customer satisfaction reaches 8.5'"
- Location: the key result form template
- Pattern: Match existing placeholder patterns in other forms

### After Implementation

- The task closes as done once it is online and its criteria are verified
- Later, a person checks the share of new key results that are tasks and answers "Is the problem solved?" on the opportunity

## Tasks vs Key Results vs Solution Implementation

Stella has three related concepts that can cause confusion:

| Concept | Purpose | Scope | Example |
|---------|---------|-------|---------|
| **Key Results** | Measurable outcomes for Goals | Business metrics | "Customer satisfaction reaches 8.5" |
| **Tasks** | Work items; a proposed solution is one, marked as a draft | Activities | "Implement helper text for KR input" |
| **Solution Implementation** | Building the solution | Technical execution | Code changes, testing, deployment |

### When to Split into Subtasks

The chosen solution is the task. Make it an epic with subtasks when:
- Implementation requires multiple discrete steps
- Work spans multiple sessions or people
- Progress tracking at granular level is needed

A small solution stays one task.

## Integration with Stella's Data Model

### Relevant Fields of a Proposed Solution

| On the task | What it holds |
|---|---|
| `is_draft` | proposed, not chosen yet |
| `decision` | the check (verdict, for and against), its rivals, and whether it was chosen, superseded or not built |
| `estimate` | the size (XS–XXL), from which the cost follows |
| linked object | the opportunity it solves |

The captured share, cost and payback are read on the opportunity (`value_and_roi.md`). The fields of older `Solution` records are in `stella_data_model.md`.

### Traceability Chain

```
Task or epic (solution) → solves → Opportunity → derived from → Insights → linked to → Interactions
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
**Problem**: Jumping from an unproven signal directly to a solution (a known change is a task and needs no funnel)
**Symptom**: Building wrong thing, no traceability
**Fix**: Document insight and opportunity before solution

### 5. No Scope Boundaries
**Problem**: Agent doesn't know what's out of scope
**Symptom**: Scope creep, over-building
**Fix**: Explicitly state what's NOT included
