# Working in Stella: data model, strategy, views, variants

## Using Stella for Product Development

Stella implements the customer journey methodology through a structured data model and visualization tools.

### Data Model Understanding

**Multi-Tenant Hierarchy:**
```
Organization (Tenant Boundary)
  └── Workspace (Organizational Grouping)
      └── Project (Work Boundary)
          ├── Interactions (with stages, personas, touchpoints)
          ├── Insights (linked to interactions, personas)
          ├── Opportunities (derived from insights)
          └── Solutions (draft tasks or epics on opportunities)
```

**Organization**: Top-level tenant (e.g., your company)
- Scope: Touchpoint catalog, user access
- Purpose: Isolation boundary for multi-tenant SaaS

**Workspace**: Grouping within organization (e.g., departments, teams)
- Scope: Related projects
- Purpose: Organization of work

**Project**: Work boundary for journey mapping
- Scope: All interactions, insights, opportunities, solutions
- Purpose: Isolated journey maps with specific context
- Example: "Mobile App V2", "Website Redesign", "Customer Support Flow"

### Strategic Direction in Stella

Strategic context (company vision, product strategy, market positioning) lives in the **description fields** of Organization and Project — not as separate models.

**Where strategic context belongs:**
- **Organization description**: Company-level direction — mission, values, market positioning, overarching vision
- **Project description**: Product-level strategy — strategic pillars, current phase, target market, key narratives, content priorities

**How this relates to Goals:**
Goals are **tactical** — measurable targets with timelines (e.g., "Acquire first pilot customer"). Strategy is the *why* and *direction* that informs which goals matter. Goals link to opportunities and solutions; strategic context frames which opportunities to pursue in the first place.

**For agents:** Before making decisions that require strategic judgment (e.g., choosing content topics, prioritizing opportunities, evaluating solutions), read the project and/or organization description via MCP (`get_project`, `get_organization`). If the description is empty or too vague, flag this to the user — strategic context is essential for good autonomous decisions.

**Design rationale:** Strategy documents often live in external tools (Notion, Google Docs) in larger organizations. Stella's description fields serve as either the canonical source (for solo founders/small teams) or a summary with the full document linked via Sources. This avoids duplicating information and keeps the data model simple — a dedicated Strategy model may come later as an optional module if structured strategy tracking proves necessary.

### Two Visualization Modes

Stella provides two complementary ways to visualize and work with customer journeys:

#### Journey Board (Table View)

**Purpose**: Structured, scannable presentation of journey data.

**Layout**: Tabular format with:
- **Columns**: Journey stages and interactions
- **Rows**: Configurable data views (description, personas, insights, sentiment, etc.)

**Features:**
- **Sticky headers**: Stage and interaction headers remain visible during scroll
- **Drag-and-drop**: Reorder columns (interactions) and rows
- **Configurable rows**: Choose which data to display
  - Field-based: description, summary, emotions
  - Relationship-based: personas, touchpoints, insights, opportunities, solutions
  - Special: sentiment (chart), storyboard (images)
- **PDF Export**: Generate stakeholder presentations

**Default Row Order:**
```
1. Description
2. Summary
3. Sentiment (line chart)
4. Storyboard (AI-generated images)
5. Personas
6. Touchpoints
7. Emotions
8. Insights
9. Opportunities
10. Solutions
```

**Best For:**
- Stakeholder presentations
- Structured analysis
- Team alignment meetings
- Identifying patterns across stages
- Print/PDF documentation

#### Journey Whiteboard (Canvas)

**Purpose**: Freeform exploration and brainstorming of journey ideas.

**Technology**: React Flow canvas with nodes and edges

**Design Philosophy**: Isolated draft environment
- Elements created on whiteboard exist only in whiteboard state (not as database records)
- Allows experimentation without affecting source data
- Import from existing interactions, personas, insights
- One-way data flow (no sync back to database)

**Features:**
- **Freeform positioning**: No grid constraints
- **Visual connections**: Edges between elements (predecessors, evidence links)
- **Multiple whiteboards**: Create different views of same journey
- **Real-time collaboration**: WebSocket support for multiple users
- **Auto-save**: 60-second intervals
- **Versioning**: Undo/redo support

**Element Types:**
- Interaction nodes
- Persona nodes
- Insight nodes
- Opportunity nodes
- Connection edges (predecessors, evidence, relationships)

**Best For:**
- Brainstorming sessions
- Complex journey exploration
- Identifying connections between elements
- Workshop activities
- Early-stage mapping before formalizing

### Journey Variants: Current vs Future

A journey can have **variants**: other versions of the same journey, compared step by step. Each journey carries a role:
- **baseline**: how it works today;
- **proposed**: a planned change or rewrite;
- **experiment**: a live A/B arm;
- **legacy**: a replaced baseline.

A **comparison** maps each baseline step to its variant step(s). Each mapping records:
- a **change kind**, with an effect of neutral, improvement, regression or gap. Kinds are configurable per project; a migration might add "partial", for example.
- a **disposition**: none, open, planned, accepted, done or rejected.

Open items are the backlog of differences. Link them to solutions or tasks, record a review after each re-walk to see the trend, and promote the variant once it ships.

Use variants for:
- migrations: a legacy product versus its rewrite;
- optimizations: today versus the intended journey;
- experiments: compare metrics per mapped step.

Screenshots belong to touchpoints, not steps.

### Progressive Workflow in Stella

**Step 1: Create Project and Setup**
```
Organization: Your company
Workspace: Your team/department
Project: Your specific journey mapping initiative
```

**Step 2: Build Foundation**
- Define journey stages (use standard or custom)
- Create personas (customer archetypes)
- Build touchpoint catalog (organization-scoped, reusable)

**Step 3: Map Interactions**
- Create main interaction (becomes primary journey entry point)
- Add child interactions for each stage
- Set predecessor relationships (sequential flow)
- Link personas and touchpoints
- Add emotions and sentiment scores
- Optionally: Generate or upload storyboard images

**Step 4: Extract Insights**
- Review journey map for pain points and needs
- Create insights linked to specific interactions
- Add evidence (sources, feedback items, research)
- Calculate experience impact and validation scores

**Step 5: Define Opportunities**
- Group related insights into opportunities
- Score customer value and business value
- Estimate implementation effort
- Prioritize using impact/effort matrix; from size M on, record what solving it is worth (`value_and_roi.md`)

**Step 6: Propose Solutions**
- For high-priority opportunities, brainstorm solutions
- Propose each as a draft task on the opportunity, and mark alternatives as rivals
- Check each: answer the four questions, give one advice, name what is still open, how big is it, which share of the value does it capture
- Decide once on the opportunity which one to build

**Step 7: Track Implementation**
- Follow the chosen task or epic to go-live
- Answer "Is the problem solved?" on the opportunity and record what it was worth
- Gather new feedback as solutions are deployed
- Create new insights from post-launch feedback
- Iterate: journey mapping is continuous, not one-time

## Integration with AI Agents

Stella integrates AI agents to accelerate journey mapping and insight extraction.

**AI-Generated Insights from Feedback:**
- Analyzes customer feedback text (reviews, surveys, support tickets)
- Identifies common themes and patterns
- Proposes insights with suggested titles and summaries
- Human reviews and refines before saving

**Automated Journey Creation:**
- Generate journey maps from text descriptions
- Example: "Create a journey for mobile banking app user" → AI generates stages, interactions, touchpoints
- Human reviews and adjusts

**Sentiment Analysis:**
- Automatically score sentiment of feedback text
- Classify as positive/negative/neutral
- Extract emotion keywords (e.g., "frustrated", "delighted")

**Opportunity Scoring:**
- Suggest value scores based on evidence strength and feedback volume
- Estimate effort based on similar historical opportunities

**Solution Ideation:**
- Given an opportunity, propose multiple solution options
- Check each one (evidence, size, captured share)
- A person decides which one is built

**Benefits:**
- **Speed**: Process large volumes of feedback quickly
- **Consistency**: Standardized insight extraction
- **Comprehensiveness**: Don't miss patterns in noise
- **Human-in-the-loop**: AI proposes, human decides

**Limitations:**
- AI lacks business context (human judgment essential for prioritization)
- AI can miss nuanced insights (human review required)
- AI-generated content should be reviewed and refined

**Coding-agent sessions as evidence:**
- The `stella` CLI syncs Claude Code, Codex and Grok Build sessions of a linked repository into the project (Sessions page). New sessions sync live through hooks; `stella sessions backfill` uploads older ones.
- Treat them like any other source of signals: friction an agent hit while building is evidence for insights about the product or its workflow (record it with `create_insight`, or report friction with Stella itself via `submit_stella_feedback`).
- Setup: install the CLI, then `stella login` (or `stella login --token <MCP API key>`), `stella sessions link`, `stella sessions status`, `stella sessions backfill`. Reading sessions over MCP (`get_agent_sessions`, `get_agent_session_trace`): `stella-mcp` skill.
