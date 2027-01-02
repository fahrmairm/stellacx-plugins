# Stella Data Model Reference

This document provides a comprehensive reference for stella's core data models related to customer journey mapping and the Insight→Opportunity→Solution workflow.

## Entity Relationship Overview

```
Organization (tenant boundary)
  ├── manages → Workspace (organizational grouping)
  │   └── contains → Project (work boundary)
  │       ├── has → Persona (customer archetypes)
  │       ├── has → Touchpoint (interaction channels)
  │       ├── has → InteractionStage (journey phases)
  │       ├── has → Interaction (journey steps/paths/meshes)
  │       │   ├── belongs to → InteractionStage
  │       │   ├── linked to → Persona (M2M)
  │       │   ├── linked to → Touchpoint (M2M)
  │       │   ├── parent → child (hierarchical)
  │       │   └── predecessors (sequential flow)
  │       ├── has → Insight (customer observations)
  │       │   ├── linked to → Interaction (M2M)
  │       │   ├── linked to → Persona (M2M)
  │       │   ├── has → Evidence (supporting references)
  │       │   └── linked to → Source (M2M)
  │       ├── has → Opportunity (business prioritization)
  │       │   ├── derived from → Insight (M2M)
  │       │   ├── has → ValueDriver (what solving it is worth per year)
  │       │   └── has → proposed solutions (draft tasks or epics; older: Solution records)
  │       └── has → Source (content/data origins)
  └── has → Touchpoint (organization-scoped catalog)
```

## Core Model Schemas

### Interaction


**Purpose**: Represents specific moments, activities, or complete customer journeys in the customer experience.

**Key Fields:**

| Field | Type | Description | Range/Options |
|-------|------|-------------|---------------|
| `title` | CharField(255) | Brief name for the interaction | Max 255 chars |
| `summary` | TextField | Short summary of what happens | Optional |
| `description` | TextField | Detailed explanation | Optional |
| `emotions` | CharField(255) | Emotional context (comma-separated) | E.g., "excited, curious" |
| `sentiment` | FloatField | Emotional score | -2.0 to +2.0 |
| `interaction_type` | SmallIntegerField | Type classification | STEP(0), PATH(1), MESH(2) |
| `stage` | ForeignKey | Journey phase | → InteractionStage |
| `status` | ForeignKey | Current state | → InteractionStatus |
| `parent` | ForeignKey(self) | Parent interaction | Hierarchical structure |
| `predecessors` | M2M(self) | Previous interactions | Sequential flow |
| `personas` | M2M | Customer archetypes | → Persona |
| `touchpoints` | M2M | Interaction channels | → Touchpoint |
| `storyboard_image` | ImageField | Visual illustration | Optional |
| `custom_fields` | JSONField | Extensible metadata | Flexible |
| `additional_properties` | JSONField | Extra data | Flexible |

**Interaction Types:**
- **STEP (0)**: Individual journey step (atomic unit)
- **PATH (1)**: Linear sequence with multiple child interactions
- **MESH (2)**: Complex interconnected experience with branching

**Methods:**
- `get_ordered_children()`: Returns child interactions ordered by predecessors
- `get_children_stages()`: Groups children by journey stages
- `get_absolute_url()`: URL to detail view

**Relationships:**
- One-to-Many: `stage` → InteractionStage
- Many-to-Many: `personas` → Persona
- Many-to-Many: `touchpoints` → Touchpoint
- Self-referential: `parent` → Interaction (hierarchical)
- Self-referential M2M: `predecessors` → Interaction (sequential)

**Permissions**: Inherits from `PosixPermissionMixin` (owner/group/others permissions)

**Change Tracking**: `InteractionChange` model tracks field modifications

### Touchpoint


**Purpose**: Represents channels, platforms, or physical locations where customer interactions occur.

**Key Fields:**

| Field | Type | Description | Range/Options |
|-------|------|-------------|---------------|
| `title` | CharField(255) | Touchpoint name | Max 255 chars |
| `description` | TextField | Detailed description | Optional |
| `touchpoint_type` | ForeignKey | Type classification | → TouchpointType |
| `status` | ForeignKey | Lifecycle state | → TouchpointStatus |
| `slug` | SlugField | URL-friendly identifier | Unique within org |
| `parent` | ForeignKey(self) | Parent touchpoint | Hierarchical |
| `organization` | ForeignKey | Owning organization | Denormalized |
| `project` | ForeignKey | Associated project | → Project |
| `analytics_poi` | CharField | Analytics point-of-interest ID | Optional |
| `feedback_poi` | CharField | External feedback ID | Optional |

**Touchpoint Lifecycle:**
- **PLANNED**: Not yet available to customers
- **ACTIVE**: Currently in use
- **RETIRED**: Phased out or deprecated

**Scope**: Organization-scoped (slugs unique within organization, not globally)

**Relationships:**
- One-to-Many: `touchpoint_type` → TouchpointType
- One-to-Many: `status` → TouchpointStatus
- Self-referential: `parent` → Touchpoint (hierarchical)
- Reverse M2M: `interactions` ← Interaction

**Permissions**: Inherits from `PosixPermissionMixin`

**Change Tracking**: `TouchpointChange` model tracks modifications

### InteractionStage


**Purpose**: Journey phases that organize interactions chronologically or thematically.

**Key Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `name` | CharField(255) | Stage name (e.g., "Awareness") |
| `description` | TextField | Stage description |
| `project` | ForeignKey | Associated project |
| `order` | IntegerField | Display order |

**Common Stages:**
- Awareness
- Consideration
- Purchase / Acquisition
- Usage / Onboarding
- Retention / Engagement
- Advocacy

**Relationships:**
- Reverse One-to-Many: `interactions` ← Interaction

### Persona


**Purpose**: Customer archetypes representing distinct user segments.

**Key Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `name` | CharField(255) | Persona name |
| `goals` | TextField | What they want to achieve |
| `challenges` | TextField | What prevents them from achieving goals |
| `daily_activities` | TextField | Typical behaviors |
| `profile_image` | ImageField | Avatar (AI-generated or uploaded) |
| `demographics` | JSONField | Age, location, occupation, etc. |
| `psychographics` | JSONField | Values, attitudes, interests |
| `project` | ForeignKey | Associated project |

**Relationships:**
- Reverse M2M: `interactions` ← Interaction
- Reverse M2M: `insights` ← Insight

**Permissions**: Inherits from `PosixPermissionMixin`

### Insight


**Purpose**: Claims about the customer or product (observations to verify, hypotheses to validate, ideas, questions), free from business judgments.

**Key Fields:**

| Field | Type | Description | Range/Options |
|-------|------|-------------|---------------|
| `title` | CharField(255) | Brief insight title | Max 255 chars |
| `summary` | TextField | Short summary | Optional |
| `description` | TextField | Detailed explanation | Optional |
| `insight_type` | ForeignKey | Classification | → InsightType (pain, gain, idea, question, theory) |
| `status` | ForeignKey | Current state | → InsightStatus |
| `weight` | IntegerField | Importance weighting | Default: 1 |
| `experience_impact` | FloatField | Effect on customer experience | -2.0 to +2.0 |
| `validation` | FloatField | Confidence level (auto-computed from evidence) | 0.0 to 1.0 |
| `personas` | M2M | Customer archetypes affected | → Persona |
| `interactions` | M2M | Journey moments where observed | → Interaction |
| `sources` | M2M | Evidence sources | → Source |
| `related_insights` | M2M(self) | Connected insights | Self-referential |

**Insight Types** (defaults of every project; organizations can add their own):
- **pain** (base ISSUE), **gain** (base NEED): observations; need verification and validation
- **idea**: a suggestion for improvement; needs validation
- **question**: an open question; needs verification
- **theory**: a hypothesis to test; the default type; needs validation
- `InsightType` also carries `needs_verification` / `needs_validation` flags and a base `type` (NEED or ISSUE)

**Evidence Model** (related):
- Represents an interpreted claim supporting or contradicting the insight
- Fields: `insight` (FK), `title`, `reasoning`, `relevance_score` (-10 to +10), `relevance` (auto-mapped choice), `references` (M2M → Reference), `slug`
- Relevance choices: NONE (contradicting, -10 to -4), LOW (-3 to 0), MEDIUM (1 to 4), HIGH (5 to 10), UNKNOWN
- One Evidence can have multiple References (corroboration pattern)
- Insight `validation` is **auto-computed**: `(avg(evidence.relevance_score) + 10) / 20` → 0.0 to 1.0
- Created primarily by AI agents via MCP tools; curated (delete/adjust score) via UI

**Reference Model**:
- General-purpose building block pointing to a specific location in source content
- Fields: `name`, `quote` (TextField), `source` (FK → Source), `datapoint` (FK → Datapoint, optional), `location_type` (character/timestamp/page/line/other), `text_location`, `start_location`, `end_location`
- Reusable beyond evidence (annotations, notes, etc.)
- The `datapoint` FK connects structured feedback (individual app reviews, survey responses) to the evidence system

**Methods:**
- `get_absolute_url()`: URL to detail view
- `get_for_interaction(interaction)`: Class method to find insights for a specific interaction

**Relationships:**
- One-to-Many: `insight_type` → InsightType
- One-to-Many: `status` → InsightStatus
- Many-to-Many: `personas` → Persona
- Many-to-Many: `interactions` → Interaction
- Many-to-Many: `sources` → Source
- Self-referential M2M: `related_insights` → Insight

**Permissions**: Inherits from `PosixPermissionMixin`

**Change Tracking**: `InsightChange` model tracks modifications

### Opportunity


**Purpose**: Business-focused problem areas that group insights, are prioritized by value/effort scores and, from size M on, by what solving them is worth.

**Key Fields:**

| Field | Type | Description | Range/Options |
|-------|------|-------------|---------------|
| `title` | CharField(255) | Opportunity title | Max 255 chars |
| `summary` | TextField | Short summary | Optional |
| `description` | TextField | Detailed explanation | Optional |
| `opportunity_type` | ForeignKey | Classification | → OpportunityType |
| `status` | ForeignKey | Current state | → OpportunityStatus |
| `value_customer_score` | FloatField | Value to customers | 0.0 to 1.0 |
| `value_business_score` | FloatField | Value to business | 0.0 to 1.0 |
| `effort` | SmallIntegerField | Implementation effort | 1-5 scale |
| `validation` | FloatField | Confidence level | 0.0 to 1.0 |
| `insights` | M2M | Underlying customer observations | → Insight |
| `related_opportunities` | M2M(self) | Connected opportunities | Self-referential |
| `value_drivers` | reverse FK | What solving it is worth per year, one driver per reason | → ValueDriver (`value_and_roi.md`) |
| `decision` | JSONField | The decisions over its solutions with their estimates, the measure, the answers to "Is the problem solved?" and the realized values | Written by Stella |

**Effort Scale:**
- 1: MINIMAL (hours)
- 2: LOW (days)
- 3: MEDIUM (weeks)
- 4: HIGH (months)
- 5: EXTENSIVE (quarters)

**Calculated Property:**
```python
@property
def value(self):
    """Average of customer and business value"""
    return (self.value_customer_score + self.value_business_score) / 2
```

**Methods:**
- `get_absolute_url()`: URL to detail view
- `get_for_interaction(interaction)`: Class method to find opportunities linked to interaction via insights

**Relationships:**
- One-to-Many: `opportunity_type` → OpportunityType
- One-to-Many: `status` → OpportunityStatus
- Many-to-Many: `insights` → Insight
- Self-referential M2M: `related_opportunities` → Opportunity
- Reverse M2M: `solutions` ← Solution
- Generic reverse: `tasks` ← Task (a task's primary link, its own `content_type` / `object_id`); `task_links` ← TaskLink (additional links; see Solution)

**Permissions**: Inherits from `PosixPermissionMixin`

**Change Tracking**: `OpportunityChange` model tracks modifications

### Proposed solution (a draft task)

A solution is proposed as a **task or epic with `is_draft` set**, linked to its opportunity. Its check, rivals and outcome are in the task's `decision`, its size in `estimate`, its captured share per opportunity in `SolutionCapture` and its yearly running cost in `SolutionRunningCost`. `covers` names the insights, touchpoints and journey steps of the opportunity it solves (`add_solution(covers=...)`, `update_task(covers=...)`); empty means nobody narrowed it down. Choosing it clears the marker, and the same task is the work.

### Solution (older record)


**Purpose**: How solutions were stored before draft tasks: a record of its own, rated with DVF and implemented by separate tasks. Existing ones stay readable and are decided together with the drafts on their opportunity. New solutions are proposed as draft tasks.

**Key Fields:**

| Field | Type | Description | Range/Options |
|-------|------|-------------|---------------|
| `title` | CharField(255) | Solution title | Max 255 chars |
| `summary` | TextField | Short summary | Optional |
| `description` | TextField | Detailed explanation | Optional |
| `solution_type` | ForeignKey | Classification | → SolutionType |
| `status` | ForeignKey | Current state | → SolutionStatus |
| `rating_desirability_score` | FloatField | Customer want | 0.0 to 1.0 |
| `rating_viability_score` | FloatField | Business sustainability | 0.0 to 1.0 |
| `rating_feasibility_score` | FloatField | Technical achievability | 0.0 to 1.0 |
| `complexity` | SmallIntegerField | Implementation complexity | 1-5 scale |
| `validation` | FloatField | Confidence level | 0.0 to 1.0 |
| `implementation` | FloatField | Progress metric | 0.0 to 1.0 |
| `opportunities` | M2M | Problems addressed | → Opportunity |
| `insights` | M2M | Evidence: direct insights plus the insights of linked opportunities | → Insight (reverse: `solutions`) |
| `related_solutions` | M2M(self) | Connected solutions | Self-referential |

**Complexity Scale:**
- 1: MINIMAL
- 2: LOW
- 3: MEDIUM
- 4: HIGH
- 5: EXTENSIVE

**Calculated Property:**
```python
@property
def rating(self):
    """Average DVF score"""
    return (self.rating_desirability_score +
            self.rating_viability_score +
            self.rating_feasibility_score) / 3
```

**Methods:**
- `get_absolute_url()`: URL to detail view
- `get_for_interaction(interaction)`: Class method to find solutions via Interaction → Insights → Opportunities → Solutions chain

**Relationships:**
- One-to-Many: `solution_type` → SolutionType
- One-to-Many: `status` → SolutionStatus
- Many-to-Many: `opportunities` → Opportunity
- Many-to-Many: `insights` → Insight (MCP: `insight_slugs` / `add_insight_slugs` / `remove_insight_slugs` on `update_solution`)
- Self-referential M2M: `related_solutions` → Solution
- Generic reverse: `tasks` ← Task (primary link: one object, goal, feedback, opportunity, solution, ...) and `task_links` ← TaskLink (additional links), so one task can sit on several opportunities and solutions (MCP: `task_slugs` on `create_opportunity`, `add_task_slugs` / `remove_task_slugs` on update; `update_task(content_type=...)` moves the primary link)

**Permissions**: Inherits from `PosixPermissionMixin`

**Change Tracking**: `SolutionChange` model tracks modifications

### Source


**Purpose**: Represents content or data origins (feedback, research, documents).

**Key Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `title` | CharField(255) | Source title |
| `media_type` | ForeignKey | Content type (feedback, interview, etc.) |
| `url` | URLField | External link |
| `content` | TextField | Text content |
| `project` | ForeignKey | Associated project |

**Relationships:**
- Reverse M2M: `insights` ← Insight (evidence links)

## Summary

**Key Takeaways:**

1. **Hierarchical Data**: Organization → Workspace → Project boundary with multi-tenant isolation
2. **Journey Mapping**: Interaction (with stages, personas, touchpoints) as core entity
3. **Progressive Refinement**: Insight → Opportunity → Solution workflow with traceability
4. **Evidence-Based**: Insights linked to sources, validation scores track confidence
5. **Prioritization**: Value/effort scores for small opportunities, value drivers and payback from size M on
6. **Permissions**: POSIX-style object-level access control for collaboration
7. **Change Tracking**: All core models have corresponding Change models for versioning

For methodology guidance on using these models, see the main stella-methodology skill. For specific framework details, see other reference files in this directory.
