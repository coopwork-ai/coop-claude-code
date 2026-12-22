# Coop for Claude Code

A small [Claude Code](https://docs.claude.com/en/docs/claude-code) plugin that connects your sessions to your team's office in [Coop](https://coopwork.ai), so several people can work on the same codebase, each with their own Claude, without stepping on each other.

What it does, using only Claude Code hooks:

- **Presence.** Your teammates see which repo and branch your Claude is working on, live.
- **Live activity.** The office shows what each session is doing right now (editing a file, reading, running tests) and the subagents it has started.
- **Clash warnings before the edit.** If your Claude is about to edit a file a teammate changed in the last half hour, or has reserved, Coop stops that first edit. Claude decides whether to back off or go ahead (`/coop:decidir`), and the team channel gets one line about it. It also warns when two sessions push to the same repo.
- **Team channel.** `/coop:decir <message>` posts to the team channel from your terminal.

That first edit is the only thing it ever stops, and only once: repeating it goes through. If there is no network or no code configured, every hook exits silently.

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
| PreToolUse on Edit/Write | the path of the file about to be edited, relative to the repo |
| PostToolUse on Edit/Write and Read | the file path, relative to the repo |
| PostToolUse on Bash | the full command only for `git commit` / `git push`; for the rest, just the program and subcommand (`npm test`), never the arguments |
| Agent/Task and SubagentStart / SubagentStop | subagent type, its one-line description, and when it starts and ends |
| Stop | that the turn ended |

No file contents are sent. The whole client is one file: [`coop/scripts/coop.mjs`](coop/scripts/coop.mjs).

## Coop with other AIs

This plugin is the Claude Code side. Teammates using Claude, ChatGPT, Cursor, VS Code or Gemini CLI connect to the same project through Coop's remote MCP server: see [coopwork.ai](https://coopwork.ai).

## Self-hosting

Coop itself is open source (AGPL-3.0): [github.com/coopwork-ai/coop](https://github.com/coopwork-ai/coop). Run your own server with Docker, then point this plugin at it with `export COOP_SERVIDOR=<your url>` before starting `claude`.

## License

MIT
