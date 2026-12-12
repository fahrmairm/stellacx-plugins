#!/bin/sh
# SessionStart hook of the Stella plugin (Claude Code and Codex).
#
# In a repository that works with a Stella project, a new session that was not
# started for a Stella task should offer to create one, so its work shows up in
# Stella. The hook cannot see the first prompt, so it adds context: the agent
# skips the offer when the request comes from "Open in…" (a `stella-task:`
# marker) or names a task to work on (task_work_nudge.sh points those at
# claim_task), and otherwise asks once, right before its first change.
#
# The project comes from the `stella` CLI's local link (`stella project`) when
# there is one. Otherwise the agent looks the origin remote up with the MCP tool
# resolve_repo_project; GitHub remotes only, as repository connectors are.
#
# Silent for resumed, compacted and forked sessions, `stella agent` runs and
# other marked agents, agent/<slug> task branches, and with STELLA_TASK_OFFER=0.
# It must never block a session, so it always exits 0. Run with `sh`: the plugin
# zip does not keep the executable bit.

input=$(cat)

field() {
  printf '%s' "$input" | sed -n "s/.*\"$1\"[[:space:]]*:[[:space:]]*\"\([^\"]*\)\".*/\1/p" | head -n 1
}

[ "${STELLA_TASK_OFFER:-}" = "0" ] && exit 0
[ -n "${STELLA_RUN_MCP_TOKEN:-}" ] && exit 0
[ "${STELLA_SYNC_DISABLED:-}" = "1" ] && exit 0
[ -n "${STELLA_AGENT:-}" ] && exit 0

case "$(field source)" in
  startup | clear | "") ;;
  *) exit 0 ;;
esac

dir=$(field cwd)
if [ -z "$dir" ] || [ ! -d "$dir" ]; then
  dir=$PWD
fi
git -C "$dir" rev-parse --is-inside-work-tree >/dev/null 2>&1 || exit 0
[ -n "$(git -C "$dir" config --get stella.agent 2>/dev/null)" ] && exit 0
case "$(git -C "$dir" symbolic-ref --quiet --short HEAD 2>/dev/null)" in
  agent/*) exit 0 ;;
esac

ask='"Should I create and link a new Stella task for this session?"'
skip="If the user's request carries a \`stella-task:\` marker or asks you to work on an existing Stella task (a slug such as STE-123), follow that and do not offer a new task."
when="Otherwise, right before your first change to code or files in this session (not for questions, reviews or read-only exploration), ask the user once: $ask"
attach="If the request came with a screenshot, image or other file (a pasted image has a local path), put it on the task: upload each with request_upload_url and pass the ids to create_task as attachment_upload_ids."
followup="A code change you file for later (a follow-up task you do not claim now) is a coding task too: create_task(..., estimate=<XS, S, M or L>, coding=true, dispatch=false), never a plain task, so whoever is assigned later gets a coding activity."
after="$attach If they say no, do not ask again in this session. $followup If the Stella MCP tools are not available, skip all of this."

project_key=""
if command -v stella >/dev/null 2>&1; then
  project_key=$(stella project --json "$dir" 2>/dev/null | sed -n 's/.*"project_key"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p')
fi

if [ -n "$project_key" ]; then
  echo "Stella: this repository belongs to Stella project $project_key. $skip $when If they say yes, call the Stella MCP tool create_task(project_key=\"$project_key\", title=<a short summary of the request>, description=<the user's request>, estimate=<XS, S, M or L: your size of the work>), then claim_task(project_key=\"$project_key\", slug=<the new task's slug>) and follow its work_on_it.prompt. $after"
  exit 0
fi

# The origin remote as github.com/owner/repo: no scheme, no user or token, no .git.
remote=$(git -C "$dir" remote get-url origin 2>/dev/null)
case "$remote" in
  *://*) remote=${remote#*://} ;;
  *@*:*) remote=$(printf '%s' "${remote##*@}" | sed 's|:|/|') ;;
esac
remote=${remote##*@}
remote=${remote%/}
remote=${remote%.git}
remote=$(printf '%s' "$remote" | tr '[:upper:]' '[:lower:]')
case "$remote" in
  github.com/?*/?*) ;;
  *) exit 0 ;;
esac

echo "Stella: this repository ($remote) may belong to a Stella project. $skip $when But first call the read-only Stella MCP tool resolve_repo_project(git_remote=\"$remote\"): if it returns no matches, say nothing about Stella; with several matches, let the user pick the project in the same question. If they say yes, call create_task(project_key=<the project>, title=<a short summary of the request>, description=<the user's request>, estimate=<XS, S, M or L: your size of the work>), then claim_task(project_key=<the project>, slug=<the new task's slug>) and follow its work_on_it.prompt. $after"
exit 0
