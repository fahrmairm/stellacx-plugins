<!-- stella-skill-file: scope=mcp:admin -->
# Administration (Full access, mcp:admin)

Tools for organization and workspace administration and survey setup. They need a connection authorized with **Full access** (`mcp:admin`). Part of the `stella-mcp` skill; start with its `SKILL.md`.

## Organization and workspace administration

These tools need an OAuth sign-in for "All projects"; changes need `mcp:admin`. Rules: `docs/development/mcp.scoped-access.md`.

- **get_organizations(include_sandbox?)** → `{ organizations: [{ id, name, is_owner, owner_email, workspace_ids, workspaces: [{ id, name, project_count, is_empty }], ... }] }`
- **get_organization_members(organization_id?)** → `{ members: [{ email, name, is_owner, teams }], pending_invitations }`
- **invite_organization_member(email, organization_id?, project_keys?, is_agent?)** — organization owner; `is_agent=true` invites an external AI agent with you as its sponsor
- **issue_agent_mcp_key(project_key, agent_email, access="write"|"read", lifetime_days=90, name?)** → `{ key_id, key, key_prefix, project_key, access_scopes, expires_at, mcp_url }` — the agent's sponsor or an org admin; a project-bound MCP key that acts as the agent (header `Authorization: Bearer <key>`), so it can connect without a browser sign-in. `key` is returned once. **revoke_agent_mcp_key(project_key, key_id)**
- **create_signup_invitation(email)** → `{ id, email, status, expires_at, signup_url }` — superusers; the invitee signs up and owns a new organization. Also **get_signup_invitations(status?)**, **revoke_signup_invitation(invitation_id)**
- **get_workspaces(organization_id?)** → `{ workspaces: [{ id, name, shared_area, project_count, is_empty, projects: [{ key, owner_email, is_shared_area, default_permissions, default_team }] }] }`
- **create_workspace(name, organization_id?, description?, shared_area=true, shared_area_name?)** — organization owner; the shared area is "Workspace shared" in the UI
- **update_workspace(workspace_id, name?, description?, shared_area_project_key?)** — `""` turns sharing off
- **set_project_owner(project_key, owner_email, organization_id?)**; `create_project` also takes `owner_email`
- **get_teams(organization_id?)**, **create_team(name, organization_id?, description?, member_emails?)**, **update_team_members(team_id, add_emails?, remove_emails?)**
- **set_default_entity_permissions(project_key, preset, team_id?)** / **set_entity_permissions(project_key, slug, preset, team_id?)** — presets `inherit`, `owner_only`, `group_edit`, `everyone_edit`, `private`
- **move_entity(project_key, slug, target_project_key?)** → `{ old_slug, slug, project_key, moved_slugs, summary }` — no target moves the item to the workspace's shared area

---

## Feedback widget surveys

**create_survey(project_key, title, description?, status="active", widget_config?, allowed_origins?)** (admin)
Creates a `feedback_widget` survey; its connector, source and default questions are set up automatically. `widget_config` keys: `position` (right/left), `button_text`, `thank_you_message`, `color_primary`, `color_bg`, `capture_screenshot`, `capture_dom_snapshot`. `allowed_origins` are bare origins (`https://app.example.com`, no path) or `"*"`; empty blocks all browser submissions.

**update_survey(project_key, survey_id, title?, description?, status?, widget_config?, allowed_origins?)** (admin)
`widget_config` merges into the current config; `allowed_origins` replaces the list. Host pages pick up changes within ~5 min, no snippet change.

**issue_survey_widget_key(project_key, survey_id, name)** (admin)
Returns `api_key` (plaintext, shown once) and the ready `embed_snippet` (`<script src="…/api/v1/surveys/widget.js?key=…" async>`). Warns if the survey has no allowed origins.

## Questionnaires and survey rounds

**create_survey(..., survey_type="link")** creates a questionnaire answered through personal links instead of a widget.

**configure_survey_questionnaire(project_key, survey_id, template?, questions?)** (admin)
`template`: `scale` ({"min": 1, "max": 5, "labels": {...}}), `areas` ([{key, label}]), `thresholds` ([{level, label, below, scope: item|area|"", create_task}]; the lowest matching `below` wins, e.g. below 3 = action needed, below 4 = improvement potential), `contact_roles` (member roles to pick the survey contact from). `questions` replaces the questions by `key`: [{key, label, type: rating|nps|text|choice, area, required, scale, choices}]. Keys stay stable; earlier submissions keep the version they answered.

**create_survey_round(project_key, survey_id, title, account_slugs?, contacts?, send=false)** (admin)
One personal link per customer account (or `account_slugs`) for its survey contact; `contacts` maps account slug to customer slug. `send=true` mails the links. Accounts without a contact stay `pending`.

**send_survey_round(project_key, round_id, remind=false, close=false)** (admin)
Mails pending links and opens the round, or reminds unanswered ones, or closes the round.

**get_survey_rounds(project_key, survey_id?, round_id?)**
Response status per account, area averages with threshold levels, NPS and follow-up tasks. A low-scoring response creates a task for the account owner when its threshold rule has `create_task`.
