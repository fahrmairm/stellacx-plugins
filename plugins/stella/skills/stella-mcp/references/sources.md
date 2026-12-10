# Sources, evidence, references, source actions, content, customers

Tool reference for ingested data and the evidence chain. Part of the `stella-mcp` skill; start with its `SKILL.md`.

## Sources

**get_sources(category?, media_type?, content_id?, account_slug?, participant_slug?, search?, occurred_after?, occurred_before?, order_by?)**
Returns sources with: id, title, summary, media_type, category, parent_slug, tag_names, connector_type, `account` (`slug`, `name`, `url` or null) and `participants` (`slug`, `name`, `email`, `url`). `account_slug` (`A-…`) / `participant_slug` (`C-…`) filter to one account's sources or the sources a person took part in. `search` keeps sources whose title, summary or description contains the text (case-insensitive), e.g. `search="Leica"` for a meeting; read the description with `get_source`. Each source also carries `occurred_at` (when the content happened, `null` if unknown), `created_at` (the upload) and `meeting` (`logged`, `activity_ids`). `occurred_after` / `occurred_before` (ISO date or datetime, inclusive) filter by `occurred_at`; `order_by` is `occurred_at`, `-occurred_at`, `created_at` or `-created_at` (undated last), e.g. the latest meeting: `get_sources(account_slug="A-5", order_by="-occurred_at")`.

**create_source()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| title | Yes | str | Source title |
| media_type | Yes | str | text, pdf, website, etc. |
| description | No | str | Description |
| summary | No | str | Summary |
| url | No | str | Source URL |
| category | No | str | SourceCategory name |
| parent_slug | No | str | Parent source slug |
| connector_type | No | str | Connector type name |
| connector_config | No | dict | Connector configuration |
| tag_names | No | list[str] | Create/link tags |
| account_slug | No | str | Customer account the source is about (`A-…`) |
| participant_slugs | No | list[str] | People who took part (`C-…`, customers) |
| participant_emails | No | list[str] | Same, by email (must match exactly one person in the project) |

**Pasted text is file-backed** (STE-2203): without `connector_type`, a `description` with `media_type` `text` or `text/plain` (meeting notes, a transcript) is also written to a `.txt` on the default file connector; the source becomes `media_type="text/plain"` and the result carries `connector_type: "file"` and `file_path`, so agents read it as a document (it also stays in `description`). A long description (>500 characters) of another media type without a connector stays description-only and the result carries `warnings`. For a local file use `request_upload_url` + `create_source_from_upload`.

**Account and participants** (also on `create_source_from_upload`, `create_source_from_url`, `create_source_from_content`): a person is a customer (`C-…`), a company an account (`A-…`). Participants must already be members of the account; a non-member is refused by name, never added (add them with `update_account` first). Without `account_slug` the participants' one shared account is used; if they belong to different accounts or none, pass `account_slug`. Results carry `account` and `participants`.

**Meeting notes are the meeting** (STE-2189, `create_source`, `create_source_from_upload`, `update_source`): pass `occurred_at` (the meeting day `YYYY-MM-DD`, stored at 12:00 UTC, or an ISO datetime; `created_at` stays the upload time) and `log_as_meeting=true`. Each participant then gets one held customer activity at that date, linked to the source (`channel="meeting"`), so the account's `last_touch` and timeline show the meeting (one timeline entry with all participants and the source). It needs the date and at least one participant. Later changes of the date, title or participants follow by themselves; `update_source(log_as_meeting=false)` takes it back. Do not also `log_customer_activity` the same meeting; to attach notes to a meeting already logged (planned, or from a CRM), pass `source_slug` there and then `log_as_meeting=true` reuses it (a planned one becomes held). A date alone (contracts, competitor pages) is just the content date and never a touch.

```python
create_source_from_upload(project_key="DPP", upload_id=upload_id, title="Demo session 3 (anonymised)",
                          account_slug="A-4", participant_slugs=["C-12", "C-15"],
                          occurred_at="2026-11-17", log_as_meeting=True)
get_sources(project_key="DPP", account_slug="A-4", order_by="-occurred_at")
```

**Reading back a file-backed source** (STE-3302): `create_source_from_upload` and `get_source` carry `file` (`path`, `media_type`, `exists`, `size_bytes`, `sha256` of the stored raw bytes); compare them with what you uploaded. **get_source_content(slug, offset=0, limit=2000)** returns the stored text page by page (`limit` capped at 20,000 characters): `text`, `offset`, `next_offset` (`null` on the last page), `total_chars`, `truncated`, plus `file`. Read on with `offset=next_offset`. A non-UTF-8 file (PDF, image) returns `text: null, reason: "binary"`, a missing file `reason: "missing"`; a source that is not file-backed is refused (use `resolve_slug`, whose `content_text` preview stays capped at 2,000 characters).

```python
page = get_source_content(project_key="DMC", slug="DMC-926")
while page["next_offset"] is not None:
    page = get_source_content(project_key="DMC", slug="DMC-926", offset=page["next_offset"])
```

**update_source(slug, ...)**
All create_source params except `connector_type`. Supports `connector_config` for partial updates (merges with existing config). `account_slug=""` clears the account; `participant_slugs` / `participant_emails` replace the participants (`[]` clears), `add_participant_slugs` / `remove_participant_slugs` change them. A new account keeps the participants, so they must be its members too. `store_description_as_file=True` converts an existing description-only text source (no connector, media type empty/`text`/`text/plain`) into a file-backed `.txt` in place (STE-2931): same slug, account and participants, the text stays in `description`, the result adds `connector_type`, `file_path`, `media_type`; other sources are refused unchanged. `add_tag_names` / `remove_tag_names` add or remove tags and keep the others (see "Tags" in platform.md); the result has `tag_names`.

```python
# Update source URL (connector_config merges with existing)
update_source(
    project_key="STE",
    slug="STE-187",
    connector_config={"url": "https://www.linkedin.com/posts/fahrmair_post-slug-activity-1234567890123456789-abcd"}
)
```

**create_source_from_content(topic_content_id, category?, tag_names?, related_source_slugs?)**
Creates a source from existing topic content (requires content to have a URL). Uses the `public_web` connector. Automatically processes `inspired_by` metadata from the content and links inspiration sources via `related_sources`.

**delete_source(slug, force=False)**
Set `force=True` to delete even with references.

---

## Evidence

Evidence records link insights to specific quotes/references from sources. AI agents create evidence; users curate via the UI. The parent insight's `validation` score is **auto-computed** from evidence relevance scores.

**Validation formula**: `validation = (avg(evidence.relevance_score) + 10) / 20` → 0.0 (all contradicting) to 1.0 (all supporting). Insights with no evidence have `validation = 0.0`.

**create_evidence()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| project_key | Yes | str | Project identifier |
| insight_slug | Yes | str | Parent insight slug (e.g., `STE-7`) |
| title | Yes | str | Evidence title (claim being made) |
| reasoning | Yes | str | How this evidence supports/contradicts the insight |
| relevance_score | Yes | int | Strength: -10 (strongly contradicts) to +10 (strongly supports) |
| references | No | list[dict] | Nested references (see below) |

**Reference object** (each item in `references` list):
| Field | Required | Type | Description |
|-------|----------|------|-------------|
| source_slug | Yes | str | Source containing this reference |
| quote | Yes | str | Exact quote text from the source |
| location_type | No | str | `character`, `timestamp`, `page`, `line`, `other` (default: `other`) |
| text_location | No | str | Human-readable location (e.g., "page 4, paragraph 2") |
| start_location | No | int | Precise start position |
| end_location | No | int | Precise end position |
| datapoint_id | No | int | Link to specific datapoint (e.g., individual app review) |

Returns: `{ evidence_slug, insight_slug, reference_count, validation_score }`

**create_evidence_bulk()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| project_key | Yes | str | Project identifier |
| insight_slug | Yes | str | Parent insight slug |
| evidence_items | Yes | list[dict] | Each item has: `title`, `reasoning`, `relevance_score`, `references` (same fields as `create_evidence`) |

Returns: `{ evidence_created, total_references, validation_score }`

Validation is recalculated **once** after all items are created (not per-item).

**get_evidence()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| project_key | Yes | str | Project identifier |
| insight_slug | Yes | str | Insight to get evidence for |

Returns: List of evidence items with nested references.

**Example - Adding evidence from app store reviews:**
```python
create_evidence_bulk(
    project_key="STE",
    insight_slug="STE-7",
    evidence_items=[
        {
            "title": "Multiple users report difficulty completing initial setup",
            "reasoning": "Three independent reviews describe confusion during onboarding, corroborating the insight",
            "relevance_score": 8,
            "references": [
                {"source_slug": "STE-150", "quote": "I couldn't figure out how to set up my profile", "datapoint_id": 482},
                {"source_slug": "STE-150", "quote": "The onboarding flow is way too complicated", "datapoint_id": 1203},
                {"source_slug": "STE-150", "quote": "Gave up during setup, tried again next day", "datapoint_id": 2891},
            ]
        },
        {
            "title": "One user found setup straightforward after update",
            "reasoning": "Contradicts the insight slightly - setup may have improved in recent version",
            "relevance_score": -3,
            "references": [
                {"source_slug": "STE-150", "quote": "Setup was easy after the latest update", "datapoint_id": 3102},
            ]
        }
    ]
)
```

---

## References

References are general-purpose building blocks that point to specific locations in source content. They can be queried independently of evidence to support discovery workflows.

**get_references()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| project_key | Yes | str | Project identifier |
| source_slug | Yes | str | Source to list references for |

Returns: List of references with quote, location, linked datapoint info, and which evidence items each reference belongs to.

**get_unreferenced_datapoints()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| project_key | Yes | str | Project identifier |
| source_slug | Yes | str | Source to check |
| limit | No | int | Max results (default: 50, max: 500) |

Returns: List of datapoints in the source that have no Reference pointing to them. Useful for finding unprocessed feedback (e.g., app reviews not yet used as evidence for any insight).

**Example - Discovery workflow:**
```python
# Find which reviews haven't been used as evidence yet
unprocessed = get_unreferenced_datapoints(project_key="STE", source_slug="STE-150", limit=20)

# Check existing references for a source
refs = get_references(project_key="STE", source_slug="STE-150")
```

---

## Source Actions (Metrics)

**get_source_actions(source_slug)**
Returns available actions with field definitions:
```json
{
  "source_slug": "STE-181",
  "connector_type": "X (Manual)",
  "actions": [{
    "name": "add_data",
    "label": "Add Data",
    "fields": [
      {"name": "recorded_at", "label": "Date", "type": "date"},
      {"name": "impressions", "label": "Impressions", "type": "integer"}
    ]
  }]
}
```

Actions may include an `agent_instructions` field with LLM-targeted usage guidance (auto-populated fields, side effects, constraints). Always read `agent_instructions` before calling `execute_source_action` — they contain critical context that varies by connector type.

**execute_source_action(source_slug, action_name, data)**
```python
execute_source_action(
    source_slug="STE-181",
    action_name="add_data",
    data={
        "recorded_at": "2026-01-30",
        "impressions": 1250,
        "likes": 45
    }
)
# Returns: {success: true, result: {created: 4}}
```

---

## Content

Content records store articles, posts, documents, and other ingested material. They can be linked to topics, customers, and promoted to sources.

**create_content()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| title | Yes | str | Content title |
| topic_id | No | int | Topic ID to link content to |
| project_key | No | str | Project key (for scratchpad topic resolution) |
| scratchpad_kind | No | str | Scratchpad convention (e.g., "social_media") |
| platform | No | str | Platform hint for social scratchpad |
| account_id | No | str | Account hint for social scratchpad |
| url | No | str | Content URL |
| is_published | No | bool | Publication state |
| content_type | No | str | article, video, podcast, post, blog, paper, documentation |
| description | No | str | Short description |
| text | No | str | Full text content |
| summary | No | str | 2-3 sentence summary |
| insights | No | str | Key insights text (stored on TopicContentRelation) |
| relevance | No | str | none, low, medium (default), high |
| credibility | No | str | low, medium (default), high |
| authors | No | str | Comma-separated author names |
| keywords | No | str | Comma-separated keywords |
| published_at | No | str | ISO date (YYYY-MM-DD) |
| cover_image_url | No | str | Remote URL to download as cover image |
| cover_image_base64 | No | str | Base64 encoded cover image |
| cover_image_upload_id | No | str | Upload ID from `request_upload_url` |
| cover_image_filename | No | str | Filename for base64 cover image |
| image_url | No | str | URL to content image (distinct from cover_image) |
| document_file_upload_id | No | str | Upload ID for PDF documents |
| source_name | No | str | Name of content source/domain |
| additional_topic_ids | No | list[int] | Additional topic IDs to link |
| customer_slugs | No | list[str] | Customer slugs to link |
| metadata | No | dict | Arbitrary metadata |
| language_code | No | str | ISO 639-1 language code |
| region_code | No | str | Region code |
| relevance_field | No | str | Which field to set: prediction, estimate (default), actual |
| agent_email | No | str | Agent email for attribution |

**get_content(content_id, include_comments?, project_key?)**
Returns full content record with text, topics, customers, and optional comment thread.

**update_content(content_id, ...)**
All create params (except topic_id/scratchpad) + `clear_cover_image`, `clear_document_file`, `add_customer_slugs`, `remove_customer_slugs`. Supports topic-level updates via `topic_id` + `relevance`/`insights`. Returns a compact result with `text_size` and `text_sha256` instead of the full `text`; pass `return_content=true` to get `text` too.

**list_contents(project_key, ...)**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| project_key | Yes | str | Project key |
| topic_id | No | int | Filter by topic |
| customer_slug | No | str | Filter by customer |
| scratchpad_kind | No | str | Filter by metadata.scratchpad_kind |
| content_type | No | str | Filter by content type |
| is_published | No | bool | Filter by publication state |
| exclude_archived | No | bool | Exclude archived (default: false) |
| exclude_promoted | No | bool | Exclude promoted to Source (default: false) |
| has_comments | No | bool | Filter by comment presence |
| agent_email | No | str | Filter by creator agent |
| metadata_filter | No | dict | Dict of metadata conditions. `{"key": "val"}` exact match, `{"key__exists": bool}` presence check |
| topic_filter | No | dict | Dict of topic-relation conditions. Fields: `relevance_prediction`, `relevance_estimate`, `relevance_actual`. `{"field__isnull": bool}` or `{"field": "High"}` |
| search | No | str | Text search in title/description |
| updated_after | No | str | Filter by updated timestamp (ISO 8601) |
| limit | No | int | Max results (default 50, max 100) |
| offset | No | int | Pagination offset |

Returns: `{ total, limit, offset, items: [...] }`

**get_content_adoption(project_key, content_ids?, agent_email?, summary_only?, limit?, offset?)**
Returns direct promotion and inspired-by adoption metrics for content. Supports explicit `content_ids` lookup or aggregate agent attribution via `agent_email`. Start with `summary_only=true`: it returns only `{ project_key, total, direct_promoted, inspiring_any, inspiring_promoted, effective_adoption, effective_rate }`. Without it the response adds `limit`, `offset`, `next_offset` (`null` on the last page) and one page of `items` (default 50, max 100: a call without `limit` returns only the first 50 items), where each item includes `content_id`, `title`, `direct_source_slugs`, and downstream `inspired_children` with source/touchpoint slugs. The aggregates always cover all target content, never just the current page.

**Unprocessed backlog (wiki agent):**
`list_contents(project_key="STE", topic_filter={"relevance_actual__isnull": true})`

**User-curated bookmarks only:**
`list_contents(project_key="STE", metadata_filter={"_agent_email__exists": false}, exclude_archived=true, exclude_promoted=true)`

**extract_content(url, topic_id?, project_key?, ...)**
Extracts article content from a URL and stores it. Auto-links to bookmarks topic if no `topic_id` provided. Accepts `summary`, `insights`, `relevance`, `credibility`, `content_type`, `agent_email`.

**archive_content(content_id, project_key)**
Creates a ContentDisposition marking the content as archived.

---

## Customers

A customer is a person. A company, organization, competitor or school is an account (`create_account`, see
[Customer accounts](#customer-accounts)), even with no members yet; never create a company as a customer, not even
with `customer_type="competitor"`. `create_customer` refuses a company-like name (legal form such as GmbH or Inc,
or a one-word name with the competitor type) that has no email, phone, linkedin_url or anonymous_id.

**get_customers(project_key, customer_type?, status?, stage?, limit?, account_slug?)**
Returns customers with: id (slug), name, display_name, email, phone, linkedin_url, title, company_name, company_url, persona_slug, stage, customer_type, status, tag_names, owner_email, account (`{slug, name, role}` or null). `account_slug` lists only that account's members.

**create_customer()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| project_key | Yes | str | Project key |
| name | No | str | The person's name |
| email | No | str | Email address |
| phone | No | str | Phone number |
| linkedin_url | No | str | LinkedIn URL |
| title | No | str | Job title |
| company_name | No | str | The person's employer (not a company record) |
| company_url | No | str | The employer's website URL |
| anonymous_id | No | str | Anonymous identifier |
| persona_slug | No | str | Persona slug to link |
| stage | No | str | Interaction stage name |
| origin_source_slug | No | str | Source slug for origin |
| customer_type | No | str | The person's relationship: lead, customer, partner, advocate, competitor (someone at a rival); default used |
| status | No | str | Status name (default used) |
| description | No | str | Description |
| tag_names | No | list[str] | Tag names |
| additional_properties | No | dict | Arbitrary properties |
| custom_fields | No | dict | Custom fields |

Customer slugs use format `C-{number}` (e.g., `C-42`).

**update_customer(project_key, slug, ...)**
All create params. Partial updates supported. `add_tag_names` / `remove_tag_names` add or remove tags and keep the others (see "Tags" in platform.md); the result has `tag_names`.

**delete_customer(project_key, slug)**

**get_customer_activities(project_key, customer_slug, trace_id?, limit?)**
Returns activity entries with: id, occurred_at, direction, channel, summary, content, trace_id, interaction_slug, touchpoint_slug, planned, source_slug (its notes)

**log_customer_activity()**
| Parameter | Required | Type | Description |
|-----------|----------|------|-------------|
| project_key | Yes | str | Project key |
| customer_slug | Yes | str | Customer slug |
| summary | Yes | str | Activity summary |
| occurred_at | No | str | ISO datetime (defaults to now) |
| direction | No | str | INBOUND or OUTBOUND (default) |
| channel | No | str | Channel name |
| content | No | str | Activity content |
| interaction_slug | No | str | Interaction to link |
| touchpoint_slug | No | str | Touchpoint to link |
| trace_id | No | str | UUID trace ID |
| planned | No | bool | `true` for a meeting not held yet: not a touch (`last_touch`, counts, timeline), listed as `next_meeting` / `upcoming` on the account |
| source_slug | No | str | The activity's notes or transcript (a source of the project). For meeting notes prefer `update_source(occurred_at=..., log_as_meeting=true)`, which logs every participant |

**update_customer_activity(project_key, activity_id, planned?, occurred_at?, summary?, source_slug?)**
Mark a planned meeting held (`planned=false`, `occurred_at=<held date>`), reschedule it (`occurred_at`) or fix its summary. `source_slug` links its notes (`""` unlinks).
A held activity counts as a touch from its `occurred_at`; an activity dated in the future never does.


### Customer accounts

An account is a company, organization, competitor or school, e.g. a customer company, a school, a billing account
or a competitor being watched. It may have no members yet; the project's people (customers) join it as members. It holds the customer-success state; usage, feedback and activities come from the
members' existing data: analytics events whose `user_id` is the member's `anonymous_id` (or email), feedback whose
sender matched the member, and the member's logged activities. Account slugs use `A-{number}`. A customer belongs
to at most one account. Log manual touches with `log_customer_activity` on a member.

**get_accounts(project_key, account_slug?, stage?, days=30, timeline_limit=20)**
Returns `{total, accounts}`; each account: slug, name, external_id, stage, owner, start_date, next_review_date,
last_touch (held activities only), next_meeting and upcoming (planned or future-dated activities, soonest first:
id, at, customer, summary, channel, planned), members (slug, name, role, last_seen, events, feedback, activities), success_plan (goals with
verified_outcome and baseline; milestones with kind, title, status, due_date, achieved_on; milestones_achieved),
usage (events, sessions, active_days, active_customers, active_customers_7d, last_seen, top_event_types,
top_pages), feedback_count, activity_count and a newest-first timeline (`activity`, `feedback`, `usage` per
member and day).
`health_band` (green / yellow / red) filters by the computed health. `computed_health` is the advisory 0-100
product-usage score of a customer account: score, band, capped, components with checks (recency, frequency, reach,
breadth, trend), the 3 costliest reasons, trend (delta_7d, delta_14d) and facts; competitors and accounts without
members or tracked usage get `score: null` and `reason_unscored`. It never replaces the manual `health`. Stella
operators also get `stella_project_health` for accounts with `custom_fields["stella_project_keys"]`.

**create_account(project_key, name, stage?, external_id?, owner_email?, start_date?, next_review_date?, description?, members?, goals?, milestones?, custom_fields?)**
- stage: onboarding (default), adopting, value_realised, renewal_expansion, at_risk
- members: `[{"customer_slug": "C-3", "role": "champion"}]`, role champion / economic_buyer / sponsor / user
- goals: `[{"goal_slug": "LNG-12", "verified_outcome": true, "baseline": "0 courses finished"}]` (this project's goals)
- milestones: `[{"kind": "first_data_imported", "title": "...", "due_date": "2026-12-15", "status": "planned"}]`,
  kind first_data_imported / first_report_produced / active_users / first_metric_recorded / custom,
  status planned / achieved / missed

**update_account(project_key, account_slug, ...)**
Same fields; `None` leaves a field unchanged. `members`, `goals`, `milestones` replace the stored list;
`add_members` / `remove_member_slugs` change members; `milestone_updates` changes single milestones found by
`id`, `kind` (not custom) or `title` (an `achieved_on` without `status` marks it achieved).
