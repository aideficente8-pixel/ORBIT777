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

const TOOL_DEFINITIONS = [
  {
    name: 'orbit777_workspace_summary',
    description:
      'Get ORBIT 777 live workspace summary: active source path, revision, live URL, projects list, and task counts.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'orbit777_list_projects',
    description: 'List all active projects in ORBIT 777 with completion stats.',
    inputSchema: { type: 'object', properties: {} },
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
      },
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
  },
  {
    name: 'orbit777_create_task',
    description:
      'Create a new task/branch inside an existing ORBIT 777 project. Persists atomically to data/workspace.json with backup.',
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
      },
    },
  },
  {
    name: 'orbit777_update_task',
    description:
      'Update an existing ORBIT 777 task (status, progress, title, description, notes, checklist, formContent, formApproved).',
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
      },
    },
  },
  {
    name: 'orbit777_delete_task',
    description:
      'Delete an ORBIT 777 task by ID (requires confirm: true; creates automatic pre-write backup).',
    inputSchema: {
      type: 'object',
      required: ['taskId', 'confirm'],
      properties: {
        taskId: { type: 'string' },
        confirm: { type: 'boolean' },
      },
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
  },
  {
    name: 'orbit777_add_studio_entry',
    description:
      'Add a structured Note or Decision to a project Studio Memory in ORBIT 777.',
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
      },
    },
  },
  {
    name: 'orbit777_add_ai_handoff',
    description:
      'Save an AI Handoff summary to an ORBIT 777 project so Antigravity and ChatGPT/Codex stay synchronized.',
    inputSchema: {
      type: 'object',
      required: ['project', 'title', 'text'],
      properties: {
        project: { type: 'string', description: 'Project ID or code (e.g. ORBIT777)' },
        title: { type: 'string' },
        aiModel: { type: 'string', description: 'e.g. ChatGPT / Codex or Antigravity' },
        text: { type: 'string' },
      },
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
  },
  {
    name: 'orbit777_stage_proposal',
    description: 'Stage a structured proposal in ORBIT 777 ChatGPT staging queue.',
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
      },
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
  },
  {
    name: 'orbit777_list_files',
    description:
      'List source files and directories inside the active ORBIT 777 codebase (jailed; excludes node_modules, dist, .env).',
    inputSchema: {
      type: 'object',
      properties: {
        subpath: { type: 'string', description: 'Relative path inside orbit-777 (default ".")' },
        maxDepth: { type: 'number', description: 'Max traversal depth (default 3, max 6)' },
      },
    },
  },
  {
    name: 'orbit777_read_file',
    description:
      'Read a text/code file inside the active ORBIT 777 codebase (jailed; blocks secrets/.env).',
    inputSchema: {
      type: 'object',
      required: ['path'],
      properties: {
        path: { type: 'string', description: 'Relative path inside orbit-777' },
        startLine: { type: 'number', description: '1-based start line (default 1)' },
        endLine: { type: 'number', description: '1-based end line (default startLine + 249)' },
      },
    },
  },
  {
    name: 'orbit777_search_code',
    description: 'Search text across the active ORBIT 777 source code.',
    inputSchema: {
      type: 'object',
      required: ['query'],
      properties: {
        query: { type: 'string' },
        subpath: { type: 'string', description: 'Relative subdir (default "src")' },
        maxResults: { type: 'number', description: 'Max matches (default 50)' },
      },
    },
  },
  {
    name: 'orbit777_edit_file',
    description:
      'Perform an exact single-match string replacement in a source file inside ORBIT 777. Requires code write authorization.',
    inputSchema: {
      type: 'object',
      required: ['path', 'target', 'replacement'],
      properties: {
        path: { type: 'string', description: 'Relative path inside orbit-777' },
        target: { type: 'string', description: 'Exact unique existing snippet to replace' },
        replacement: { type: 'string', description: 'Replacement text' },
      },
    },
  },
  {
    name: 'orbit777_write_file',
    description:
      'Create or overwrite a source file inside ORBIT 777 (blocks sensitive files and raw workspace.json). Requires code write authorization.',
    inputSchema: {
      type: 'object',
      required: ['path', 'content'],
      properties: {
        path: { type: 'string', description: 'Relative path inside orbit-777' },
        content: { type: 'string', description: 'Full file content' },
      },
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

function requireWrite(opts) {
  if (!isWriteEnabled(opts)) {
    throw new Error('Write operations are disabled (set ORBIT777_MCP_WRITE_ENABLED=1).');
  }
}

function requireCodeWrite(opts) {
  if (!isCodeWriteEnabled(opts)) {
    throw new Error('Code write operations are disabled (set ORBIT777_MCP_CODE_WRITE_ENABLED=1).');
  }
}

export async function dispatchOrbit777Tool(name, args = {}, opts = {}) {
  switch (name) {
    case 'orbit777_workspace_summary':
      return getWorkspaceSummary();
    case 'orbit777_list_projects':
      return listProjects();
    case 'orbit777_get_project':
      return getProjectDetail(args.project, { includeTasks: args.includeTasks !== false });
    case 'orbit777_update_project':
      requireWrite(opts);
      return updateProject(args.project, args);
    case 'orbit777_list_tasks':
      return listTasks(args);
    case 'orbit777_get_task':
      return getTaskDetail(args.taskId);
    case 'orbit777_create_task':
      requireWrite(opts);
      return createTask(args);
    case 'orbit777_update_task':
      requireWrite(opts);
      return updateTask(args.taskId, args);
    case 'orbit777_delete_task':
      requireWrite(opts);
      return deleteTask(args.taskId, { confirm: Boolean(args.confirm) });
    case 'orbit777_list_handoffs_and_notes':
      return listStudioData(args.project);
    case 'orbit777_add_studio_entry':
      requireWrite(opts);
      return addStudioEntry(args.project, args);
    case 'orbit777_add_ai_handoff':
      requireWrite(opts);
      return addAiHandoff(args.project, args);
    case 'orbit777_list_proposals':
      return listStagedProposals(args.status);
    case 'orbit777_stage_proposal':
      requireWrite(opts);
      return stageProposal(args);
    case 'orbit777_search_resources':
      return searchResources(args.query, args.kind, args.limit);
    case 'orbit777_list_files':
      return listWorkspaceFiles(args.subpath, args.maxDepth);
    case 'orbit777_read_file':
      return readWorkspaceFile(args.path, args.startLine, args.endLine);
    case 'orbit777_search_code':
      return searchWorkspaceCode(args.query, args.subpath, args.maxResults);
    case 'orbit777_edit_file':
      requireCodeWrite(opts);
      return editWorkspaceFile(args.path, args.target, args.replacement);
    case 'orbit777_write_file':
      requireCodeWrite(opts);
      return writeWorkspaceFile(args.path, args.content);
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

export function createOrbit777McpServer(opts = {}) {
  const server = new Server(
    { name: 'orbit777-mcp', version: '1.0.0' },
    { capabilities: { tools: {} } }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: TOOL_DEFINITIONS,
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    try {
      const result = await dispatchOrbit777Tool(name, args || {}, opts);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                ok: false,
                error: error instanceof Error ? error.message : String(error),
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
  const server = createOrbit777McpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
