# Collaboration: notes, wiki, comments, alerts, artifacts, shared artifacts

Tool reference for notes and the project wiki, comments and HTML artifacts. Part of the `stella-mcp` skill; start with its `SKILL.md`.

## Notes (Agent Vault)

Notes live in vaults: each Stella-run agent (one with an agent profile in the project) has a private vault per project, and the **project wiki** is the vault of the project's wiki agent. The vault tools below take `agent_email` to name the vault. Exception: `list_notes` without `agent_email` lists the project wiki, so any project member (people, external agents) can list it without knowing the wiki agent; `search_wiki` and `get_wiki_page` read it without an email too. External agents and people have no vault of their own.

**create_note()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| project_key | Yes | str | Project key |
| agent_email | Yes | str | Agent email |
| title | Yes | str | Note title |
| content | Yes | str | Note content |
| tags | No | list[str] | Tag names |
| parent_title | No | str | Parent note title (hierarchical) |
| pinned | No | bool | Pin the note |

**update_note(project_key, agent_email, note_id_or_title, ...)**
Accepts `content`, `title`, `tags`, `pinned`, `archived`. Lookup by ID or case-insensitive title.

**get_note(project_key, agent_email, note_id_or_title)**
Returns note with resolved wikilinks and backlinks.

**delete_note(project_key, agent_email, note_id_or_title)**

**list_notes(project_key, agent_email?, tag?, pinned?, archived?, parent_title?, limit?, offset?)** *(read)*
Without `agent_email`: the project wiki's pages. With it: that agent's vault. Returns: `{ scope: "wiki" | "vault", total, limit, offset, items: [...] }`, plus a `message` when the project has no wiki yet.

**search_notes(project_key, agent_email, query, search_type?)**
Search types: "keyword", "semantic", "hybrid" (default). Returns results with relevance `score`.

**get_backlinks(project_key, agent_email, note_title)**
Returns notes that reference the target via `[[wikilinks]]`.

**journal(project_key, agent_email, content, tags?)**
Appends timestamped entry to today's daily journal. Auto-creates daily page. Always tagged "worklog".

**append_to_note(project_key, agent_email, note_id_or_title, content)**
Appends content to existing note (fails if not found). `note_id_or_title` accepts an integer note id or a case-insensitive title.

---

## Wiki document pages (people, own credential)

Document pages (`kind=document`, e.g. a PRD) belong to people. These tools act as the authenticated user. Accounts with an `AgentProfile` in the project (and non-owners while the project is in review mode) cannot save directly: their section edits become suggestions that an editor accepts or declines, and agents cannot create documents.

**get_wiki_page(project_key, slug_or_title, include_content?, heading_path?)** — page, outline, and with `heading_path` one section's body.

**replace_wiki_document_section(project_key, slug_or_title, heading_path, new_markdown, base_version, original_markdown?, change_summary?, allow_removals?)** — replace one section's body (or suggest it, see above); conflict-checked by `base_version`.

**create_wiki_document(project_key, title, parent_slug?, content?)** — new document page owned by you.

**upload_wiki_document_image(project_key, slug_or_title, upload_id?, image_base64?, filename?, alt?)** — store a PNG/JPEG/GIF/WebP (max 5 MB, no SVG) with a document page; allowed for anyone who may edit or suggest edits. Exactly one of `upload_id` (from `request_upload_url`, preferred) or `image_base64` (small images only; raw base64 needs `filename`). Returns `{id, page, slug, url, alt, markdown}`; put `markdown` (`![alt](url)`) into a section with `replace_wiki_document_section`.

---

## Comments

Comments are threaded and scoped to any project entity via Django's content type system.

**list_comments(project_key, app_label, model, object_id, include_deleted?)**
Returns nested comment tree. Example: `list_comments(project_key="STE", app_label="insights", model="Insight", object_id=42)`

**create_comment()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| project_key | Yes | str | Project key |
| app_label | Yes | str | Django app label (e.g., "insights") |
| model | Yes | str | Model name (e.g., "Insight") |
| object_id | Yes | int | Target object ID |
| body | Yes | str | Comment body (max 10000 chars) |
| parent_id | No | int | Parent comment ID (for replies) |
| agent_email | No | str | Agent email (author). If supplied, it must match the authenticated MCP user; scheduled/background agents that do not know that identity should omit it and let MCP attribute the comment. |

**update_comment(comment_id, body, project_key, agent_email?)**

**delete_comment(comment_id, project_key, agent_email?)**
Soft-deletes the comment.

---

## Alerts (event webhooks)

Be woken by a signed HTTPS POST (plus a bell row) when an event happens, instead of polling.

**create_alert(project_key, event_type, webhook_url, slug?, scope?, signing_scheme?, secret?, source_tags?, source_category?)**: `event_type` is `task_online`, `agent_run_failed`, `input_request_opened` or `source_created` (a source was created or uploaded in the project; project-wide, no `slug`/`scope`; narrow it with `source_tags` (any of them) and/or `source_category`; each event carries `source_slug`, `title`, `project_key`, `creator`, `media_type`, `category`, `tags`, `url` and an `event_id` that is stable per source); `slug` (a task's) limits it to one task, `scope="mine"` to tasks you own or watch (including ones created later; use it for noisy `agent_run_failed`). `list_alerts` shows each alert's `scope` and `volume` (`posts_last_24h`, `posts_last_7d`, `events_last_7d`). `webhook_url` must be public `https`. `signing_scheme` is `stella` (default: `X-Stella-Signature`, lowercase hex HMAC-SHA256 over `"<X-Stella-Timestamp>\n<sha256 hex of the raw body>"`), `github` (`X-Hub-Signature-256`), `standard_webhooks` (`webhook-id`/`webhook-timestamp`/`webhook-signature`, secret `whsec_...`) `bearer` (`Authorization: Bearer <secret>`) or `stripe` (`Stella-Signature: t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>">`). Pass `secret` to reuse the one your receiver already holds, so every alert to one URL shares it; otherwise the response carries a generated `secret` once. Drop duplicates by `X-Stella-Event-Id`. The body's `events` list can hold several events (batched within a few minutes, capped per day).

**list_alerts(project_key)**: your alerts with their last delivery (status, last status code, and for a refused POST `last_response`: body excerpt and headers such as `WWW-Authenticate`) and, for `source_created`, `source_filters`. Never the secret.

**get_alert_delivery_summary(project_key, alert_id?, days=7)**: per alert of yours (deleted ones included) over the window, deliveries and events by outcome (`sent`, `failed`, `dropped`, `paused`, `pending`, `retried`), `status_codes`, `success_rate` and `last_failure` with the receiver's `response`. `task_online_coverage` lists each Online event of the project with `delivered`, `pending` or a missed reason (`failed`, `no_live_alert`, `not_delivered`): use it for a missed-events guardrail.

**test_fire_alert(project_key, alert_id)**: one signed test POST now; returns what the webhook answered. For `source_created` the test event carries `sample`, a placeholder event of the real shape.

**delete_alert(project_key, alert_id)**: stops the alert.

---

## Artifacts (team sharing)

One-page HTML documents shared with the project team inside Stella. Members sign in to view;
each artifact has entity permissions, versions, anchored comment threads (with live presence)
and view analytics. Artifacts in a workspace's shared (core) project are visible workspace-wide.
Use this instead of claude.ai sharing when the user wants to share with their team via Stella.

Stella runs artifacts in a sandbox. A version is **one HTML document** (`html_content`) or **a page with its
files** (`files`, or a `.zip` via `upload_id`): with several files, `index.html` (or `entry_path`) is the entry
page and relative paths, module imports, CSS `url()` and `fetch("data.json")` of the artifact's own files work
as written (max 200 files, 5 MB each, 20 MB in total). Network requests to anything else are blocked. Rules:

- a complete document (`<!doctype html><html>…`), never a bare React/JSX component. Wrap React code in a
  page with `<script type="importmap">` pointing at pinned esm.sh URLs (e.g. `"react":
  "https://esm.sh/react@18.3.1"`, `"react-dom/client": "https://esm.sh/react-dom@18.3.1/client"`) and mount it
  in `<script type="module">`, or use UMD builds plus Babel standalone;
- with `html_content` no separate files: inline `<script>`/`<style>`, images as `data:` URIs or https URLs.
  With several files, use `files` (small text sets; binary files as base64) or a zip upload instead;
- libraries from cdnjs, jsdelivr, unpkg, esm.sh or the Tailwind CDN, fonts from Google Fonts;
- all data embedded in the page or shipped as files of the artifact (other fetch/XHR/WebSocket targets are blocked).

`publish_artifact` rejects pages that reference missing files (or files missing from the bundle), React components without a page, and module
imports without an import map, with a message saying what to fix. `warnings` in the result list resources the
sandbox will block.

**publish_artifact()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| project_key | Yes | str | Project key |
| title | Yes | str | Artifact title |
| html_content | One of | str | Complete self-contained HTML document (max 5 MB) |
| files | One of | list[dict] | Several files: `[{"path": "index.html", "content": "…"}, {"path": "img/a.png", "content": "<base64>", "encoding": "base64"}]` |
| upload_id | One of | str | From `request_upload_url`: a large HTML file or a `.zip` of the files |
| entry_path | No | str | Entry page of a multi-file artifact (default `index.html`, or the only HTML file) |
| artifact_id | No | int | Publish a new version of this artifact (same URL, comments kept) |
| access | No | str | New artifacts only: `inherit` (default), `owner_only`, `group_edit`, `everyone_edit`, `private` |
| share_with_emails | No | list[str] | Grant read access to these organization members |
| description | No | str | Short description |
| note | No | str | Version note ("what changed") |

Returns: `{ artifact_id, slug, title, url, version, access, ... }`. Give the user `url` (sign-in required).

**list_artifacts(project_key, search?, include_archived?)**, **get_artifact(project_key, artifact_id, include_html?, version?)**
Metadata, versions, view stats and open comment count. `include_html=true` returns the HTML (the entry page of a
multi-file version). Multi-file versions also list `entry_path` and `files` (path, size, content type).

**get_artifact_comments(project_key, artifact_id, include_resolved?)**
Threads with the quoted text each comment is anchored to, so you can address feedback and republish.

**resolve_artifact_comment(project_key, artifact_id, thread_id, resolved?, reply?)** — Resolve/reopen a thread, optionally replying.

**set_artifact_access(project_key, artifact_id, access?, share_with_emails?)** — Change the preset and add read grants (needs permission to manage the artifact).

**create_artifact_public_link(project_key, artifact_id, expires_in_days?)** / **revoke_artifact_public_link(project_key, artifact_id)**
Optional unauthenticated `/s/<token>/` link (default expiry 30 days). Only when the user explicitly wants a public link.

---

## Dashboards

A project dashboard is created from a template, the same way as "New dashboard" in the web UI, and can be
pinned as a tab. Any project member may do it.

**list_dashboard_templates(project_key)**
Templates this project can start from: `name` (pass to `create_dashboard`), `title`, `bindings`
(`key`, `label`, `type`, `required`) and `existing_dashboard_id` when the project already has one from it.

**create_dashboard(project_key, template, title?, pin_as_tab?, bindings?)**
Idempotent per project and template: when the project already has a dashboard from this template (made over
MCP or in the web UI), that one is returned with `created: false` and its title is kept. `pin_as_tab=true`
pins it as a tab, also an existing one (never unpins). `title` defaults to the template's title. `bindings`
maps a binding key to an object id (`{"source": 12}`); a binding with one candidate is filled in automatically.
Returns the dashboard as in `get_dashboards` plus `created`.

**get_dashboards(project_key)**
`dashboards`: `id`, `board_name`, `title`, `template` (template name or null), `pinned` (shown as a tab),
`workspace_shared` (a core-project dashboard shared with this project: read-only here) and `url` (opens in
the dashboard's project).

**update_dashboard(project_key, dashboard_id, pinned?, title?)**
Pins/unpins the tab and/or renames the dashboard; returns `changed`. Only dashboards of this project.

Example rollout of a template: `create_dashboard(project_key="STE", template="competitor_watch", pin_as_tab=true)`.

---

## Shared Artifacts (public links)

Legacy flow for public, unauthenticated share links (e.g. social media). Creates an artifact plus
a public link in one call. Prefer `publish_artifact` for team sharing.

**create_shared_artifact()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| project_key | Yes | str | Project key |
| title | Yes | str | Board title |
| html_content | Yes | str | HTML content |
| expires_at | No | str | ISO datetime for link expiration |
| metadata | No | dict | Metadata key-value pairs |

Returns: `{ board_id, board_name, artifact_id, title, url, share_url, token, expires_at }`

**get_shared_artifacts(project_key, include_inactive?)**
Returns list with: board_id, title, share_url, token, access_count, last_accessed_at, is_active, is_expired, metadata

**update_shared_artifact(project_key, board_id, title?, html_content?, is_active?, expires_at?, metadata?)**
`html_content` publishes a new artifact version and refreshes the link snapshot.
