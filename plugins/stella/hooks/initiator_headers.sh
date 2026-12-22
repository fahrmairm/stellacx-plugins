#!/bin/sh
# headersHelper of the Stella plugin's MCP server (STE-6331).
#
# Declares who starts the session's MCP calls: an interactive session (a person
# types the prompts) sends `X-Stella-Initiated-By: user_message` and its session
# id; a headless one (`claude -p`, the Agent SDK: CLAUDE_CODE_ENTRYPOINT sdk-*,
# or no entrypoint at all) sends nothing, so its calls stay "unknown". Stella stores
# the value for analytics only, never for permissions.
#
# The value is per session, not per call: a /loop or scheduled prompt inside an
# interactive session is tagged user_message too.
#
# Claude Code runs it once per connection and reads one JSON object of headers
# from stdout. It must never break the connection, so it always prints valid
# JSON and exits 0. Run with `sh`: the plugin zip does not keep the executable bit.

entrypoint=${CLAUDE_CODE_ENTRYPOINT:-}
case "$entrypoint" in
  "" | sdk*) printf '{}\n'; exit 0 ;;
esac

session=${CLAUDE_CODE_SESSION_ID:-}
case "$session" in
  "" | *[!A-Za-z0-9._:-]*) session="" ;;
esac
if [ -n "$session" ] && [ ${#session} -le 128 ]; then
  printf '{"X-Stella-Initiated-By": "user_message", "X-Stella-Session-Id": "%s"}\n' "$session"
else
  printf '{"X-Stella-Initiated-By": "user_message"}\n'
fi
exit 0
