# ORBIT 777 — Shared Agent Operating Contract (Antigravity × ChatGPT / Codex)

## Active Source of Truth
- **Active Project Root**: `/Users/tnfa1177/Documents/Codex/Orbit/files-pasted-by-the-user-agisci/outputs/orbit-777`
- **Live Local URL**: `http://127.0.0.1:5777/` (managed permanently by LaunchAgent `~/Library/LaunchAgents/local.orbit.777.plist`)
- **Live Persistent Data File**: `/Users/tnfa1177/Documents/Codex/Orbit/files-pasted-by-the-user-agisci/outputs/orbit-777/data/workspace.json`
- **GitHub Repository (Private)**: `https://github.com/aideficente8-pixel/ORBIT777.git` (branch `main`; do **NOT** push to or reuse the old `orbit-black-agnello-snello` repository).

## Hard Rules (Must Follow)
1. **Never use or modify the old ORBIT** (`orbit-black-agnello-snello`, port `5178`, or legacy MCP server `orbit`).
2. **Never write to `~/Library/Application Support/Orbit/shared-workspace-v1/workspace.json`** (it is read-only for Resource Hub bookmarks only).
3. **Never create duplicate project copies, duplicate repositories, or unauthorized new projects.**
4. **Never expose database files or credentials publicly.** The bridge token lives strictly outside the repo at `~/.config/orbit777/bridge.env` (mode `0600`) and all endpoints bind to loopback `127.0.0.1:5777`.
5. **Never raw-overwrite `data/workspace.json`** directly — always use the `orbit777` MCP tools (`orbit777_create_task`, `orbit777_update_task`, `orbit777_add_ai_handoff`, `orbit777_add_studio_entry`, `orbit777_update_project`) so atomic writes, revision increments, and rolling backups in `data/backups/` are preserved.

## Shared MCP Server (`orbit777`)
Both **ChatGPT / Codex** (`~/.codex/config.toml`) and **Antigravity** (`~/.gemini/config/mcp_config.json`) share the same stdio MCP server:
- Command: `/Users/tnfa1177/.local/crashscope-node/current/bin/node`
- Args: `["/Users/tnfa1177/Documents/Codex/Orbit/files-pasted-by-the-user-agisci/outputs/orbit-777/server/orbit777-mcp.mjs"]`
- HTTP MCP endpoint (Bearer-authenticated, loopback only): `http://127.0.0.1:5777/api/orbit-777/mcp`
- OpenAPI 3.1 schema (ChatGPT Actions): `http://127.0.0.1:5777/api/chatgpt/openapi.json`

## Multi-Agent Coordination Protocol (GitHub + MCP)
- **Code sync**: All agents work against the single private repository `https://github.com/aideficente8-pixel/ORBIT777.git` and the single local folder `orbit-777` (never create duplicate clones). ChatGPT Web should push changes to a feature branch/PR or coordinate before pushing; local agents (`Antigravity` / `Codex`) pull before editing and push clean commits to `main`.
- **Database & secrets protection**: Never commit `data/workspace.json`, `data/backups/`, `data/chatgpt-staging.json`, `public/uploads/`, or `.env*` (all enforced in `.gitignore`).
- **Live operational state**: Before starting a session on a project, call `orbit777_list_handoffs_and_notes` to read the latest handoff from the other agent.
- **Session close**: After completing significant work, call `orbit777_add_ai_handoff` with your agent name (`ChatGPT / Codex` or `Antigravity`) summarizing commits, files edited, tasks updated, and next steps.
