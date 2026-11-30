# StellaCX plugin marketplace

A plugin marketplace with one plugin, **stella**, which connects your coding agent to
[StellaCX](https://stellacx.app): the Stella MCP server (sign-in via OAuth), the `stella-mcp` and
`verified-improvement-loop` skills, and a hook that points "work on STE-123" at `claim_task`.

## Codex / ChatGPT

Codex adds marketplaces only from Git repositories and local paths, which is why this repository exists.

```bash
codex plugin marketplace add fahrmairm/stellacx-plugins
codex plugin add stella@stellacx
```

The first Stella tool call opens Stella's OAuth consent page. To pick up a newer plugin later:

```bash
codex plugin marketplace upgrade stellacx
```

## Claude Code

Claude Code can use Stella's own marketplace URL directly, which also gets the plugin's update check:

```bash
claude plugin marketplace add https://stellacx.app/claude/marketplace.json
claude plugin install stella@stellacx
```

## How this repository is kept current

`plugins/stella/` is a mirror of the plugin archive that `https://stellacx.app/claude/marketplace.json`
publishes. The `sync` workflow runs every hour, checks the archive against the `sha256` in that catalog,
and commits when it changed (`plugins/stella.sha256` records the mirrored digest). Do not edit
`plugins/stella/` here: changes come from Stella's own repository and reach this one with the next deploy.
