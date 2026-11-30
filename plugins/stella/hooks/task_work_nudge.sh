#!/bin/sh
# UserPromptSubmit hook of the Stella plugin.
#
# When the prompt names a task slug (STE-123, DC3-91) together with a request to
# work on it (work on, implement, fix, pick up, open, start), add a line of
# context that points the agent at claim_task. Claiming returns the same workflow
# prompt as "Open in…" in Stella, so the branch and pull request get linked and
# the task is taken through review, merge and deploy. Any other prompt adds nothing.
#
# The hook reads the hook input (JSON) on stdin and matches on all of it; a
# false match only adds a conditional hint. It must never block the prompt, so it
# always exits 0. Run with `sh`: the plugin zip does not keep the executable bit.

input=$(cat)

slug_re='(^|[^A-Za-z0-9_-])[A-Za-z][A-Za-z0-9]{1,9}-[0-9]+([^A-Za-z0-9_-]|$)'
verb_re='(^|[^A-Za-z])(work(ing)?[[:space:]]+on|implement(ing)?|fix(ing)?|pick(ing)?[[:space:]]+up|open|start)([^A-Za-z]|$)'

if printf '%s' "$input" | grep -Eq "$slug_re" && printf '%s' "$input" | grep -Eiq "$verb_re"; then
  echo "If this prompt asks you to work on a Stella task (a slug such as STE-123), use the stella-mcp skill and call the Stella MCP tool claim_task(project_key, slug) before you change any code: it assigns the task to the user and returns work_on_it.prompt, the workflow to follow (branch, pull request, how to report it to Stella)."
fi
exit 0
