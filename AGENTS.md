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

## Shared MCP Servers (`orbit777` + `github`)
Both **ChatGPT / Codex** (`~/.codex/config.toml`) and **Antigravity** (`~/.gemini/config/mcp_config.json`) share the same local stdio MCP servers:
- **`orbit777`**:
  - Command: `/Users/tnfa1177/.local/crashscope-node/current/bin/node`
  - Args: `["/Users/tnfa1177/Documents/Codex/Orbit/files-pasted-by-the-user-agisci/outputs/orbit-777/server/orbit777-mcp.mjs"]`
  - HTTP MCP endpoint (Bearer-authenticated, loopback only): `http://127.0.0.1:5777/api/orbit-777/mcp`
  - OpenAPI 3.1 schema (ChatGPT Actions): `http://127.0.0.1:5777/api/chatgpt/openapi.json`
- **`github`** (`github/github-mcp-server` v2.4.2 native Darwin arm64):
  - Command: `/Users/tnfa1177/.local/bin/orbit777-github-mcp` (wraps `/Users/tnfa1177/.local/bin/github-mcp-server stdio`)
  - Auth: built-in GitHub OAuth PKCE browser login by default (in-memory only), or optional `GITHUB_PERSONAL_ACCESS_TOKEN` / `GITHUB_TOKEN` in `~/.config/orbit777/bridge.env` (mode `0600`, also shared with `server/github-stars.ts`).
- **`graphify`** (`Graphify-Labs/graphify` local v0.9.133 + hosted MCP):
  - Local CLI & skill (`/graphify`): `~/.local/bin/graphify` + skills installed in `~/.gemini/config/skills/graphify/SKILL.md` and `~/.codex/skills/graphify/SKILL.md`.
  - Rebuild live local AST graph (gitignored in `graphify-out/`): `npm run graphify:update` (or `npm run graphify:open` for interactive `graphify-out/graph.html`).
  - Hosted Graphify MCP (`graphify_graphify` / `graphify`): `aideficente8-pixel/ORBIT777` indexed and queryable.

## Local Multi-Agent Spatial Canvas (`AIAydin/Artemis`)
- Installed from source at `~/.local/share/artemis` (Node 22.14 + Corepack/pnpm) with launcher `~/.local/bin/orbit777-artemis` (`npm run artemis`).
- Use Artemis to run parallel agent sessions (Codex / Claude Code / Gemini CLI) in isolated Git worktrees targeting `/Users/tnfa1177/Documents/Codex/Orbit/files-pasted-by-the-user-agisci/outputs/orbit-777` with explicit human approval gates before merging.

## Visual diagram tools (use on request)
- **React Flow / XYFlow** (`https://github.com/xyflow/xyflow`, `https://reactflow.dev`): `@xyflow/react` is installed in this project. Use it for React node/edge interfaces in ORBIT777 when requested; consult `https://reactflow.dev/llms.txt` and current API docs before implementation. This is an SDK, not an MCP connection. Keep existing project data and cover behavior intact unless the requested change specifically replaces them.
- **React Flow UI Node Tooltip** (`https://reactflow.dev/ui/components/node-tooltip`): this is a shadcn/Tailwind registry component, not an MCP or standalone plugin. The current app does not have its registry prerequisites. On request, either set up those prerequisites deliberately or implement equivalent behavior with the installed `@xyflow/react` `NodeToolbar` and existing styling. Do not run the shadcn CLI blindly against the app.
- **tldraw** (`https://github.com/tldraw/tldraw`, `https://tldraw.dev`): use the connected tldraw ChatGPT/Codex plugin for on-demand interactive boards and diagrams; verify the plugin is available in the current session, and follow its board open/view instructions. A tldraw.com board is separate from the ORBIT777 frontend. For an embedded canvas in ORBIT777, use the `tldraw` React SDK only after a concrete feature request and check its current license and integration docs.
- **JSON Crack** (`https://github.com/AykutSarac/jsoncrack.com`, `https://jsoncrack.com`): `jsoncrack-react` is installed for local React visualization of JSON structures when requested; import its named `JSONCrack` export and stylesheet `jsoncrack-react/style.css`, and consult `https://jsoncrack.com/docs` for its current API. It is browser-only. Its web editor and VS Code extension are separate tools. Do not paste live `data/workspace.json`, credentials, or private project data into external websites.
- These capabilities are available on demand; installing an SDK does not mean it is already rendered in ORBIT777. Check package versions and the current plugin state before claiming an integration is active.

## Resource Diagram & 3-Table Standard (Always Apply)
Whenever any agent (`Antigravity` or `ChatGPT / Codex`) links, updates, or documents a Website, GitHub Repo, MCP Server, or Skill in ORBIT 777:
1. Always populate complete, actionable Italian metadata so the unified diagram's 3 connected detail cards (`DOVE & A COSA SERVE`, `USATO PER` nei Project / `COME & QUANDO USARLO` su GitHub & Website, `COMANDI PRONTI`) render with real value:
   - **Dove & a cosa serve**: real status (`IN USO` / `DA VALUTARE`), clear Italian description, direct clickable URL (`url`), and explicit `linkedSectionIds` (the exact folders/cards where it is used).
   - **Card 02 — `USATO PER` (nei Project) vs `COME & QUANDO USARLO` (su GitHub / Website)**:
     - Quando la risorsa è collegata dentro un **Project** (`entryType === 'project'`), Card 02 mostra **`USATO PER:`** e deve spiegare concretamente **come è stata usata nel progetto** (file, componenti, flusso reale), **non** istruzioni generiche su come/quando usarla.
     - La guida `COME & QUANDO USARLO (1 · 2 · 3)` (`Quando usarlo`, `Processo`, `Output`) appartiene alla sezione **GitHub / Website** (Resource Hub).
   - **Comandi pronti**: concrete copy-and-paste chat prompts, CLI commands, or MCP endpoints attached to the resource / guide.

## Multi-Agent Coordination Protocol (GitHub + MCP)
- **Code sync**: All agents work against the single private repository `https://github.com/aideficente8-pixel/ORBIT777.git` and the single local folder `orbit-777` (never create duplicate clones). ChatGPT Web should push changes to a feature branch/PR or coordinate before pushing; local agents (`Antigravity` / `Codex`) pull before editing and push clean commits to `main`.
- **Database & secrets protection**: Never commit `data/workspace.json`, `data/backups/`, `data/chatgpt-staging.json`, `public/uploads/`, or `.env*` (all enforced in `.gitignore`).
- **Live operational state**: Before starting a session on a project, call `orbit777_list_handoffs_and_notes` to read the latest handoff from the other agent.
- **Session close & automatic project sync**: After completing any code or UI change on **ORBIT777**, **PERSONAL OS (`POSB`)**, **FORMA**, or **CRASHSCOPE**, ALWAYS update the matching section/card in ORBIT 777 via `orbit777_update_vault_section` (updating `description`, `progressStatus`, changelog `note`, `completedTaskText`, and `coverImagePath` when UI changed) and call `orbit777_add_ai_handoff` with your agent name (`ChatGPT / Codex` or `Antigravity`).
