<!-- stella-skill-file: scope=mcp:write -->
# Check scripts: a custom check without a model

A coding task's custom check after deploy (`results.verification`, only when an acceptance criterion can only be read in production) is woken daily, after each production deploy and at window end (`references/lifecycle.md`). Each wake is a full agent run, although most custom checks are one request and a comparison. A **check script** does that part instead: the local helper runs it in a sandbox before the model starts, and when its answer settles the wake, the run ends with no model call (STE-2781).

## First: does the criterion need production?

Prove a criterion as early as you can (STE-7548, ADR 0005):

| Order | Proof | Use it when |
|---|---|---|
| 1 | Before the merge | a test, a simulated clock or a staged run can prove it. The default; it needs no custom check. |
| 2 | One-time probe | only the live system can show it, but one run of a check script can. |
| 3 | Window | time or real background load is itself what is tested. Hours where possible. |

A new check without `proof` is refused. It is `{"mode": "probe", "why_not_before_merge": "..."}`, or `{"mode": "window", "why_not_before_merge": "...", "why_window": "..."}`. Say what a test, a simulated clock and a staged run would each miss, and for a window why one run of a script is not enough. Reviewers read it at the plan review and the merge gate. A check stored before this rule only gets a warning.

## When to add one

Add one when the reading is **deterministic and scriptable**: an HTTP status, a field in an API answer, a tool that accepts a parameter, a count from Stella's MCP tools, a number from a public endpoint. Skip it when the reading needs judgment (reading logs for "anything odd", comparing screenshots, qualitative feedback), and skip it when the primary metric and every guardrail are bound metrics (`metric_slug`): Stella already reads those itself.

A script never decides an outcome on its own: Stella applies the block's rules to its reading, and anything it cannot settle goes to the agent.

## Where it lives

- A file under **`.stella/checks/`** in the task's repository, **executable** (`chmod +x`, with a shebang), **committed in the task's own pull request** next to the change it checks.
- The helper runs the file as committed at the **live commit** (the merge sha that is Online): an uncommitted, modified or untracked file is refused. Only a reviewed, merged pull request can change what runs; Stella stores only the path.
- A check in mode `probe` is a check script and is refused without one. Name the script in the `results.verification` block **before the window opens**, together with the rest of the custom check:
  `"check": {"script": ".stella/checks/<name>", "timeout_seconds": 120}` (`timeout_seconds` 1 to 600, the default 120). The path must be relative, under `.stella/checks/`, without `.` or `..` parts. While the phase is `verifying`, `update_task` keeps the stored `check`, so the verifying agent cannot change its own check mid-window; a person can change it.
- The example `.stella/checks/mcp_tool_accepts.py` in Stella's own repository asks Stella's MCP server whether a tool accepts a parameter. Copy it and change its two constants for a check of that kind.

## The contract: one JSON object on stdout

Exit with code 0 and print exactly one JSON object:

```json
{"status": "pass", "reading": {"values": {"primary": 1, "guardrails": {"error_rate": 0.002}},
                               "measured_at": "2026-12-05T09:00:00+00:00", "source": "GET /health"},
 "kill": {"verdict": "refuted", "reason": "..."}, "note": "one line for the run and the agent"}
```

- `status`: `pass` (the custom check holds), `fail` (it does not) or `escalate` (the script cannot tell: let the agent look).
- `reading`: what `verification_record_reading` takes. `values` has at least one of `primary`, `guardrails` (`{id: value}`, the ids of the block's guardrails, if it has any; a guardrail is optional) or `diagnostics`; `measured_at` with a time zone; `source` saying where it was measured. Send a reading with every `pass` and `fail`, with `primary` as a number: without it the check is `not_measured`, a `pass` cannot verify the task, and after 3 such readings Stella stops the wakes and asks the owner (STE-7360).
- `kill` (optional, only with `fail`): the early-kill rule fired. `verdict` is `refuted` or `guardrail_breach`.
- `note` (optional): one line.

What Stella does with it:

| Script result | Wake | What happens |
|---|---|---|
| `pass` | daily / deploy | reading recorded, run ends |
| `pass` | window end, the window measured everything required and nothing failed | reading recorded, outcome `verified`, run ends |
| `pass` | window end, otherwise | reading recorded, the agent gets the open points |
| `fail`, no `kill` | daily / deploy | reading recorded, run ends (the next wake reads again) |
| `fail` + `kill` | any | reading recorded, outcome `reverting` with the kill's verdict, run ends |
| `fail`, no `kill` | window end | reading recorded, the agent decides |
| `escalate`, a crash, a non-zero exit, a timeout, output that is not this JSON, a refused reading or outcome | any | the agent takes over |

Only a `pass` that the readings of the window bear out can verify a task: the primary and every required guardrail (all but `"optional": true` and release health) have a number, no guardrail is broken and the undo line is not crossed. So print every guardrail the script can read, and print `escalate` when it could not read one. What the agent leaves open is asked of a person. A product experiment's wake only records: its window end and a kill go to the agent.

## A one-time probe

When **one run** of the script can show the criterion (it causes or reads what it needs and answers within minutes), make the check a probe: add `"proof": {"mode": "probe"}` to the block. Use a window only when time or real background load is itself what is tested, and neither when a test before the merge can prove it.

- `check.script` is required, and there is no `window.length_days`. `window.length_hours` is optional: the deadline for the run, 1 hour by default.
- It runs once per shipped commit, when the change reaches the repository's done point. No daily wakes.
- `pass` with a number for the primary verifies the task (it closes once its standard check is settled). `fail` with a `kill` leads to a revert or a person's decision; `fail` without one wakes the agent to decide on a fix, a revert or a follow-up.
- `escalate`, a crash, a timeout, invalid output, or no helper able to run it by the deadline means **could not measure**: the owner is asked once and no agent takes over. So print `fail` only when the criterion was measured and missed, and `escalate` when the script could not tell.
- The script may cause what it measures only through Stella's tools with the run's own key, or public endpoints, and it cleans up after itself.

## The sandbox

The script runs on the helper of the task's local runtime (never on the Stella server), as `argv=[script]` with the checkout as its working folder:

- **Writes** only to its scratch folder, `TMPDIR`. The checkout is read-only, so a script cannot build, install packages or use a virtualenv: write it with the standard library of the machine's interpreter (`/usr/bin/python3` on macOS is 3.9), or as a shell script.
- **Network** is on (IP traffic): it may call Stella, the product or any public endpoint. Unix sockets are not (no Docker, no ssh-agent).
- **Reads** nothing in the deny lists: `~/.ssh`, `~/.aws`, `~/.claude`, `~/.codex`, `gh` and cloud credentials, the macOS Keychain.
- **Environment**: only `PATH`, `HOME`, `LANG`, `TMPDIR`, `UV_NO_CACHE`, `STELLA_URL`, `STELLA_PROJECT_KEY`, `STELLA_TASK_SLUG` and `STELLA_RUN_MCP_TOKEN`, the run's own MCP key (send it as `Authorization: Bearer …` to `$STELLA_URL/mcp`; it is revoked when the run ends). No API keys, no Claude or GitHub login.
- **Time**: at most `timeout_seconds`; the first 64 KB of stdout and the last 4 KB of stderr are kept.
- A machine without an OS sandbox (`sandbox-exec` on macOS, a working `bwrap` on Linux) never starts the script.

## The agent fallback

A one-time probe has no agent fallback (above). For every other check: whenever the script does not settle the wake (it escalates, fails, crashes, times out, is refused; or the runtime is a server or cloud runtime, or the helper is too old to run scripts), the agent is woken as before. Its prompt names the script and carries its output, fenced as data. It takes the reading itself, may run the script, and acts on the block as usual. So a check script is never the only way a custom check gets read: keep the block's instructions complete for the agent too.

## A data check (row counts per dataset)

For a change that loads data (its acceptance criterion is the row count in production), the script counts rows through a read-only endpoint or query and reports one guardrail per dataset slug, each registered with a `floor` (`{"id": "reach-annex-xvii", "floor": 110}`): `{"status": "pass", "reading": {"values": {"primary": 118, "guardrails": {"reach-annex-xvii": 118}}, "measured_at": "…", "source": "GET /api/reference-data/counts"}}`. Never put a credential in the script; use a public or read-only endpoint. When the script cannot run (`get_task` → `results.verification.check_summary.check_script.reasons`: a person's task, no repository connector), record the same reading with `verification_record_reading`. On a task that already closed Online, each reading is judged at once (`judged_now: true`): a pass verifies the custom check without reopening the task.
