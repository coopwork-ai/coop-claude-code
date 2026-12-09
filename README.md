# Coop for Claude Code

A small [Claude Code](https://docs.claude.com/en/docs/claude-code) plugin that connects your sessions to your team's office in [Coop](https://coopwork.ai), so several people can work on the same codebase, each with their own Claude, without stepping on each other.

What it does, using only Claude Code hooks:

- **Presence.** Your teammates see which repo and branch your Claude is working on, live.
- **Clash warnings.** When your Claude edits a file someone else's Claude touched recently, or pushes to the same repo, Coop tells your Claude right after the edit, so it can stop and check before going further.
- **Team channel.** `/coop:decir <message>` posts to the team channel from your terminal.

It never blocks Claude: if there is no network or no code configured, every hook exits silently.

## Install

```
/plugin marketplace add https://github.com/coopwork-ai/coop-claude-code
/plugin install coop@coop
/coop:conectar coop-your-code
```

Get your personal `coop-…` code from your project in Coop (**Connect → Claude Code**). `/coop:conectar` writes it to `.claude/coop.json` in the repo root and adds that file to `.gitignore`, because it is a personal key.

You can also set it per machine with the `COOP_CODIGO` environment variable.

## What is sent

Each hook sends a small JSON event to `https://coopwork.ai/plugin/evento`:

| Hook | Sent |
|---|---|
| SessionStart / SessionEnd | session id, repo folder name, branch |
| UserPromptSubmit | the prompt (first 2,000 characters), so the team board shows what each session is doing |
| PostToolUse on Edit/Write | the edited file path, relative to the repo |
| PostToolUse on Bash | the command, only for `git commit` / `git push`; otherwise just a heartbeat |
| Stop | that the turn ended |

No file contents are sent. The whole client is one file: [`coop/scripts/coop.mjs`](coop/scripts/coop.mjs).

## Coop with other AIs

This plugin is the Claude Code side. Teammates using Claude, ChatGPT, Cursor, VS Code or Gemini CLI connect to the same project through Coop's remote MCP server: see [coopwork.ai](https://coopwork.ai).

## Self-hosting

Coop itself is open source (AGPL-3.0): [github.com/coopwork-ai/coop](https://github.com/coopwork-ai/coop). Run your own server with Docker, then point this plugin at it with `export COOP_SERVIDOR=<your url>` before starting `claude`.

## License

MIT
