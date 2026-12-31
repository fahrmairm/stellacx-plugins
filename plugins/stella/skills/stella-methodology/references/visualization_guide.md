# Journey Visualization Guide

This document provides comprehensive guidance on stella's two journey visualization modes: Journey Board (table view) and Journey Whiteboard (canvas), including when to use each, configuration options, and best practices.

## Overview

Stella provides two complementary ways to visualize customer journeys, each optimized for different use cases:

**Journey Board**: Structured table view for presentation, analysis, and stakeholder communication
**Journey Whiteboard**: Freeform canvas for exploration, brainstorming, and complex journey modeling

**Key Difference**:
- Journey Board displays database-persisted interactions in structured format
- Journey Whiteboard is isolated draft environment (elements exist only in whiteboard state)

## Journey Board (Table View)

### Purpose

Journey Board provides a scannable, structured visualization of customer journeys optimized for:
- Stakeholder presentations
- Team alignment meetings
- Structured analysis across journey stages
- Identifying patterns and gaps
- Print/PDF documentation

### Layout and Structure

**Anatomy:**
```
[Stage 1 Header] | [Stage 2 Header] | [Stage 3 Header] |
----------------|-----------------|-----------------|
[Interaction 1A]| [Interaction 2A]| [Interaction 3A]|
[Interaction 1B]| [Interaction 2B]| [Interaction 3B]|

Row 1: Description
Row 2: Summary
Row 3: Sentiment Chart (full-width)
Row 4: Storyboard Images
Row 5: Personas
Row 6: Touchpoints
Row 7: Emotions
Row 8: Insights
Row 9: Opportunities
Row 10: Solutions
```

**Headers:**
- **Sticky stage headers**: Remain visible during vertical scroll
- **Sticky interaction headers**: Remain visible during horizontal scroll
- Both visible simultaneously in top-left corner

**Columns**: Journey stages and interactions within each stage

**Rows**: Configurable data views (see Row Types below)

### Row Types

**Field-Based Rows** (display model fields directly):

1. **Description**: Full description text of each interaction
   - Use: Detailed explanation of what happens
   - Format: Plain text, line breaks preserved

2. **Summary**: Short summary of each interaction
   - Use: Quick overview, elevator pitch
   - Format: Plain text, 1-2 sentences

3. **Emotions**: Emotional context at each interaction
   - Use: Qualitative emotional state
   - Format: Comma-separated emotion keywords (e.g., "excited, curious")

**Relationship-Based Rows** (display linked objects):

4. **Personas**: Avatar stack of customer archetypes
   - Use: Show which personas experience each interaction
   - Format: Circular avatars with persona names on hover
   - Click: Navigate to persona detail

5. **Touchpoints**: Badges of interaction channels
   - Use: Show where/how each interaction occurs
   - Format: Colored badges with touchpoint names
   - Click: Navigate to touchpoint detail

6. **Insights**: Insight cards with expandable details
   - Use: Link customer observations to journey moments
   - Format: Card with title, sentiment indicator, expand button
   - Click: Expand to see full insight details

7. **Opportunities**: Opportunity cards
   - Use: Show business opportunities linked to interactions (via insights)
   - Format: Card with title, value/effort indicators
   - Click: Navigate to opportunity detail

8. **Solutions**: Solution cards
   - Use: Show technical solutions linked to interactions (via insights → opportunities)
   - Format: Card with title, advice and size
   - Click: Navigate to solution detail

**Special Render Rows**:

9. **Sentiment**: Full-width line chart showing emotional trajectory
   - Use: Visualize sentiment across entire journey
   - Format: ApexCharts line chart, x-axis = interactions, y-axis = sentiment (-2.0 to +2.0)
   - Spans: All columns (full journey width)
   - Interpretation: Look for dips (negative sentiment) and peaks (positive moments)

10. **Storyboard**: Visual illustrations for each interaction
    - Use: Enhance storytelling with images
    - Format: Images with object-fit:cover, consistent aspect ratio
    - Source: AI-generated or manually uploaded
    - Click: Full-size image view

### Default Row Order

```python
[
    "description",
    "summary",
    "sentiment",      # Full-width chart
    "storyboard",
    "personas",
    "touchpoints",
    "emotions",
    "insights",
    "opportunities",
    "solutions"
]
```

**Customization**: Users can reorder rows via drag-and-drop to emphasize different aspects.

### Configuration Options

**Board-Level Config** (stored in `Board.config` JSON field):

```json
{
  "row_order": [
    "summary",
    "sentiment",
    "personas",
    "insights",
    "opportunities"
  ],
  "collapsed_rows": ["description", "solutions"],
  "column_widths": {
    "interaction_1": 300,
    "interaction_2": 250
  }
}
```

**Row Configuration:**
- `row_order`: Array defining display sequence
- `collapsed_rows`: Rows hidden by default (expandable)
- `column_widths`: Custom widths for specific interactions

**Interaction Ordering:**
- Within stage: Ordered by `predecessors` relationships
- Across stages: Ordered by stage order

### Drag-and-Drop Features

**Column Reordering** (Interactions):
- Drag interaction headers to reorder within or across stages
- Updates `predecessors` relationships in database
- Useful for: Adjusting journey flow, testing alternative sequences

**Row Reordering**:
- Drag row headers to change display order
- Updates `Board.config` (not global default)
- Useful for: Emphasizing specific data for presentations

### Sentiment Chart Interpretation

**Chart Features:**
- **X-Axis**: Journey progression (stages and interactions)
- **Y-Axis**: Sentiment score (-2.0 to +2.0)
- **Zero Line**: Horizontal line at y=0 (neutral)
- **Data Points**: Markers at each interaction
- **Line**: Connecting emotional trajectory

**Reading the Chart:**

**Positive Sentiment** (above zero line):
- +1.5 to +2.0: Delight (green zone)
- +0.5 to +1.5: Satisfaction (light green)
- +0.0 to +0.5: Mildly positive (neutral-positive)

**Negative Sentiment** (below zero line):
- -0.0 to -0.5: Mildly negative (neutral-negative)
- -0.5 to -1.5: Frustration (light red)
- -1.5 to -2.0: Anger/Despair (red zone)

**Patterns to Look For:**

1. **Sharp Drops**: Sudden negative sentiment shift
   - Indicates: Critical pain point or friction
   - Action: Extract insights, create opportunities

2. **Sharp Rises**: Sudden positive sentiment shift
   - Indicates: Delighter or key value moment
   - Action: Amplify and replicate this moment

3. **Prolonged Negative**: Extended period below zero
   - Indicates: Chronic issue or poor experience phase
   - Action: Prioritize improvements for this stage

4. **Flat Sentiment**: No emotional variation
   - Indicates: Neutral experience (neither good nor bad) or missing data
   - Action: Validate with customer feedback

5. **Downward Trend**: Overall declining sentiment
   - Indicates: Cumulative frustration or declining value
   - Action: Investigate root causes, consider journey redesign

6. **Upward Trend**: Overall improving sentiment
   - Indicates: Building satisfaction or increasing value
   - Action: Identify what's working, maintain momentum

### PDF Export

**Purpose**: Generate stakeholder-ready documentation of journey maps.

**Features:**
- Full journey board rendered as PDF
- Configurable: Include/exclude specific rows
- Page breaks: Smart pagination across stages
- Print-friendly: Optimized colors and layout

**Use Cases:**
- Executive presentations
- Workshop handouts
- Documentation archives
- Client deliverables

**Best Practices:**
- Hide technical rows (e.g., "solutions") for non-technical audiences
- Include sentiment chart for emotional storytelling
- Add storyboard images for visual impact
- Keep row count moderate (5-7 rows) for readability

### When to Use Journey Board

**Best For:**
- **Presentations**: Stakeholder meetings, executive reviews
- **Analysis**: Pattern identification across stages
- **Documentation**: Archiving journey maps
- **Alignment**: Team discussions and consensus-building
- **Communication**: Sharing findings with non-technical audiences

**Not Ideal For:**
- **Brainstorming**: Freeform exploration (use whiteboard)
- **Complex Relationships**: Many-to-many connections (use whiteboard)
- **Work in Progress**: Early-stage mapping (use whiteboard, then formalize)

## Journey Whiteboard (Canvas)

### Purpose

Journey Whiteboard provides a freeform canvas for exploring and modeling complex customer journeys using React Flow.

**Design Philosophy**: Isolated draft environment
- Elements created on whiteboard exist only in whiteboard state (JSON)
- No automatic sync back to database models
- Allows experimentation without affecting source data
- One-way import from database to whiteboard

### Canvas Features

**Freeform Positioning:**
- No grid constraints (pixel-perfect placement)
- Zoom and pan for large journey maps
- Mini-map for navigation

**Node Types:**
- **Interaction Nodes**: Journey steps or paths
- **Persona Nodes**: Customer archetypes
- **Insight Nodes**: Customer observations
- **Opportunity Nodes**: Business opportunities
- **Custom Nodes**: Extensible for future types

**Edge Types:**
- **Predecessor**: Sequential flow between interactions
- **Evidence**: Links insights to sources
- **Relationship**: General connections between elements
- **Custom Edges**: Color-coded for different types

**Visual Styling:**
- Node colors by type
- Edge styles by relationship type
- Labels and annotations
- Icons and badges

### Whiteboard Models

**Data Structure** (three related models):

1. **Whiteboard**: Container
   - Fields: `name`, `description`, `interaction` (main journey), `config`
   - One-to-Many: WhiteboardStates, WhiteboardOperations

2. **WhiteboardState**: Versioned snapshot
   - Fields: `whiteboard`, `state` (React Flow JSON), `version`, `is_active`
   - State contains: `nodes[]`, `edges[]`, `viewport{}`
   - Auto-save: Every 60 seconds

3. **WhiteboardOperation**: Collaboration log
   - Fields: `whiteboard`, `operation_type`, `data`, `user`
   - Tracks: Node add/delete/move, edge create/delete

**State Schema** (React Flow format):
```json
{
  "nodes": [
    {
      "id": "node-1",
      "type": "interaction",
      "position": {"x": 100, "y": 200},
      "data": {
        "title": "Searches for app",
        "sentiment": 0.0,
        "stage": "Discovery"
      }
    }
  ],
  "edges": [
    {
      "id": "edge-1",
      "source": "node-1",
      "target": "node-2",
      "type": "predecessor"
    }
  ],
  "viewport": {
    "x": 0,
    "y": 0,
    "zoom": 1
  }
}
```

### Real-Time Collaboration

**WebSocket Support:**
- Multiple users can view and edit simultaneously
- Real-time operation sync across clients
- Cursor tracking (see where others are working)
- Conflict resolution (last write wins)

**WhiteboardParticipant** model:
- Tracks active collaborators
- Fields: `whiteboard`, `user`, `last_seen`, `cursor_position`

**Use Cases:**
- Remote workshop sessions
- Team brainstorming
- Async collaboration (leave notes for others)

### Auto-Save and Versioning

**Auto-Save:**
- Interval: Every 60 seconds
- Creates new WhiteboardState version
- Preserves previous versions (history)

**Versioning:**
- Each save creates new state with incremented version
- Previous versions retained (undo/redo capability)
- Active state marked with `is_active=True`

**Undo/Redo:**
- Revert to previous WhiteboardState version
- Re-apply forward to later version
- Version history visible in UI

### One-Way Data Flow

**Import from Database** (DB → Whiteboard):
- Load existing interactions as nodes
- Load personas, insights, opportunities
- Preserves relationships as edges
- User can modify freely on whiteboard

**No Auto-Sync** (Whiteboard ↛ DB):
- Changes on whiteboard don't update database models
- Whiteboard is draft/exploration space
- User must explicitly "promote" elements to database

**Promotion Workflow**:
1. Create/modify elements on whiteboard
2. Export or manually create corresponding database records
3. Whiteboard remains as reference/archive

**Rationale:**
- Allows experimentation without risk
- Prevents accidental overwrites
- Keeps database clean (no half-baked ideas)

### When to Use Journey Whiteboard

**Best For:**
- **Brainstorming**: Free-form exploration of journey ideas
- **Complex Journeys**: Many interactions, branching paths, parallel flows
- **Workshops**: Real-time collaborative mapping sessions
- **Early-Stage**: Before formalizing journey in board view
- **Relationship Exploration**: Visualizing connections between insights, opportunities, solutions

**Not Ideal For:**
- **Presentations**: Less structured than board view
- **Documentation**: Canvas state harder to share/print
- **Finalized Journeys**: Use board view for production maps

## Choosing Between Board and Whiteboard

### Decision Matrix

| Criteria | Journey Board | Journey Whiteboard |
|----------|---------------|-------------------|
| **Purpose** | Present, analyze | Explore, brainstorm |
| **Structure** | Tabular, organized by stages | Freeform canvas |
| **Audience** | Stakeholders, executives | Team, collaborators |
| **Data State** | Production (database) | Draft (whiteboard state) |
| **Collaboration** | Async (share link) | Real-time (WebSocket) |
| **Export** | PDF, print-friendly | Screenshot, JSON |
| **Best For** | Finalized journeys | Work in progress |

### Workflow Recommendation

**Typical Journey Mapping Process:**

1. **Start with Whiteboard** (Exploration):
   - Brainstorm interactions, stages, relationships
   - Collaborate with team in real-time
   - Experiment with different journey flows
   - No risk of polluting database

2. **Formalize to Database** (Promotion):
   - Once journey structure is solid, create database records
   - Manually add interactions, personas, touchpoints to project
   - Link relationships (predecessors, personas, touchpoints)

3. **Present with Journey Board** (Communication):
   - View formalized journey in board format
   - Configure rows for audience (show insights for PM audience, hide technical details for executives)
   - Export to PDF for distribution
   - Use sentiment chart for storytelling

4. **Iterate** (Continuous):
   - Update database as insights emerge
   - Create new whiteboard for exploring improvements
   - Repeat cycle

## Visualization Best Practices

### For Journey Boards

**1. Row Selection:**
- **Executive Audience**: Summary, Sentiment, Storyboard, Insights, Opportunities
- **Product Team**: Description, Sentiment, Personas, Insights, Opportunities, Solutions
- **Customer Success**: Summary, Touchpoints, Insights, Sentiment
- **Developers**: Description, Solutions, Touchpoints

**2. Sentiment Storytelling:**
- Start presentation with sentiment chart
- Walk through emotional journey verbally
- Highlight key dips and rises
- Link sentiment to specific interactions

**3. Storyboard Images:**
- Use consistent visual style (all AI-generated or all photos)
- Ensure images are relevant to interaction
- Avoid stock photo clichés (generic business people)
- Use images to evoke emotion, not just illustrate

**4. Keep It Scannable:**
- Don't show all 10 rows at once
- Use 5-7 rows maximum per view
- Hide less relevant rows (collapse)
- Adjust column widths for readability

**5. PDF Export Optimization:**
- Test print layout before sharing
- Use page breaks strategically
- Include legend for sentiment chart
- Add context (project name, date, version)

### For Journey Whiteboards

**1. Visual Hierarchy:**
- Use node size to indicate importance
- Use color consistently (same type = same color)
- Group related nodes spatially
- Leave whitespace for clarity

**2. Edge Management:**
- Limit edge crossings (readability)
- Use different edge styles for different relationships
- Label edges when meaning isn't obvious
- Avoid too many edges (visual clutter)

**3. Collaboration Etiquette:**
- Announce presence in shared session
- Use cursors to show where you're working
- Save frequently (don't rely only on auto-save)
- Document decisions in whiteboard notes

**4. Layout Strategies:**
- **Left-to-Right**: For linear journeys (time-based)
- **Top-to-Bottom**: For hierarchical journeys (parent-child)
- **Radial**: For journey with central hub
- **Swim Lanes**: For multi-persona journeys (each persona gets a lane)

**5. Exiting Whiteboard:**
- Save final version explicitly
- Export snapshot (screenshot or JSON)
- Document which elements should become database records
- Archive whiteboard for future reference

## Common Patterns

### Pattern 1: Executive Summary View (Journey Board)

**Scenario**: Present journey to leadership team

**Configuration:**
- Rows: Summary, Sentiment Chart, Insights, Opportunities
- Columns: Show only high-level stages (not every interaction)
- Export: PDF for distribution

**Emphasis:**
- Start with sentiment storytelling
- Highlight top 3 opportunities
- Show business value (opportunity scores)

### Pattern 2: Detailed Analysis View (Journey Board)

**Scenario**: Deep-dive workshop with product team

**Configuration:**
- Rows: Description, Personas, Touchpoints, Sentiment, Insights, Opportunities, Solutions
- Columns: Show all interactions
- Interactive: Click through insights for full details

**Emphasis:**
- Explore each stage methodically
- Discuss personas and touchpoints
- Prioritize opportunities using impact/effort matrix

### Pattern 3: Brainstorming Session (Whiteboard)

**Scenario**: Team workshop to map new journey

**Setup:**
- Start with blank whiteboard
- Import personas from database (if exist)
- Collaborate in real-time

**Process:**
1. Add stage markers as reference nodes
2. Brainstorm interactions as nodes
3. Connect with predecessor edges
4. Add sentiment estimates to each node
5. Identify pain points (negative sentiment)
6. Create insight nodes linked to interactions
7. Save and export final version

### Pattern 4: Competitive Analysis (Whiteboard)

**Scenario**: Map competitor's journey to identify gaps

**Setup:**
- Create whiteboard for competitor journey
- Use different node colors (competitor vs your product)
- Side-by-side comparison

**Analysis:**
- Where does competitor excel? (positive sentiment)
- Where do they struggle? (negative sentiment, customer complaints)
- Where are gaps in their journey? (missing interactions)
- Opportunities for differentiation

### Pattern 5: Journey Evolution (Multiple Boards)

**Scenario**: Track journey improvements over time

**Setup:**
- Create journey board for current state ("As-Is")
- Create journey board for future state ("To-Be")
- Create journey board for vision state ("North Star")

**Comparison:**
- Compare sentiment across versions
- Track which opportunities were addressed
- Measure progress toward vision

## Troubleshooting

**Journey Board Issues:**

**Q: Sentiment chart not showing**
- Check that interactions have sentiment scores (not null)
- Verify at least 2 interactions exist (need multiple points for chart)
- Check for JavaScript errors in browser console

**Q: Rows not reordering**
- Ensure drag-and-drop is enabled (check permissions)
- Clear browser cache
- Check that board config is saving correctly

**Q: PDF export is blank**
- Check that board has interactions
- Verify row visibility settings
- Try exporting with fewer rows (simplify)

**Journey Whiteboard Issues:**

**Q: Changes not saving**
- Check auto-save status indicator
- Manually save before closing
- Verify network connection (WebSocket may be disconnected)

**Q: Real-time collaboration not working**
- Check WebSocket connection status
- Verify both users are on same whiteboard
- Refresh page to reconnect

**Q: Whiteboard performance slow**
- Limit nodes to <100 for performance
- Simplify edge connections
- Use multiple whiteboards for complex journeys

## Summary

**Key Takeaways:**

1. **Two Modes**: Board (structured) vs Whiteboard (freeform)
2. **Journey Board**: For presentations, analysis, documentation
3. **Journey Whiteboard**: For exploration, brainstorming, complex modeling
4. **Row Customization**: Configure board rows for specific audiences
5. **Sentiment Chart**: Powerful storytelling tool for emotional journey
6. **One-Way Data Flow**: Whiteboard is draft, board is production
7. **PDF Export**: Stakeholder-ready documentation from board view
8. **Real-Time Collaboration**: Whiteboard supports multi-user editing

For methodology guidance on journey mapping, see the main stella-methodology skill. For prioritization frameworks, see `prioritization_matrices.md`.
