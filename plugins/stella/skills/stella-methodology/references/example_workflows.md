# Example workflows

## Example Workflows

### Example 1: App Development Workflow

**Context**: Building a mobile fitness tracking app.

**Step 1: Create Personas**
- Persona 1: "Fitness Newbie Nina" (goals: build exercise habit, challenges: motivation)
- Persona 2: "Athletic Alex" (goals: track performance, challenges: detailed metrics)

**Step 2: Map Journey Stages**
- Discovery → Download → Onboarding → First Workout → Regular Usage → Goal Achievement

**Step 3: Add Interactions**
- Discovery stage:
  - "Searches for fitness apps" (touchpoint: App Store)
  - "Reads reviews" (touchpoint: App Store)
- Download stage:
  - "Downloads app" (touchpoint: App Store)
- Onboarding stage:
  - "Creates account" (touchpoint: In-App)
  - "Sets fitness goals" (touchpoint: In-App)
  - "Completes tutorial" (touchpoint: In-App)
- First Workout stage:
  - "Starts first workout" (touchpoint: In-App)
  - "Follows video guide" (touchpoint: In-App)
  - "Completes workout" (touchpoint: In-App)
- Regular Usage stage:
  - "Logs daily workout" (touchpoint: In-App)
  - "Receives progress update" (touchpoint: Push Notification)

**Step 4: Add Sentiment**
- "Searches for fitness apps": 0.0 (neutral)
- "Downloads app": +0.5 (hopeful)
- "Creates account": -0.3 (slightly annoyed by friction)
- "Sets fitness goals": +0.4 (engaged)
- "Completes tutorial": -1.2 (frustrated - too long)
- "Starts first workout": +0.8 (excited)
- "Completes workout": +1.5 (accomplished)
- "Logs daily workout": +0.6 (satisfied)

**Step 5: Extract Insights**
- Insight 1: "Account creation feels unnecessary before trying app" (linked to "Creates account")
  - Evidence: 12 app store reviews mention this
  - Sentiment impact: -0.3
  - Validation: 0.8
- Insight 2: "Tutorial is too long and boring" (linked to "Completes tutorial")
  - Evidence: 8 user interviews + 65% drop-off at tutorial
  - Sentiment impact: -1.2
  - Validation: 0.9
- Insight 3: "Completing first workout feels rewarding" (linked to "Completes workout")
  - Evidence: 5 user interviews describe positive feeling
  - Sentiment impact: +1.5
  - Validation: 0.7

**Step 6: Create Opportunities**
- Opportunity 1: "Reduce onboarding friction to increase completion"
  - Derived from: Insights 1 & 2
  - Customer Value: 0.9 (high impact on first impression)
  - Business Value: 0.8 (affects conversion)
  - Effort: 3 (MEDIUM), size M, so also a value driver: `conversion` on the metric "sign-up completion", now 35 % → 42 / 48 / 55 % × 20,000 sign-ups started per year × €4 each = €5,600 / €10,400 / €16,000 per year
- Opportunity 2: "Amplify sense of achievement after workouts"
  - Derived from: Insight 3
  - Customer Value: 0.7 (nice-to-have)
  - Business Value: 0.6 (retention impact)
  - Effort: 1 (MINIMAL), size S: the scores are enough

**Step 7: Propose and Check Solutions** (draft tasks on their opportunity)
- Solution 1: "Guest mode with delayed signup"
  - On: Opportunity 1
  - Check: holds up (users prefer trying before committing), size M
  - Captures: 40 / 60 / 80 % → €2,240 / €6,240 / €12,800 per year
- Solution 2: "Interactive 3-step tutorial with skip option"
  - On: Opportunity 1, combinable with Solution 1
  - Check: unclear (users want it shorter, but nobody tested three steps), size S
  - Captures: 10 / 30 / 40 % → €560 / €3,120 / €6,400 per year
- Solution 3: "Celebration animation + shareable achievement"
  - On: Opportunity 2
  - Check: holds up (users like recognition), size XS

**Step 8: Decide, Build, Look Back**
- Opportunity 2: build Solution 3 first, a quick win
- Opportunity 1: build Solution 1; it captures most of the value and its evidence is stronger. Solution 2 is not picked and stays for "Later". Measure: sign-up completion, before 35 %, goal 48 %
- After go-live: Solution 1 works as specified (its task is verified). Three months later completion is at 44 %: the problem is not solved, so Opportunity 1 stays open and Solution 2, left for later, is the next candidate
- Realized value: (44 % − 35 %) × 20,000 × €4 = €7,200 per year against an estimated €6,240, a ratio of 1.15

### Example 2: B2B SaaS Onboarding

**Context**: Enterprise project management software.

**Journey Stages**: Awareness → Evaluation → Purchase → Onboarding → Team Adoption → Expansion

**Key Interactions (Onboarding stage):**
- "Admin receives welcome email"
- "Admin creates first project"
- "Admin invites team members"
- "Team members receive invitations"
- "Team members complete setup"
- "Team begins using core features"

**Touchpoints:**
- Email, Web App, In-App Support, Sales Call

**Insights:**
- Insight: "Admins unclear how to structure projects for team" (sentiment: -1.1)
- Insight: "Team members ignore invitation emails" (sentiment: -0.8)
- Insight: "No guidance on best practices during setup" (sentiment: -0.9)

**Opportunities:**
- "Admins cannot tell how to structure projects" (Value: 0.85, Effort: 3)
- "Invited team members do not join" (Value: 0.7, Effort: 1)
- "Setup gives no guidance on good practice" (Value: 0.75, Effort: 2)

**Solutions** (draft tasks, one or more per opportunity, each checked before the decision):
- "Pre-built project templates by industry" (holds up, size M)
- "Personalized invitation emails with admin message" (holds up, size XS)
- "Interactive setup wizard with tips" (unclear, size M)

### Example 3: Handling Feature Requests with "5 Whys"

**User Request**: "I need an AI assistant in the app"

**5 Whys Analysis:**
```
Why do you need an AI assistant?
→ "To get help faster"

Why is getting help fast important?
→ "I waste time searching documentation"

Why is documentation search difficult?
→ "I can't find answers to specific questions"

Why can't you find answers?
→ "Documentation is organized by features, not by my workflow"

Why is workflow-based organization better?
→ "I don't know feature names, I just know what I'm trying to do"
```

**Insight (Real Need)**: "Users struggle finding information because documentation is feature-centric, not task-centric"

**Opportunity**: "Improve discoverability of help content based on user intent"

**Solution Options:**
1. AI chatbot for conversational help (original request)
2. Task-based documentation reorganization
3. Contextual help tips based on current screen
4. Improved search with natural language queries
5. Video tutorials showing workflows

**Check of each option** (two of the five; compared with each other and with doing nothing):

| Question | Option 3 (contextual tips) | Option 1 (AI chatbot) |
|---|---|---|
| What gets better, what stays unsolved? | Help appears where people get stuck. Questions across several screens stay open | People can ask in their own words. The help texts behind it stay feature-centric |
| Cost to build and run? | Small, no running cost | Large, plus a cost per question |
| What could make it fail, cheapest way to find out? | Tips are ignored. Try it on one screen for a week | Wrong answers. Answer 20 real questions by hand first |
| Can we take it back? | Yes, screen by screen | Yes, but users will miss it |
| **Advice** | Build it | Not now |

**Decision**: a person chooses Option 3 (contextual tips): it addresses the root cause (workflow-based help) at a small cost
- AI chatbot may still be valuable, but not as MVP solution
