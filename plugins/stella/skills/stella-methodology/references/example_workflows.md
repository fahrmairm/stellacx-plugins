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
  - Effort: 2 (LOW)
- Opportunity 2: "Amplify sense of achievement after workouts"
  - Derived from: Insight 3
  - Customer Value: 0.7 (nice-to-have)
  - Business Value: 0.6 (retention impact)
  - Effort: 1 (MINIMAL)

**Step 7: Propose Solutions**
- Solution 1: "Guest mode with delayed signup"
  - Addresses: Opportunity 1
  - Desirability: 0.9 (users prefer trying before committing)
  - Viability: 0.8 (increases trial conversions)
  - Feasibility: 0.9 (straightforward implementation)
- Solution 2: "Interactive 3-step tutorial with skip option"
  - Addresses: Opportunity 1
  - Desirability: 0.8 (users want faster onboarding)
  - Viability: 0.7 (reduces drop-off)
  - Feasibility: 0.8 (redesign required)
- Solution 3: "Celebration animation + shareable achievement"
  - Addresses: Opportunity 2
  - Desirability: 0.8 (users like recognition)
  - Viability: 0.7 (social sharing = marketing)
  - Feasibility: 0.9 (simple animation)

**Step 8: Prioritize and Implement**
- Quick Win: Solution 3 (LOW effort, MEDIUM-HIGH value) → Ship first
- Next: Solution 1 or 2 (LOW effort, HIGH value) → Ship in following sprint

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
- "Provide onboarding templates and examples" (Value: 0.85, Effort: 3)
- "Improve invitation email engagement" (Value: 0.7, Effort: 1)
- "Add contextual help during setup" (Value: 0.75, Effort: 2)

**Solutions:**
- "Pre-built project templates by industry" (DVF: 0.87)
- "Personalized invitation emails with admin message" (DVF: 0.83)
- "Interactive setup wizard with tips" (DVF: 0.80)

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

**DVF Evaluation:**
- Option 1 (AI chatbot): Desirability: 0.8, Viability: 0.6 (cost), Feasibility: 0.5 (complex)
- Option 2 (Reorg docs): Desirability: 0.7, Viability: 0.9, Feasibility: 0.8
- Option 3 (Contextual tips): Desirability: 0.9, Viability: 0.8, Feasibility: 0.9
- Option 4 (Better search): Desirability: 0.8, Viability: 0.8, Feasibility: 0.7
- Option 5 (Video tutorials): Desirability: 0.9, Viability: 0.7, Feasibility: 0.6

**Decision**: Option 3 (Contextual tips) scores highest and addresses root cause (workflow-based help)
- AI chatbot may still be valuable, but not as MVP solution
