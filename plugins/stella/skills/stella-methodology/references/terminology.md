# Stella terminology (full reference)

## Stella's Terminology

Stella uses specific terms that differ slightly from traditional customer journey mapping. Understanding these distinctions is critical for effective communication and proper use of the platform.

### Interactions (Not "Steps")

**Definition**: Specific moments, activities, or tasks that customers perform during their journey with a product or service.

**Key Characteristics:**
- **Title**: Brief name (e.g., "Downloads app", "Completes checkout")
- **Description**: Detailed explanation of what happens
- **Emotions**: Emotional context at this moment (e.g., "excited", "frustrated")
- **Sentiment Score**: Numerical rating from -2.0 (very negative) to +2.0 (very positive)

**Hierarchical Structure:**
```
Single Interaction (STEP)
  └─ Contains: Title, description, emotions, sentiment

Journey (PATH - multi-child interaction)
  └─ Contains: Multiple ordered child interactions
  └─ Represents: A complete customer flow (e.g., "Onboarding Journey")

Map (MESH - visualization level)
  └─ Contains: Multiple journeys and interactions
  └─ Represents: Complete customer experience (e.g., "Mobile App User Experience")
```

**Interaction Types:**
- **STEP**: Individual journey step (atomic unit)
- **PATH**: Linear sequence with multiple child interactions
- **MESH**: Complex interconnected experience with branching and merging paths

**Relationships:**
- **Parent-Child**: Interactions can contain ordered child interactions
- **Predecessors**: Define sequential flow (what comes before)
- **Stages**: Group interactions by journey phase
- **Personas**: Link to customer archetypes who perform this interaction
- **Touchpoints**: Specify where/how this interaction occurs

### Touchpoints (How, Not What)

**Definition**: Channels, platforms, or physical locations where customer interactions occur.

**Critical Distinction:**
- **Interactions** = What customers do ("Browse products", "Contact support")
- **Touchpoints** = How/where they do it ("Mobile App", "Phone Call", "Email")

**Example:**
```
Interaction: "Requests assistance"
Touchpoints: Email, Phone, Live Chat, In-App Support

Same interaction can occur across multiple touchpoints.
Same touchpoint can support multiple interactions.
```

**Touchpoint Lifecycle:**
- **PLANNED**: Not yet available to customers
- **ACTIVE**: Currently in use
- **RETIRED**: Phased out or deprecated

**Characteristics:**
- **Organization-scoped**: Reusable across all projects in an organization
- **Many-to-many**: One touchpoint supports multiple interactions; one interaction uses multiple touchpoints
- **Hierarchical**: Touchpoints can have parent-child relationships (e.g., "Mobile App" → "iOS App", "Android App")

**Common Touchpoint Examples:**
- Digital: Website, Mobile App, Email, SMS, Push Notifications, Social Media
- Human: Sales Call, Customer Support, In-Person Meeting
- Physical: Retail Store, Kiosk, Product Packaging
- Automated: Chatbot, IVR System, API

### Metrics: Volume vs Experience

Stella distinguishes between two fundamentally different types of metrics based on where they apply in the journey model. This separation prevents user confusion and maintains conceptual clarity.

#### Touchpoint Metrics (Volume/Reach)

**Definition**: Context-free quantitative measurements of touchpoint performance that work universally across any touchpoint type.

**Characteristics:**
- **Context-independent**: Can be measured on any touchpoint regardless of journey context
- **Universal vocabulary**: Same metrics apply to posts, apps, websites, emails
- **Aggregatable**: Can sum, average, compare across touchpoints
- **External sources**: Often come from platform analytics (LinkedIn, App Store, web analytics)

**Standard Touchpoint Metrics:**

| Metric | Description | Examples |
|--------|-------------|----------|
| **Impressions/Views** | How many times the touchpoint was seen | Page views, post impressions, app screen views |
| **Visitors/Members** | How many unique people interacted | Unique visitors, unique viewers, reach |
| **Engagement/Clicks** | How many took action | Clicks, reactions, shares, downloads |

**Why These Three:**
- **Universal**: Every touchpoint type (post, app, webpage, email) can measure these
- **Comparable**: "1000 impressions" means the same thing on LinkedIn as on a webpage
- **Simple**: No subjective interpretation needed
- **Actionable**: Directly tied to marketing/distribution effectiveness

**Data Sources:**
- Stella's own analytics (events tracked by the Stella SDK or snippet)
- External platforms (LinkedIn Analytics, App Store Connect, Google Analytics)
- Manual entry (for platforms without API access)

#### Interaction Metrics (Experience/Quality)

**Definition**: Journey-context-dependent measurements of customer experience quality that require understanding of where the customer is in their journey.

**Characteristics:**
- **Context-dependent**: Meaning changes based on journey stage and customer intent
- **Subjective element**: Often involves customer perception or sentiment
- **Journey-linked**: Must be connected to specific interactions to be meaningful
- **Internal focus**: Measures quality of experience, not reach

**Standard Interaction Metrics:**

| Metric | Description | Context Dependency |
|--------|-------------|-------------------|
| **NPS** | Net Promoter Score | Meaningful only after sufficient product experience |
| **CSAT** | Customer Satisfaction | Specific to the interaction being rated |
| **CES** | Customer Effort Score | Measures friction at specific journey moments |
| **Sentiment** | Emotional valence (-2 to +2) | Tied to specific interaction context |

**Why These Belong on Interactions:**
- **Journey context matters**: NPS after onboarding vs after 6 months means different things
- **Diagnostic value**: Links experience quality to specific journey moments
- **Improvement targeting**: Identifies which interactions need attention

#### The Conceptual Boundary

```
┌─────────────────────────────────────────────────────────────────┐
│                     TOUCHPOINT LEVEL                            │
│  "How much reach/engagement did this channel achieve?"          │
│                                                                 │
│  Metrics: Impressions, Visitors, Engagement                     │
│  Applies to: All touchpoints uniformly                          │
│  Source: Platform analytics, web analytics                      │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    INTERACTION LEVEL                            │
│  "How did customers feel during this journey moment?"           │
│                                                                 │
│  Metrics: NPS, CSAT, CES, Sentiment                             │
│  Applies to: Specific journey interactions with context         │
│  Source: Surveys, feedback, reviews, interviews                 │
└─────────────────────────────────────────────────────────────────┘
```

**Decision Rule:**
- Ask "Does this metric need journey context to be meaningful?"
  - **No** → Touchpoint metric (volume)
  - **Yes** → Interaction metric (experience)

**Examples:**

| Question | Answer | Metric Type |
|----------|--------|-------------|
| "How many people saw our LinkedIn post?" | 5,000 impressions | Touchpoint (Volume) |
| "How satisfied were users with onboarding?" | 4.2/5 CSAT | Interaction (Experience) |
| "How many unique visitors to our app?" | 1,200 visitors | Touchpoint (Volume) |
| "How frustrated were users at checkout?" | -1.2 sentiment | Interaction (Experience) |

**Benefits of This Separation:**
1. **Clarity**: Users know exactly where to look for each metric type
2. **Simplicity**: Touchpoint metrics are fixed columns, not configurable
3. **Comparability**: Volume metrics are apples-to-apples across touchpoints
4. **Context preservation**: Experience metrics maintain journey context

#### Goal and Experiment Metrics

A third kind of metric measures a goal or an experiment rather than a touchpoint or interaction, e.g. "share of experiments readable inside Stella". These are `custom` metrics whose values are recorded rather than calculated: define one with a unit, assign it to the goal (or key result) it measures, record the baseline and every later measurement with its own `measured_at`, and link the insights that serve as evidence to the solution under test. Over MCP: `create_metric`, `record_metric_value`, `get_metrics`, `update_metric` / `delete_metric` (fix or remove the metric itself) and `update_solution(add_insight_slugs=...)` (see the `stella-mcp` skill).

### Journey Stages

**Definition**: High-level phases that organize interactions chronologically or thematically across the customer journey.

**Standard Stages** (can be customized per project):
1. **Awareness**: Customer becomes aware of the product/need
2. **Consideration**: Customer evaluates options and alternatives
3. **Purchase/Acquisition**: Customer decides and acquires the product
4. **Usage/Onboarding**: Customer begins using the product
5. **Retention/Engagement**: Ongoing product usage and value realization
6. **Advocacy**: Customer becomes promoter or expands usage

**Purpose:**
- Organize interactions into logical groups
- Provide temporal structure to journey maps
- Enable stage-level analysis (e.g., "retention stage has negative sentiment")
- Align teams around common vocabulary

**Customization**: Different contexts require different stages (B2B vs B2C, app vs service, etc.). Stella supports project-specific stage definitions.

### Insight → Opportunity → Solution Workflow

This three-stage progressive refinement is the core of stella's methodology for transforming customer observations into product improvements.

#### Insights: Customer Perspective

**Definition**: A claim about the customer or the product, discovered through journey analysis, feedback, research or measurement. A claim may already be backed by evidence or not yet. Every insight has an epistemic status, carried by its type:
- **Observation** (types `pain`, `gain`): something that happened. It needs *verification*: is it true? Example: "623 of 29,981 requests returned 5xx in W47."
- **Hypothesis** (type `theory`, the default type): a belief that could be wrong. It needs *validation*: evidence or an experiment that supports or refutes it. Example: "Most 5xx errors come from deploy restarts."
- **Idea** (type `idea`): a suggested change, i.e. a proto-solution. Use 5 Whys to find the need behind it, then propose the change as a solution of that problem.
- **Question** (type `question`): an open unknown to research.

An **assumption** is a hypothesis that a solution depends on (Torres). Record it as a `theory` insight linked to the opportunity and name it in the solution's check. `mandatory` on it blocks setting the linked opportunity (or older `Solution` record) to approved by hand until the assumption is validated. The decision on the validate task and the choice among solutions do not check it.

**Characteristics:**
- **Customer perspective**: Free from business value judgments or technical considerations
- **Honest about certainty**: Never present a hypothesis as an observation
- **Evidence-based**: Linked to supporting sources, feedback, or research
- **Granular**: One journey map can surface dozens of insights
- **Impact scoring**: `experience_impact` field tracks effect on customer experience (-2.0 to 2.0)
- **Validation tracking**: Confidence score based on evidence strength

**Types** (defaults of every project; organizations can add their own):
- **pain**: a negative aspect of the experience (base category ISSUE); needs verification and validation
- **gain**: a positive aspect of the experience (base category NEED); needs verification and validation
- **idea**: a suggestion for improvement; needs validation
- **question**: a question that needs to be answered; needs verification
- **theory**: a hypothesis that needs to be tested; the **default** type; needs validation

Each type sets `needs_verification` (is the claim factually true?) and/or `needs_validation` (does the claim hold up against evidence?). The base category (`NEED` / `ISSUE`) is a coarse grouping under the types, not the type itself.

**Key Fields:**
- `title`, `summary`, `description`: Observation details
- `weight`: Importance weighting
- `experience_impact`: Effect on customer experience
- `validation`: Confidence level based on evidence
- Links to: `personas` (who experiences this), `interactions` (where it occurs), `sources` (evidence)

**Example Insights:**
- "Users confused during onboarding tutorial" (pain, observation)
- "Customers want offline mode for mobile app" (theory, until evidence backs it)
- "Long wait times create frustration during checkout" (pain, observation)

#### Opportunities: Business Perspective

**Definition**: Business-focused problem areas that group related insights and add prioritization through value and effort scoring.

**Dual Purpose:**
1. **Abstraction Layer**: Group dozens of granular insights into key themes (reduces noise)
2. **Prioritization Tool**: Assess customer value, business value, and implementation effort

**Reframing Pattern**: Use "How might we...?" questions to frame positively
- Insight: "Users struggle with complex onboarding"
- Opportunity: "How might we simplify the onboarding experience?"

**Key Fields:**
- `value_customer_score`: Value to customers (0.0 to 1.0)
- `value_business_score`: Value to business (0.0 to 1.0)
- `size_guess`: Rough guess of the size (XS to XXL) until a solution has an estimate. `effort` is the same guess as the older number (1=M, 2=L, 3=XL, 4 and 5=XXL)
- `validation`: Confidence level
- Links to: `insights` (underlying customer observations)

**Calculated Value:**
```python
value = (value_customer_score + value_business_score) / 2
```

From size M on, an opportunity also has a **potential**: what solving it is worth per year, as the sum of its value drivers (`value_and_roi.md`).

**Cross-Journey Application**: Opportunities can address issues across multiple journey maps (e.g., "Improve mobile performance" applies to many journeys).

#### Solutions: Technical Perspective

**Definition**: A specific change that solves one or more opportunities.

**In Stella** a solution is proposed as a **draft task or epic** on its opportunity. Nobody can start it until a person chooses it; then the same task is the work.

**Terms:**
- **Check**: whether the solution holds up, the four answers (what gets better, cost, what could make it fail, can we take it back), the advice, the open questions, what speaks for and against it, its size and its captured share.
- **Advice**: how the check ends: build it, try it small first, or not now. It is no decision: a person chooses.
- **Rivals**: solutions that are "either this or that". All others can be combined.
- **Decision**: one per opportunity, over all its solutions: build, not now or close.
- **Captured share**: the part of the opportunity's yearly value this solution gets.
- **Payback**: the months until its value has covered its one-time cost.
- **Realized value**: what a decision was really worth, recorded by a person after go-live.
- **Verified / solved**: a task or epic is verified ("Does what we built work?"), an opportunity is solved ("Is the problem solved?").

**Older `Solution` records** hold DVF scores (`rating = (desirability + viability + feasibility) / 3`), `complexity` (the guessed size: 1=S, 2=M, 3=L, 4=XL, 5=XXL), `validation` and `implementation` themselves. Read one as a proposed solution of its opportunity.

**Traceability Chain:**
```
Solution → addresses → Opportunity → derived from → Insights → linked to → Interactions
```
This ensures every solution is traceable to specific customer needs and journey moments.

### Sentiment Tracking

**Definition**: Numerical representation of customer emotional state at each journey interaction, measured on a -2.0 to +2.0 scale.

**Scale:**
- **+2.0**: Extremely positive (delight, joy, excitement)
- **+1.0**: Positive (satisfaction, relief)
- **0.0**: Neutral (neither positive nor negative)
- **-1.0**: Negative (frustration, disappointment)
- **-2.0**: Extremely negative (anger, despair)

**Purpose:**
- Visualize emotional trajectory across the customer journey
- Identify critical moments where emotions shift
- Quantify impact of pain points or delighters
- Track improvement over iterations

**Visualization**: Sentiment is typically shown as a line chart in journey boards, with the x-axis representing journey progression and y-axis showing sentiment score.

**Usage Tips:**
- Use evidence (feedback, reviews, interviews) to inform sentiment scores
- Update sentiment as new data becomes available
- Look for dramatic drops (indicates critical issues)
- Correlate sentiment changes with specific interactions or touchpoints
