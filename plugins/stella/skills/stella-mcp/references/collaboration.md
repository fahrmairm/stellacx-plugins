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
Accepts `content`, `title`, `tags` (replaces the set), `add_tag_names` / `remove_tag_names` (keep the other tags), `pinned`, `archived`. Lookup by ID or case-insensitive title. Note results carry `tag_names`.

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

Note write tools (`create_note`, `update_note`, `append_to_note`, `replace_note_section`, `set_note_preamble_fields`, `split_note_section`, `journal`, `sync_category_pages`, `create_wiki_document`) return a compact result: the note's id, slug, title, `current_version`, `updated_at`, `body_size` (UTF-8 bytes) and `body_sha256`, not the body you just wrote. Pass `return_content=true` to also get `content`, or read it with `get_note` / `get_note_section`. `sync_category_pages` returns `before` / `after` only on a dry run (otherwise `before_size` / `after_size`).

---

## Wiki document pages (own credential)

Document pages (`kind=document`, e.g. a PRD or an agent's weekly report) belong to their owner. These tools act as the authenticated user: project members with write access, people and agent accounts alike, may create and import them; read-only credentials, non-members and the wiki agent are refused. An agent saves directly on pages it owns; on other pages agents (and non-owners while the project is in review mode) only suggest: their section edits become suggestions that an editor accepts or declines. Payloads carry `owner_kind` and, for an external agent, `owner_sponsor_email`. Knowledge pages stay the wiki agent's.

**get_wiki_page(project_key, slug_or_title, include_content?, heading_path?)** — page, outline, and with `heading_path` one section's body.

**replace_wiki_document_section(project_key, slug_or_title, heading_path, new_markdown, base_version, original_markdown?, change_summary?, allow_removals?)** — replace one section's body (or suggest it, see above); conflict-checked by `base_version`.

**create_wiki_document(project_key, title, parent_slug?, content?)** — new document page owned by you.

**upload_wiki_document_image(project_key, slug_or_title, upload_id?, image_base64?, filename?, alt?)** — store a PNG/JPEG/GIF/WebP (max 5 MB, no SVG) with a document page; allowed for anyone who may edit or suggest edits. Exactly one of `upload_id` (from `request_upload_url`, preferred) or `image_base64` (small images only; raw base64 needs `filename`). Returns `{id, page, slug, url, alt, markdown}`; put `markdown` (`![alt](url)`) into a section with `replace_wiki_document_section`.

## Project playbooks (wiki documents as skills)

A playbook is a how-to for recurring work (steps, what counts as good), written as a document page and linking knowledge pages with `[[Title]]`. Every agent run in the project sees its name and description and loads it when the work calls for it; MCP clients with the skills extension get it as `skill://stella/<KEY>/<name>/SKILL.md` (`skills/list`, `skills/get`). The page stays the place to edit it: each use pins the page's current version, and linked pages are references, never copies.

**get_playbooks(project_key, include_disabled?)** *(read)* — playbooks with `uri`, source `document`, pinned `version` and `references`; `error` when the page was archived.

**register_playbook(project_key, document, name, description?, enabled?)** *(write)* — make a document page a playbook (`name`: lowercase, digits, hyphens) or update one; `description` says when to use it. Project members with write access only.

To propose a playbook change from a verified experiment, suggest the section edit on the playbook's page (`replace_wiki_document_section`) and name the experiment task's slug in `change_summary`: the page owner adopts it or not.

---

## Comments

Comments are threaded and scoped to any project entity via Django's content type system.

Name the target with `app_label` and `model` (lowercase, as `get_goals` / `get_tasks` return them) plus **either** its numeric `object_id` **or** its project-scoped `slug` (e.g. `STE-87`), never both. A slug is only looked up on that model in this project, never across models; an unknown slug is refused and nothing is created.

**list_comments(project_key, app_label, model, object_id? | slug?, include_deleted?, since?, mark_read?)**
Returns nested comment tree plus the target's `object_id`, `slug` and `read_at`. `since` (ISO 8601) returns only what was written after it: new top-level comments with their new replies, and an older comment marked `is_context: true` when it only got new replies; pass the previous `read_at` to re-check a task at a checkpoint. On a task it moves your credential's read marker to the comments it returned and adds `unread_comments` (`count`, `ids`, `authors`, `latest_at`): the task's checkpoint tools refuse once while it is not empty. `mark_read=false` leaves the marker alone (for background watchers). Examples: `list_comments(project_key="STE", app_label="insights", model="insight", object_id=42)`, `list_comments(project_key="STE", app_label="goals", model="goal", slug="STE-87")`

**create_comment()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| project_key | No | str | Project key; left out, it is the slug's prefix or the `object_id` target's own project |
| app_label | Yes | str | Django app label (e.g., "insights") |
| model | Yes | str | Model name (e.g., "Insight") |
| body | Yes | str | Comment body (max 10000 chars) |
| object_id | One of object_id / slug | int | Target object ID |
| slug | One of object_id / slug | str | Target's project-scoped slug (e.g. a goal `STE-87`), resolved on `app_label.model` only |
| parent_id | No | int | Parent comment ID (for replies) |
| agent_email | No | str | Agent email (author). If supplied, it must match the authenticated MCP user; scheduled/background agents that do not know that identity should omit it and let MCP attribute the comment. |

**update_comment(comment_id, body, project_key, agent_email?)**

**delete_comment(comment_id, project_key, agent_email?)**
Soft-deletes the comment.

---

## Alerts (event webhooks)

Be woken by a signed HTTPS POST (plus a bell row) when an event happens, instead of polling.

**create_alert(project_key, event_type, webhook_url, slug?, scope?, signing_scheme?, secret?, source_tags?, source_category?, follow_up_due?)**: `event_type` is `task_online`, `agent_run_failed`, `input_request_opened` or `source_created` (a source was created or uploaded in the project; project-wide, no `slug`/`scope`; narrow it with `source_tags` (any of them) and/or `source_category`; each event carries `source_slug`, `title`, `project_key`, `creator`, `media_type`, `category`, `tags`, `url` and an `event_id` that is stable per source); `slug` (a task's) limits it to one task, `scope="mine"` to tasks you own or watch (including ones created later; use it for noisy `agent_run_failed`). `follow_up_due=true` (`task_online` only) fires only for go-lives with a follow-up due: the task has an experiment block, another task's experiment names it as `source_task`, or you watch it (`watch_task` a task whose go-live needs something from you, `unwatch_task` when done); events carry `follow_up_reasons`. `list_alerts` shows each alert's `scope` and `volume` (`posts_last_24h`, `posts_last_7d`, `events_last_7d`). `webhook_url` must be public `https`. `signing_scheme` is `stella` (default: `X-Stella-Signature`, lowercase hex HMAC-SHA256 over `"<X-Stella-Timestamp>\n<sha256 hex of the raw body>"`), `github` (`X-Hub-Signature-256`), `standard_webhooks` (`webhook-id`/`webhook-timestamp`/`webhook-signature`, secret `whsec_...`) `bearer` (`Authorization: Bearer <secret>`) or `stripe` (`Stella-Signature: t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>">`). Pass `secret` to reuse the one your receiver already holds, so every alert to one URL shares it; otherwise the response carries a generated `secret` once. Drop duplicates by `X-Stella-Event-Id`. The body's `events` list can hold several events (batched within a few minutes, capped per day).

**list_alerts(project_key)**: your alerts with their last delivery (status, last status code, and for a refused POST `last_response`: body excerpt and headers such as `WWW-Authenticate`) and, for `source_created`, `source_filters`. Never the secret.

**get_alert_delivery_summary(project_key, alert_id?, days=7)**: per alert of yours (deleted ones included) over the window, deliveries and events by outcome (`sent`, `failed`, `dropped`, `paused`, `pending`, `retried`), `status_codes`, `success_rate` and `last_failure` with the receiver's `response`. `task_online_coverage` lists each Online event of the project with `delivered`, `pending` or a missed reason (`failed`, `no_live_alert`, `not_delivered`), or `filtered` (skipped by `follow_up_due`, not missed); each row carries `follow_up_reasons`, so read past days before turning `follow_up_due` on. Use it for a missed-events guardrail.

**test_fire_alert(project_key, alert_id)**: one signed test POST now; returns what the webhook answered. For `source_created` the test event carries `sample`, a placeholder event of the real shape.

**delete_alert(project_key, alert_id)**: stops the alert.

---

## Artifacts (team sharing)

One-page HTML documents shared with the project team inside Stella. Members sign in to view;
each artifact has entity permissions, versions, anchored comment threads (with live presence)
and view analytics. Artifacts in a workspace's shared (core) project are visible workspace-wide.
Use this instead of claude.ai sharing when the user wants to share with their team via Stella.

Stella runs artifacts in a sandbox. A version is **one HTML document** (`html_content`), **a Markdown document**
(`markdown_content`, see below) or **a page with its files** (`files`, or a `.zip` via `upload_id`): with several files, `index.html` (or `entry_path`) is the entry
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

**Markdown** (a weekly report, a write-up): pass it as `markdown_content` instead of converting it to HTML.
Stella renders it into a styled page (headings, tables, fenced code, footnotes, links) and keeps the Markdown as
`source.md` of the version, so republish with `artifact_id` and new `markdown_content` to update it. A `.md`
file also works as the entry of `files` (`entry_path`, or the only `.md` file when there is no HTML page;
relative images resolve against the other files) and as a `.md` upload. Raw HTML in the Markdown is sanitized
like wiki Markdown: `<script>`, `<iframe>`, `style` and `on*` attributes are removed.

`publish_artifact` rejects pages that reference missing files (or files missing from the bundle), React components without a page, and module
imports without an import map, with a message saying what to fix. `warnings` in the result list resources the
sandbox will block.

**publish_artifact()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| project_key | Yes | str | Project key |
| title | Yes | str | Artifact title |
| html_content | One of | str | Complete self-contained HTML document (max 5 MB) |
| markdown_content | One of | str | A Markdown document, rendered into a styled page; the source is kept as `source.md` |
| files | One of | list[dict] | Several files: `[{"path": "index.html", "content": "…"}, {"path": "img/a.png", "content": "<base64>", "encoding": "base64"}]` |
| upload_id | One of | str | From `request_upload_url`: a large HTML file, a `.md` file or a `.zip` of the files |
| entry_path | No | str | Entry page of a multi-file artifact (default `index.html`, or the only HTML file, or the only `.md` file); a `.md` entry is rendered into `index.html` next to it |
| artifact_id | No | int | Publish a new version of this artifact (same URL, comments kept) |
| access | No | str | New artifacts only: `inherit` (default), `owner_only`, `group_edit`, `everyone_edit`, `private` |
| share_with_emails | No | list[str] | Grant read access to these organization members |
| description | No | str | Short description |
| note | No | str | Version note ("what changed") |

Returns: `{ artifact_id, slug, title, url, version, access, ... }`. Give the user `url` (sign-in required).

**list_artifacts(project_key, search?, include_archived?)**, **get_artifact(project_key, artifact_id, include_html?, version?, file_path?, offset?, limit?)**
Metadata, versions, view stats and open comment count. `include_html=true` returns the HTML (the entry page of a
multi-file version). Multi-file versions also list `entry_path` and `files` (path, size, content type). `file_path`
returns that one file (`index.html` for a single page) in parts: pass `next_offset` as `offset` until it is null.

#### From a Claude design to a task

A clickable prototype keeps the behaviour that pictures lose. Comments belong in Claude while you design and in Stella
once it is proposed; nothing syncs them.

1. **Collect the files**: every page of the design **and `support.js`**. Claude Design pages (`.dc.html`) load
   `./support.js`, a runtime of about 230 KB that is not listed among the design's own files. Without it the page stays
   empty. Name the start page `index.html`, or pass `entry_path`. Demo data only, no secrets.
2. **Write the screens while you build**: `[{"page": "/ideas/", "state": "compact", "steps": [{"action": "click",
   "target": "Compact"}]}]`. The start page has `"steps": []`.
3. **Publish**: zip the files, `request_upload_url`, POST the zip to it, `publish_artifact(upload_id=…)`. Do not pass a
   large runtime inline in `files`: all of it would go through the model. It must not be `private`.
4. **Attach**: `attach_task_prototype(slug, artifact_id, screens)`. It starts as proposed; a person approves it on the task
   page. A draft task works too.
5. **Change it**: `publish_artifact(artifact_id=…)`, then attach again with the new list. The approved version stays the
   target until the new one is approved.

If the chat cannot reach Stella to upload the zip: export the design as HTML in Claude, upload it on the Artifacts page,
and attach it by its id.

**get_artifact_comments(project_key, artifact_id, include_resolved?)**
Threads with the quoted text each comment is anchored to, so you can address feedback and republish. In a clickable
prototype `way` says what to click and type from the start page to reach the comment's screen (passwords masked), `screen`
names that screen when the prototype's task lists it, and `anchor.heading` is the heading the element stands under. Go
there before you change anything: the same button often sits on several screens. `way` is null on older comments and when
`anchor.no_way` says why (`too_long`, `left_out`, `unknown`).

**resolve_artifact_comment(project_key, artifact_id, thread_id, resolved?, reply?)** — Resolve/reopen a thread, optionally replying.

**set_artifact_access(project_key, artifact_id, access?, share_with_emails?)** — Change the preset and add read grants (needs permission to manage the artifact).

**set_artifact_pinned(project_key, artifact_id, pinned)** — Pin or unpin the artifact as a tab in the project's sidebar (needs the right to change it; not for an archived artifact or one of the workspace shared area). Artifact payloads carry `pinned`.

**create_artifact_public_link(project_key, artifact_id, expires_in_days?)** / **revoke_artifact_public_link(project_key, artifact_id)**
Optional unauthenticated `/s/<token>/` link (default expiry 30 days). Only when the user explicitly wants a public link.

---

## Dashboards

A project dashboard is created from a template, the same way as "New dashboard" in the web UI, and can be
pinned as a tab. Any project member may do it.

**list_dashboard_templates(project_key)**
Templates this project can start from: `name` (pass to `create_dashboard`), `title`, `bindings`
(`key`, `label`, `type`, `required`), `existing_dashboard_id` when the project already has one from it, and
`sections` (`title`, `description`, `dashlets` with `type`, `name`, `title?`, `metric_key?`): what a dashboard
from it shows, without creating one. Metric cards stay empty while the bound source has no data.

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
