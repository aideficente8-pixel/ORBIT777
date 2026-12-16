import type { Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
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
  listTasks,
  listWorkspaceFiles,
  loadBridgeToken,
  readWorkspaceFile,
  searchWorkspaceCode,
  stageProposal,
  updateProject,
  updateTask,
  verifyBearerToken,
  writeWorkspaceFile,
} from './orbit777-core.mjs';
import { createOrbit777McpServer } from './orbit777-mcp.mjs';

const MAX_BODY_BYTES = 512 * 1024;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 120;

const ALLOWED_LOCAL_ORIGINS = new Set([
  'http://127.0.0.1:5777',
  'http://localhost:5777',
]);

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: IncomingMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function buildOpenApiSchema(baseUrl: string) {
  return {
    openapi: '3.1.0',
    info: {
      title: 'ORBIT 777 Operational Bridge API',
      version: '1.0.0',
      description:
        'Authenticated local operational bridge for ORBIT 777 (:5777). Supports authorized read/write access to projects, tasks, AI handoffs, proposals, and workspace source files.',
    },
    servers: [{ url: baseUrl }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
        },
      },
    },
    security: [{ bearerAuth: [] }],
    paths: {
      '/api/orbit-777/bridge/health': {
        get: {
          operationId: 'bridgeHealth',
          summary: 'Check ORBIT 777 bridge health status',
          security: [],
          responses: { '200': { description: 'Bridge status' } },
        },
      },
      '/api/chatgpt/projects': {
        get: {
          operationId: 'listProjects',
          summary: 'List all ORBIT 777 projects and task stats',
          responses: { '200': { description: 'Project list' } },
        },
        patch: {
          operationId: 'updateProject',
          summary: 'Update an existing ORBIT 777 project metadata',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object' } } },
          },
          responses: { '200': { description: 'Updated project' } },
        },
      },
      '/api/chatgpt/tasks': {
        get: {
          operationId: 'listTasks',
          summary: 'List or filter ORBIT 777 tasks',
          parameters: [
            { name: 'projectId', in: 'query', schema: { type: 'string' } },
            { name: 'status', in: 'query', schema: { type: 'string' } },
            { name: 'priority', in: 'query', schema: { type: 'string' } },
            { name: 'query', in: 'query', schema: { type: 'string' } },
          ],
          responses: { '200': { description: 'Task list' } },
        },
        post: {
          operationId: 'createTask',
          summary: 'Create a task in an existing ORBIT 777 project',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object' } } },
          },
          responses: { '200': { description: 'Created task' } },
        },
        patch: {
          operationId: 'updateTask',
          summary: 'Update an existing ORBIT 777 task by taskId',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object' } } },
          },
          responses: { '200': { description: 'Updated task' } },
        },
      },
      '/api/chatgpt/handoff': {
        post: {
          operationId: 'saveHandoff',
          summary: 'Save an AI handoff or Studio Memory note to a project',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object' } } },
          },
          responses: { '200': { description: 'Saved handoff or note' } },
        },
      },
      '/api/chatgpt/stage': {
        post: {
          operationId: 'stageProposal',
          summary: 'Stage a structured ChatGPT proposal in ORBIT 777',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object' } } },
          },
          responses: { '200': { description: 'Staged proposal' } },
        },
      },
      '/api/chatgpt/proposals': {
        get: {
          operationId: 'listProposals',
          summary: 'List staged ChatGPT proposals',
          responses: { '200': { description: 'Proposals list' } },
        },
      },
      '/api/chatgpt/files': {
        get: {
          operationId: 'listFiles',
          summary: 'List files inside ORBIT 777 source tree',
          parameters: [
            { name: 'subpath', in: 'query', schema: { type: 'string' } },
            { name: 'maxDepth', in: 'query', schema: { type: 'integer' } },
          ],
          responses: { '200': { description: 'File list' } },
        },
      },
      '/api/chatgpt/files/read': {
        post: {
          operationId: 'readFile',
          summary: 'Read a source file inside ORBIT 777',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object' } } },
          },
          responses: { '200': { description: 'File contents' } },
        },
      },
      '/api/chatgpt/files/edit': {
        post: {
          operationId: 'editFile',
          summary: 'Apply an exact edit to a source file inside ORBIT 777',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object' } } },
          },
          responses: { '200': { description: 'Edit result' } },
        },
      },
      '/api/chatgpt/files/write': {
        post: {
          operationId: 'writeFile',
          summary: 'Write a source file inside ORBIT 777',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object' } } },
          },
          responses: { '200': { description: 'Write result' } },
        },
      },
    },
  };
}

export function chatgptBridge777Plugin(): Plugin {
  const rateBucket = { count: 0, expiresAt: 0 };

  function checkRateLimit(): boolean {
    const now = Date.now();
    if (now > rateBucket.expiresAt) {
      rateBucket.count = 0;
      rateBucket.expiresAt = now + RATE_LIMIT_WINDOW_MS;
    }
    rateBucket.count += 1;
    return rateBucket.count <= RATE_LIMIT_MAX;
  }

  const middleware = async (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void
  ) => {
    const parsedUrl = new URL(req.url || '/', 'http://127.0.0.1:5777');
    const pathname = parsedUrl.pathname;

    const isBridgeRoute =
      pathname === '/api/orbit-777/bridge/health' ||
      pathname === '/api/orbit-777/mcp' ||
      pathname.startsWith('/api/chatgpt/');

    if (!isBridgeRoute) {
      next();
      return;
    }

    // Block cross-origin browser requests to prevent CSRF from arbitrary tabs
    const origin = req.headers.origin;
    if (origin && !ALLOWED_LOCAL_ORIGINS.has(origin)) {
      sendJson(res, 403, { ok: false, error: 'Cross-origin browser requests are blocked' });
      return;
    }

    // Public loopback healthcheck (no workspace data, no secrets)
    if (req.method === 'GET' && pathname === '/api/orbit-777/bridge/health') {
      const tokenConfigured = loadBridgeToken().length >= 24;
      sendJson(res, 200, {
        ok: true,
        service: 'orbit777-bridge',
        mode: 'loopback-authenticated',
        authConfigured: tokenConfigured,
        endpoints: {
          openapi: '/api/chatgpt/openapi.json',
          mcpHttp: '/api/orbit-777/mcp',
          projects: '/api/chatgpt/projects',
          tasks: '/api/chatgpt/tasks',
          handoff: '/api/chatgpt/handoff',
          stage: '/api/chatgpt/stage',
          proposals: '/api/chatgpt/proposals',
          files: '/api/chatgpt/files',
        },
      });
      return;
    }

    // Public OpenAPI schema (schema metadata only, zero data/secrets)
    if (req.method === 'GET' && pathname === '/api/chatgpt/openapi.json') {
      const host = req.headers.host || '127.0.0.1:5777';
      const proto = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
      sendJson(res, 200, buildOpenApiSchema(`${proto}://${host}`));
      return;
    }

    if (!checkRateLimit()) {
      sendJson(res, 429, { ok: false, error: 'Rate limit exceeded' });
      return;
    }

    // Require valid Bearer token for ALL operational, code, and MCP endpoints
    const auth = verifyBearerToken(req.headers.authorization);
    if (!auth.ok) {
      sendJson(res, auth.reason === 'not-configured' ? 503 : 401, {
        ok: false,
        error:
          auth.reason === 'not-configured'
            ? 'Bridge token not configured in ~/.config/orbit777/bridge.env'
            : 'Unauthorized: valid Bearer token required',
      });
      return;
    }

    // Streamable HTTP MCP endpoint (stateless per request)
    if (pathname === '/api/orbit-777/mcp') {
      try {
        const mcpServer = createOrbit777McpServer({
          writeEnabled: true,
          codeWriteEnabled: true,
        });
        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: undefined,
        });
        res.on('close', () => {
          transport.close().catch(() => {});
          mcpServer.close().catch(() => {});
        });
        await mcpServer.connect(transport);
        const body = req.method === 'POST' ? await readJsonBody(req) : undefined;
        await transport.handleRequest(req, res, body);
      } catch (err) {
        if (!res.headersSent) {
          sendJson(res, 500, {
            ok: false,
            error: err instanceof Error ? err.message : 'MCP transport error',
          });
        }
      }
      return;
    }

    try {
      if (pathname === '/api/chatgpt/summary' && req.method === 'GET') {
        sendJson(res, 200, { ok: true, ...(await getWorkspaceSummary()) });
        return;
      }

      if (pathname === '/api/chatgpt/projects') {
        if (req.method === 'GET') {
          const id = parsedUrl.searchParams.get('id') || parsedUrl.searchParams.get('code');
          if (id) {
            sendJson(res, 200, { ok: true, ...(await getProjectDetail(id)) });
          } else {
            sendJson(res, 200, { ok: true, ...(await listProjects()) });
          }
          return;
        }
        if (req.method === 'PATCH') {
          const body = await readJsonBody(req);
          const updated = await updateProject(body.project || body.projectId || body.code, body);
          sendJson(res, 200, { ok: true, ...updated });
          return;
        }
      }

      if (pathname === '/api/chatgpt/tasks') {
        if (req.method === 'GET') {
          const taskId = parsedUrl.searchParams.get('taskId');
          if (taskId) {
            sendJson(res, 200, { ok: true, ...(await getTaskDetail(taskId)) });
          } else {
            sendJson(res, 200, {
              ok: true,
              ...(await listTasks({
                projectId: parsedUrl.searchParams.get('projectId') || undefined,
                projectCode: parsedUrl.searchParams.get('projectCode') || undefined,
                status: parsedUrl.searchParams.get('status') || undefined,
                priority: parsedUrl.searchParams.get('priority') || undefined,
                parentId: parsedUrl.searchParams.get('parentId') ?? undefined,
                query: parsedUrl.searchParams.get('query') || undefined,
                limit: parsedUrl.searchParams.get('limit') || undefined,
              })),
            });
          }
          return;
        }
        if (req.method === 'POST') {
          const body = await readJsonBody(req);
          const created = await createTask(body);
          sendJson(res, 200, { ok: true, ...created });
          return;
        }
        if (req.method === 'PATCH') {
          const body = await readJsonBody(req);
          const updated = await updateTask(body.taskId || body.id, body);
          sendJson(res, 200, { ok: true, ...updated });
          return;
        }
        if (req.method === 'DELETE') {
          const body = await readJsonBody(req);
          const removed = await deleteTask(body.taskId || body.id, {
            confirm: Boolean(body.confirm),
          });
          sendJson(res, 200, { ok: true, ...removed });
          return;
        }
      }

      if (pathname === '/api/chatgpt/handoff' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const project = body.project || body.projectId || 'orbit-777-master-project';
        const saved =
          body.type === 'note' || body.type === 'entry'
            ? await addStudioEntry(project, body)
            : await addAiHandoff(project, body);
        sendJson(res, 200, { ok: true, ...saved });
        return;
      }

      if (pathname === '/api/chatgpt/stage' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const staged = await stageProposal(body);
        sendJson(res, 200, { ok: true, ...staged });
        return;
      }

      if (pathname === '/api/chatgpt/proposals' && req.method === 'GET') {
        const status = parsedUrl.searchParams.get('status') || '';
        sendJson(res, 200, { ok: true, ...(await listStagedProposals(status)) });
        return;
      }

      if (pathname === '/api/chatgpt/files' && req.method === 'GET') {
        const subpath = parsedUrl.searchParams.get('subpath') || '.';
        const maxDepth = Number(parsedUrl.searchParams.get('maxDepth') || 3);
        sendJson(res, 200, { ok: true, ...(await listWorkspaceFiles(subpath, maxDepth)) });
        return;
      }

      if (pathname === '/api/chatgpt/files/search' && req.method === 'GET') {
        const query = parsedUrl.searchParams.get('query') || '';
        const subpath = parsedUrl.searchParams.get('subpath') || 'src';
        sendJson(res, 200, { ok: true, ...(await searchWorkspaceCode(query, subpath)) });
        return;
      }

      if (pathname === '/api/chatgpt/files/read' && req.method === 'POST') {
        const body = await readJsonBody(req);
        sendJson(
          res,
          200,
          {
            ok: true,
            ...(await readWorkspaceFile(body.path, body.startLine, body.endLine)),
          }
        );
        return;
      }

      if (pathname === '/api/chatgpt/files/edit' && req.method === 'POST') {
        const body = await readJsonBody(req);
        sendJson(
          res,
          200,
          await editWorkspaceFile(body.path, body.target, body.replacement)
        );
        return;
      }

      if (pathname === '/api/chatgpt/files/write' && req.method === 'POST') {
        const body = await readJsonBody(req);
        sendJson(res, 200, await writeWorkspaceFile(body.path, body.content));
        return;
      }

      sendJson(res, 404, { ok: false, error: 'Endpoint not found' });
    } catch (err) {
      sendJson(res, 400, {
        ok: false,
        error: err instanceof Error ? err.message : 'Request failed',
      });
    }
  };

  return {
    name: 'orbit-777-chatgpt-bridge',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
