import { pathToFileURL } from 'node:url';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import {
  addAiHandoff,
  addStudioEntry,
  appendAuditLog,
  checkLocalWebsite,
  createTask,
  deleteTask,
  editWorkspaceFile,
  getProjectDetail,
  getTaskDetail,
  getWorkspaceSummary,
  listProjects,
  listStagedProposals,
  listStudioData,
  listTasks,
  listWorkspaceFiles,
  readWorkspaceFile,
  searchResources,
  searchWorkspaceCode,
  stageProposal,
  updateProject,
  updateTask,
  writeWorkspaceFile,
} from './orbit777-core.mjs';
import {
  addVaultHowToTool,
  addVaultTaskOrNoteTool,
  enrichBestRepoTool,
  getVaultSiteTool,
  linkVaultRepoTool,
  listVaultSitesTool,
  syncBestReposTool,
  syncGithubStarsTool,
  updateVaultSectionTool,
} from './orbit777-live-tools.mjs';

export const REMOTE_READ_TOOLS = new Set([
  'orbit777_check_website',
  'orbit777_workspace_summary',
  'orbit777_list_projects',
  'orbit777_get_project',
  'orbit777_list_tasks',
  'orbit777_get_task',
  'orbit777_list_handoffs_and_notes',
  'orbit777_search_resources',
  'orbit777_list_proposals',
  'orbit777_sync_best_repos',
  'orbit777_enrich_best_repo',
  'orbit777_sync_github_stars',
  'orbit777_list_vault_sites',
  'orbit777_get_vault_site',
]);

export const REMOTE_WRITE_TOOLS = new Set([
  'orbit777_create_task',
  'orbit777_update_task',
  'orbit777_add_studio_entry',
  'orbit777_add_ai_handoff',
  'orbit777_stage_proposal',
  'orbit777_link_vault_repo',
  'orbit777_add_vault_howto',
  'orbit777_add_vault_task_or_note',
  'orbit777_update_vault_section',
]);

const VAULT_WRITE_TOOLS = new Set([
  'orbit777_link_vault_repo',
  'orbit777_add_vault_howto',
  'orbit777_add_vault_task_or_note',
  'orbit777_update_vault_section',
]);

const WRITE_TOOLS = new Set([
  'orbit777_update_project',
  'orbit777_create_task',
  'orbit777_update_task',
  'orbit777_delete_task',
  'orbit777_add_studio_entry',
  'orbit777_add_ai_handoff',
  'orbit777_stage_proposal',
  'orbit777_link_vault_repo',
  'orbit777_add_vault_howto',
  'orbit777_add_vault_task_or_note',
  'orbit777_update_vault_section',
]);

const CODE_WRITE_TOOLS = new Set(['orbit777_edit_file', 'orbit777_write_file']);

const TOOL_DEFINITIONS = [
  {
    name: 'orbit777_check_website',
    description:
      'Check the local ORBIT 777 homepage (http://127.0.0.1:5777/) and bridge HTTP health. Strictly read-only; does not perform visual browser inspection.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_workspace_summary',
    description:
      'Get ORBIT 777 live workspace summary: active source path, revision, live URL, projects list, and task counts.',
    inputSchema: { type: 'object', properties: {} },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_list_projects',
    description: 'List all active projects in ORBIT 777 with completion stats.',
    inputSchema: { type: 'object', properties: {} },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_get_project',
    description:
      'Get full details of a project by id or code (e.g. ORBIT777, POSB, FORMA, CRASHSCOPE), including tasks, recent notes, and AI handoffs.',
    inputSchema: {
      type: 'object',
      required: ['project'],
      properties: {
        project: { type: 'string', description: 'Project ID or project code (e.g. ORBIT777)' },
        includeTasks: { type: 'boolean', description: 'Include project tasks (default true)' },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_update_project',
    description:
      'Update metadata of an existing ORBIT 777 project (name, description, priority, desiredOutcome, color, active). Requires write access.',
    inputSchema: {
      type: 'object',
      required: ['project'],
      properties: {
        project: { type: 'string', description: 'Project ID or code' },
        name: { type: 'string' },
        description: { type: 'string' },
        desiredOutcome: { type: 'string' },
        priority: { type: 'string', enum: ['Critica', 'Alta', 'Media', 'Bassa'] },
        color: { type: 'string' },
        active: { type: 'boolean' },
        expectedRevision: { type: 'integer', description: 'Optional optimistic lock revision' },
      },
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_list_tasks',
    description:
      'List and filter tasks in ORBIT 777 by project, status, priority, parentId, or text query.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Project ID or code' },
        status: { type: 'string', enum: ['Da iniziare', 'In corso', 'Completato'] },
        priority: { type: 'string', enum: ['Critica', 'Alta', 'Media', 'Bassa'] },
        parentId: { type: 'string', description: 'Parent task ID, or "null" for top-level pillars' },
        query: { type: 'string', description: 'Text search on title, description, WBS, notes' },
        limit: { type: 'number', description: 'Max tasks to return (default 100, max 500)' },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_get_task',
    description:
      'Get full details of a single ORBIT 777 task, including checklist, ORBIT FORM content, notes, and child tasks.',
    inputSchema: {
      type: 'object',
      required: ['taskId'],
      properties: {
        taskId: { type: 'string', description: 'Task ID' },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_create_task',
    description:
      'Create a new task/branch inside an existing ORBIT 777 project. Persists atomically to data/workspace.json with backup. In remote ChatGPT mode requires userAuthorized: true and expectedRevision.',
    inputSchema: {
      type: 'object',
      required: ['projectId', 'title'],
      properties: {
        projectId: { type: 'string', description: 'Project ID or code (e.g. ORBIT777)' },
        parentId: { type: ['string', 'null'], description: 'Optional parent task ID' },
        title: { type: 'string' },
        description: { type: 'string' },
        wbsCode: { type: 'string' },
        priority: { type: 'string', enum: ['Critica', 'Alta', 'Media', 'Bassa'] },
        status: { type: 'string', enum: ['Da iniziare', 'In corso', 'Completato'] },
        progressPercentage: { type: 'number' },
        owner: { type: 'string' },
        notes: { type: 'string' },
        dueDate: { type: 'string' },
        checklist: {
          type: 'array',
          items: {
            oneOf: [
              { type: 'string' },
              {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  text: { type: 'string' },
                  done: { type: 'boolean' },
                },
                required: ['text'],
              },
            ],
          },
        },
        formApproved: { type: 'boolean' },
        formContent: { type: 'object', additionalProperties: { type: 'string' } },
        expectedRevision: {
          type: 'integer',
          description: 'Live workspace revision from workspace_summary (mandatory on remote MCP)',
        },
        userAuthorized: {
          type: 'boolean',
          description: 'Must be true after explicit user confirmation (mandatory on remote MCP)',
        },
      },
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_update_task',
    description:
      'Update an existing ORBIT 777 task (status, progress, title, description, notes, checklist, formContent, formApproved). In remote ChatGPT mode requires userAuthorized: true and expectedRevision.',
    inputSchema: {
      type: 'object',
      required: ['taskId'],
      properties: {
        taskId: { type: 'string' },
        title: { type: 'string' },
        description: { type: 'string' },
        priority: { type: 'string', enum: ['Critica', 'Alta', 'Media', 'Bassa'] },
        status: { type: 'string', enum: ['Da iniziare', 'In corso', 'Completato'] },
        progressPercentage: { type: 'number' },
        owner: { type: 'string' },
        notes: { type: 'string' },
        dueDate: { type: 'string' },
        wbsCode: { type: 'string' },
        formApproved: { type: 'boolean' },
        checklist: { type: 'array' },
        formContent: { type: 'object', additionalProperties: { type: 'string' } },
        expectedRevision: {
          type: 'integer',
          description: 'Live workspace revision from workspace_summary (mandatory on remote MCP)',
        },
        userAuthorized: {
          type: 'boolean',
          description: 'Must be true after explicit user confirmation (mandatory on remote MCP)',
        },
      },
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_delete_task',
    description:
      'Delete an ORBIT 777 task by ID (requires confirm: true; creates automatic pre-write backup; disabled on remote MCP).',
    inputSchema: {
      type: 'object',
      required: ['taskId', 'confirm'],
      properties: {
        taskId: { type: 'string' },
        confirm: { type: 'boolean' },
        expectedRevision: { type: 'integer' },
      },
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_list_handoffs_and_notes',
    description:
      'List Studio Memory notes/decisions and AI Handoffs for an ORBIT 777 project (used for Antigravity <-> ChatGPT/Codex coordination).',
    inputSchema: {
      type: 'object',
      required: ['project'],
      properties: {
        project: { type: 'string', description: 'Project ID or code' },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_add_studio_entry',
    description:
      'Add a structured Note or Decision to a project Studio Memory in ORBIT 777. In remote ChatGPT mode requires userAuthorized: true and expectedRevision.',
    inputSchema: {
      type: 'object',
      required: ['project', 'text'],
      properties: {
        project: { type: 'string', description: 'Project ID or code' },
        kind: { type: 'string', description: 'Nota, Decisione, Blocco, etc.' },
        title: { type: 'string' },
        text: { type: 'string' },
        tags: { type: 'array', items: { type: 'string' } },
        confirmedToForm: { type: 'boolean' },
        expectedRevision: {
          type: 'integer',
          description: 'Live workspace revision from workspace_summary (mandatory on remote MCP)',
        },
        userAuthorized: {
          type: 'boolean',
          description: 'Must be true after explicit user confirmation (mandatory on remote MCP)',
        },
      },
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_add_ai_handoff',
    description:
      'Save an AI Handoff summary to an ORBIT 777 project so Antigravity and ChatGPT/Codex stay synchronized. In remote ChatGPT mode requires userAuthorized: true and expectedRevision.',
    inputSchema: {
      type: 'object',
      required: ['project', 'title', 'text'],
      properties: {
        project: { type: 'string', description: 'Project ID or code (e.g. ORBIT777)' },
        title: { type: 'string' },
        aiModel: { type: 'string', description: 'e.g. ChatGPT / Codex or Antigravity' },
        text: { type: 'string' },
        expectedRevision: {
          type: 'integer',
          description: 'Live workspace revision from workspace_summary (mandatory on remote MCP)',
        },
        userAuthorized: {
          type: 'boolean',
          description: 'Must be true after explicit user confirmation (mandatory on remote MCP)',
        },
      },
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_list_proposals',
    description: 'List staged proposals submitted via the ChatGPT bridge.',
    inputSchema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['pending', 'applied', 'rejected'] },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_stage_proposal',
    description:
      'Stage a structured proposal in ORBIT 777 ChatGPT staging queue (does not auto-apply). In remote ChatGPT mode requires userAuthorized: true.',
    inputSchema: {
      type: 'object',
      required: ['title'],
      properties: {
        targetProjectId: { type: 'string' },
        sourceClient: { type: 'string' },
        idempotencyKey: { type: 'string' },
        title: { type: 'string' },
        summary: { type: 'string' },
        tasks: { type: 'array' },
        notes: { type: 'array' },
        userAuthorized: {
          type: 'boolean',
          description: 'Must be true after explicit user confirmation (mandatory on remote MCP)',
        },
      },
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_search_resources',
    description: 'Search ORBIT 777 Resource Hub catalog (read-only).',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        kind: { type: 'string' },
        limit: { type: 'number' },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_sync_best_repos',
    description:
      'Sync and query live repositories from bestgithubrepositories.com via ORBIT 777, with GitHub star counts, primary language, and Italian translations.',
    inputSchema: {
      type: 'object',
      properties: {
        refresh: { type: 'boolean', description: 'Force live RSS + GitHub stars refresh (default false)' },
        category: { type: 'string', description: 'Filter by category (e.g. AI, Sicurezza, DevOps, Frontend)' },
        query: { type: 'string', description: 'Search substring in repo name, description, language or tags' },
        minStars: { type: 'number', description: 'Minimum GitHub star count filter' },
        limit: { type: 'number', description: 'Max items to return (default 30, max 100)' },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
  },
  {
    name: 'orbit777_enrich_best_repo',
    description:
      'Fetch full Italian details, Input/Processo/Output pipeline, steps, and quick commands for a GitHub repository from bestgithubrepositories.com.',
    inputSchema: {
      type: 'object',
      required: ['repo'],
      properties: {
        repo: { type: 'string', description: 'owner/repo (e.g. "sansan0/TrendRadar") or GitHub URL' },
        desc: { type: 'string', description: 'Optional fallback description' },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
  },
  {
    name: 'orbit777_sync_github_stars',
    description:
      'Sync and query the user’s GitHub Starred Repositories in ORBIT 777 (with star counts, language, and Italian translations).',
    inputSchema: {
      type: 'object',
      properties: {
        refresh: { type: 'boolean', description: 'Force live GitHub Stars refresh (default false)' },
        query: { type: 'string', description: 'Search text across name, description, tags' },
        language: { type: 'string', description: 'Filter by primary programming language (e.g. TypeScript, Python)' },
        minStars: { type: 'number', description: 'Minimum GitHub stars' },
        limit: { type: 'number', description: 'Max items to return (default 40, max 200)' },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
  },
  {
    name: 'orbit777_list_vault_sites',
    description:
      'List all live Projects and Websites in ORBIT 777 (ORBIT777, PERSONAL OS, FORMA, LUXALGO, etc.) with section summaries and counts.',
    inputSchema: {
      type: 'object',
      properties: {
        entryType: { type: 'string', enum: ['project', 'website'], description: 'Optional filter by project or website' },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_get_vault_site',
    description:
      'Get full live structure of an ORBIT 777 Project or Website (sections/cards/options tree, linked repos, shared Come usarlo guides, tasks, and notes).',
    inputSchema: {
      type: 'object',
      required: ['site'],
      properties: {
        site: { type: 'string', description: 'Project/Website ID or name (e.g. "PERSONAL OS", "ORBIT777", "FORMA", "LUXALGO")' },
        includeTasks: { type: 'boolean', description: 'Include tasks (default true)' },
        includeNotes: { type: 'boolean', description: 'Include notes (default true)' },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_link_vault_repo',
    description:
      'Add or update a single canonical Repo/Website/MCP/Skill on a live ORBIT 777 Project/Website and link it to one or more Sections, Cards, or Card/Options (N:1 without duplicates).',
    inputSchema: {
      type: 'object',
      required: ['site', 'url'],
      properties: {
        site: { type: 'string', description: 'Target Project/Website name or ID (e.g. "PERSONAL OS", "ORBIT777", "FORMA")' },
        url: { type: 'string', description: 'Repository or website URL (e.g. "https://github.com/formkit/auto-animate")' },
        name: { type: 'string', description: 'Display name (optional, auto-derived from URL)' },
        kind: { type: 'string', enum: ['repo', 'mcp', 'skill', 'sito'], description: 'Resource kind (auto-inferred if omitted)' },
        description: { type: 'string', description: 'Italian description of how it is used' },
        sections: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of Section/Card/Option titles or IDs to link (e.g. ["Planning", "Tasks", "List"])',
        },
        tag: { type: 'string', description: 'Optional tag name (e.g. "ANIMAZIONI", "UI KIT")' },
        tagColor: { type: 'string', description: 'Optional hex tag color (e.g. "#38bdf8")' },
        userAuthorized: { type: 'boolean', description: 'Required true for remote ChatGPT writes' },
      },
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_add_vault_howto',
    description:
      'Create a shared multi-section "Come usarlo" guide on a live ORBIT 777 Project/Website with common steps and optional section-specific steps.',
    inputSchema: {
      type: 'object',
      required: ['site', 'title'],
      properties: {
        site: { type: 'string', description: 'Target Project/Website name or ID' },
        title: { type: 'string', description: 'Guide title (e.g. "AutoAnimate")' },
        command: { type: 'string', description: 'Optional copyable command or import snippet' },
        detail: { type: 'string', description: 'Optional short note/description' },
        tag: { type: 'string', description: 'Optional tag name (e.g. "ANIMAZIONI")' },
        tagColor: { type: 'string', description: 'Optional hex tag color' },
        repoUrl: { type: 'string', description: 'Optional related repo URL to associate with this guide' },
        sections: {
          type: 'array',
          items: { type: 'string' },
          description: 'Sections/Cards/Options to link (empty = Overview, 1 = that section, 2+ = shared multi-section card)',
        },
        steps: {
          type: 'array',
          items: {
            type: 'object',
            required: ['text'],
            properties: {
              text: { type: 'string' },
              command: { type: 'string' },
              section: { type: 'string', description: 'Optional Section/Card/Option name or ID if this step is specific to one scope' },
            },
          },
          description: 'Ordered list of common or section-specific steps',
        },
        userAuthorized: { type: 'boolean', description: 'Required true for remote ChatGPT writes' },
      },
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_add_vault_task_or_note',
    description:
      'Add a task or note directly into a live ORBIT 777 Project/Website (Overview or a specific Section/Card/Option).',
    inputSchema: {
      type: 'object',
      required: ['site', 'kind', 'text'],
      properties: {
        site: { type: 'string', description: 'Target Project/Website name or ID' },
        kind: { type: 'string', enum: ['task', 'note'], description: '"task" or "note"' },
        text: { type: 'string', description: 'Task text or note body' },
        title: { type: 'string', description: 'Optional title (used for notes)' },
        section: { type: 'string', description: 'Optional Section/Card/Option name or ID (omitted = Overview)' },
        tag: { type: 'string', description: 'Optional tag name' },
        tagColor: { type: 'string', description: 'Optional hex tag color' },
        howToId: { type: 'string', description: 'Optional linked Come usarlo ID (tasks only)' },
        substeps: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional checklist substeps (tasks only)',
        },
        userAuthorized: { type: 'boolean', description: 'Required true for remote ChatGPT writes' },
      },
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_update_vault_section',
    description:
      'Update a live ORBIT 777 Project/Website section, card, or option in one atomic call: update description, progressStatus (not_started/in_progress/done), cover image (from local screenshot path or URL), append a changelog note, and/or mark a completed task.',
    inputSchema: {
      type: 'object',
      required: ['site'],
      properties: {
        site: { type: 'string', description: 'Target Project/Website name or ID (e.g. "PERSONAL OS", "ORBIT777", "FORMA", "CRASHSCOPE")' },
        section: { type: 'string', description: 'Target Section/Card/Option title or ID (e.g. "Weather LIVE"); omit for site Overview' },
        description: { type: 'string', description: 'Updated Italian description of what this section/card now does' },
        progressStatus: { type: 'string', enum: ['not_started', 'in_progress', 'done'], description: 'Updated visual progress status' },
        coverImagePath: { type: 'string', description: 'Absolute local path to a new screenshot PNG/JPG/WebP to copy into ORBIT 777 uploads and set as cover' },
        coverImageUrl: { type: 'string', description: 'Direct /uploads/... or https://... cover image URL' },
        note: { type: 'string', description: 'Optional changelog note to add directly to this section' },
        noteTitle: { type: 'string', description: 'Optional custom title/date label for the changelog note' },
        noteTag: { type: 'string', description: 'Optional tag for the note/task (default "Sync AI")' },
        completedTaskText: { type: 'string', description: 'Optional task text to mark done (or add as done) on this section' },
        userAuthorized: { type: 'boolean', description: 'Required true for remote ChatGPT writes' },
      },
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_list_files',
    description:
      'List source files and directories inside the active ORBIT 777 codebase (jailed; excludes node_modules, dist, .env; local-only).',
    inputSchema: {
      type: 'object',
      properties: {
        subpath: { type: 'string', description: 'Relative path inside orbit-777 (default ".")' },
        maxDepth: { type: 'number', description: 'Max traversal depth (default 3, max 6)' },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_read_file',
    description:
      'Read a text/code file inside the active ORBIT 777 codebase (jailed; blocks secrets/.env; local-only).',
    inputSchema: {
      type: 'object',
      required: ['path'],
      properties: {
        path: { type: 'string', description: 'Relative path inside orbit-777' },
        startLine: { type: 'number', description: '1-based start line (default 1)' },
        endLine: { type: 'number', description: '1-based end line (default startLine + 249)' },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_search_code',
    description: 'Search text across the active ORBIT 777 source code (local-only).',
    inputSchema: {
      type: 'object',
      required: ['query'],
      properties: {
        query: { type: 'string' },
        subpath: { type: 'string', description: 'Relative subdir (default "src")' },
        maxResults: { type: 'number', description: 'Max matches (default 50)' },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_edit_file',
    description:
      'Perform an exact single-match string replacement in a source file inside ORBIT 777. Requires local code write authorization.',
    inputSchema: {
      type: 'object',
      required: ['path', 'target', 'replacement'],
      properties: {
        path: { type: 'string', description: 'Relative path inside orbit-777' },
        target: { type: 'string', description: 'Exact unique existing snippet to replace' },
        replacement: { type: 'string', description: 'Replacement text' },
      },
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  {
    name: 'orbit777_write_file',
    description:
      'Create or overwrite a source file inside ORBIT 777 (blocks sensitive files and raw workspace.json). Requires local code write authorization.',
    inputSchema: {
      type: 'object',
      required: ['path', 'content'],
      properties: {
        path: { type: 'string', description: 'Relative path inside orbit-777' },
        content: { type: 'string', description: 'Full file content' },
      },
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
];

function isWriteEnabled(opts) {
  if (typeof opts?.writeEnabled === 'boolean') return opts.writeEnabled;
  return process.env.ORBIT777_MCP_WRITE_ENABLED !== '0';
}

function isCodeWriteEnabled(opts) {
  if (typeof opts?.codeWriteEnabled === 'boolean') return opts.codeWriteEnabled;
  return process.env.ORBIT777_MCP_CODE_WRITE_ENABLED !== '0';
}

function isRemoteProfile(opts) {
  return opts?.profile === 'remote';
}

function getAllowedTools(opts) {
  if (!isRemoteProfile(opts)) return TOOL_DEFINITIONS;
  return TOOL_DEFINITIONS.filter((tool) => {
    if (REMOTE_READ_TOOLS.has(tool.name)) return true;
    if (REMOTE_WRITE_TOOLS.has(tool.name) && isWriteEnabled(opts)) return true;
    return false;
  });
}

function requireAuthorizedTool(name, args, opts) {
  if (isRemoteProfile(opts)) {
    const allowedRead = REMOTE_READ_TOOLS.has(name);
    const allowedWrite = REMOTE_WRITE_TOOLS.has(name);
    if (!allowedRead && !allowedWrite) {
      throw new Error(
        `Tool "${name}" is not authorized on the remote ChatGPT MCP perimeter. Source code edits must use GitHub branches/PRs.`
      );
    }
    if (allowedWrite) {
      if (!isWriteEnabled(opts)) {
        throw new Error('Remote write scope (orbit777:write) is not granted for this token.');
      }
      if (args?.userAuthorized !== true) {
        throw new Error(
          'EXPLICIT_AUTHORIZATION_REQUIRED: Remote writes require userAuthorized: true after explicit user approval.'
        );
      }
      if (name !== 'orbit777_stage_proposal' && !VAULT_WRITE_TOOLS.has(name)) {
        if (
          args?.expectedRevision === undefined ||
          args?.expectedRevision === null ||
          !Number.isInteger(Number(args.expectedRevision))
        ) {
          throw new Error(
            'REVISION_REQUIRED: Remote workspace writes require integer expectedRevision (read orbit777_workspace_summary first).'
          );
        }
      }
    }
    return;
  }

  if (WRITE_TOOLS.has(name) && !isWriteEnabled(opts)) {
    throw new Error('Write operations are disabled (set ORBIT777_MCP_WRITE_ENABLED=1).');
  }
  if (CODE_WRITE_TOOLS.has(name) && !isCodeWriteEnabled(opts)) {
    throw new Error('Code write operations are disabled (set ORBIT777_MCP_CODE_WRITE_ENABLED=1).');
  }
}

export async function dispatchOrbit777Tool(name, args = {}, opts = {}) {
  requireAuthorizedTool(name, args, opts);

  switch (name) {
    case 'orbit777_check_website':
      return checkLocalWebsite();
    case 'orbit777_workspace_summary':
      return getWorkspaceSummary();
    case 'orbit777_list_projects':
      return listProjects();
    case 'orbit777_get_project':
      return getProjectDetail(args.project, { includeTasks: args.includeTasks !== false });
    case 'orbit777_update_project':
      return updateProject(args.project, args);
    case 'orbit777_list_tasks':
      return listTasks(args);
    case 'orbit777_get_task':
      return getTaskDetail(args.taskId);
    case 'orbit777_create_task':
      return createTask(args);
    case 'orbit777_update_task':
      return updateTask(args.taskId, args);
    case 'orbit777_delete_task':
      return deleteTask(args.taskId, {
        confirm: Boolean(args.confirm),
        expectedRevision: args.expectedRevision,
      });
    case 'orbit777_list_handoffs_and_notes':
      return listStudioData(args.project);
    case 'orbit777_add_studio_entry':
      return addStudioEntry(args.project, args);
    case 'orbit777_add_ai_handoff':
      return addAiHandoff(args.project, args);
    case 'orbit777_list_proposals':
      return listStagedProposals(args.status);
    case 'orbit777_stage_proposal':
      return stageProposal(args);
    case 'orbit777_search_resources':
      return searchResources(args.query, args.kind, args.limit);
    case 'orbit777_sync_best_repos':
      return syncBestReposTool(args);
    case 'orbit777_enrich_best_repo':
      return enrichBestRepoTool(args);
    case 'orbit777_sync_github_stars':
      return syncGithubStarsTool(args);
    case 'orbit777_list_vault_sites':
      return listVaultSitesTool(args);
    case 'orbit777_get_vault_site':
      return getVaultSiteTool(args);
    case 'orbit777_link_vault_repo':
      return linkVaultRepoTool(args);
    case 'orbit777_add_vault_howto':
      return addVaultHowToTool(args);
    case 'orbit777_add_vault_task_or_note':
      return addVaultTaskOrNoteTool(args);
    case 'orbit777_update_vault_section':
      return updateVaultSectionTool(args);
    case 'orbit777_list_files':
      return listWorkspaceFiles(args.subpath, args.maxDepth);
    case 'orbit777_read_file':
      return readWorkspaceFile(args.path, args.startLine, args.endLine);
    case 'orbit777_search_code':
      return searchWorkspaceCode(args.query, args.subpath, args.maxResults);
    case 'orbit777_edit_file':
      return editWorkspaceFile(args.path, args.target, args.replacement);
    case 'orbit777_write_file':
      return writeWorkspaceFile(args.path, args.content);
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

export function createOrbit777McpServer(opts = {}) {
  const server = new Server(
    { name: isRemoteProfile(opts) ? 'orbit777-mcp-remote' : 'orbit777-mcp', version: '1.2.0' },
    { capabilities: { tools: {} } }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: getAllowedTools(opts),
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    const auditBase = {
      transport: opts.transport || (isRemoteProfile(opts) ? 'mcp-remote' : 'stdio'),
      actor: opts.actor || 'local-agent',
      tool: name,
      projectId: args?.projectId || args?.project,
      taskId: args?.taskId,
    };

    try {
      const result = await dispatchOrbit777Tool(name, args || {}, opts);
      if (isRemoteProfile(opts) || WRITE_TOOLS.has(name) || CODE_WRITE_TOOLS.has(name)) {
        await appendAuditLog({
          ...auditBase,
          ok: true,
          revisionBefore: result?.revisionBefore,
          revisionAfter: result?.revision,
        });
      }
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (isRemoteProfile(opts) || WRITE_TOOLS.has(name) || CODE_WRITE_TOOLS.has(name)) {
        await appendAuditLog({
          ...auditBase,
          ok: false,
          error: message,
        });
      }
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                ok: false,
                error: message,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  });

  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createOrbit777McpServer({ transport: 'stdio', actor: 'local-stdio' });
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
