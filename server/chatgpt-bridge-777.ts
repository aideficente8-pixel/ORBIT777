import type { Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {
  addAiHandoff,
  addStudioEntry,
  checkLocalWebsite,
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
import {
  exchangeOAuthToken,
  getAuthorizationServerMetadata,
  getProtectedResourceMetadata,
  issueAuthorizationCode,
  registerOAuthClient,
  renderAuthorizePage,
  validateAuthorizeRequest,
  verifyOAuthAccessTokenSync,
} from './orbit777-oauth.mjs';

const MAX_BODY_BYTES = 512 * 1024;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 120;

const ALLOWED_LOCAL_ORIGINS = new Set([
  'http://127.0.0.1:5777',
  'http://localhost:5777',
]);

function sendJson(
  res: ServerResponse,
  status: number,
  payload: unknown,
  extraHeaders: Record<string, string> = {}
) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [k, v] of Object.entries(extraHeaders)) {
    res.setHeader(k, v);
  }
  res.end(JSON.stringify(payload));
}

function sendHtml(res: ServerResponse, status: number, html: string) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Frame-Options', 'DENY');
  res.end(html);
}

async function readRawBody(req: IncomingMessage): Promise<string> {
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
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function readJsonBody(req: IncomingMessage): Promise<any> {
  const raw = (await readRawBody(req)).trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('Invalid JSON body');
  }
}

async function readFormOrJsonBody(req: IncomingMessage): Promise<Record<string, any>> {
  const raw = (await readRawBody(req)).trim();
  if (!raw) return {};
  const ct = String(req.headers['content-type'] || '').toLowerCase();
  if (ct.includes('application/json')) {
    return JSON.parse(raw);
  }
  const params = new URLSearchParams(raw);
  const out: Record<string, any> = {};
  for (const key of new Set(params.keys())) {
    const all = params.getAll(key);
    out[key] = all.length > 1 ? all : all[0];
  }
  return out;
}

function resolveRequestOrigin(req: IncomingMessage): string {
  const xfProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const xfHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
  const host = xfHost || String(req.headers.host || '127.0.0.1:5777').trim();
  const proto =
    xfProto === 'https' || host.endsWith('.ts.net') || host.endsWith('.trycloudflare.com')
      ? 'https'
      : 'http';
  return `${proto}://${host}`;
}

function buildOpenApiSchema(baseUrl: string) {
  return {
    openapi: '3.1.0',
    info: {
      title: 'ORBIT 777 Operational Bridge API',
      version: '1.1.0',
      description:
        'Authenticated local operational bridge for ORBIT 777 (:5777). Supports authorized read/write access to projects, tasks, AI handoffs, proposals, and health checks.',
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
      '/api/chatgpt/website-check': {
        get: {
          operationId: 'checkWebsite',
          summary: 'Check local ORBIT 777 homepage and bridge health',
          responses: { '200': { description: 'Website check result' } },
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

    const isOAuthRoute =
      pathname === '/.well-known/oauth-protected-resource' ||
      pathname === '/.well-known/oauth-protected-resource/api/orbit-777/mcp-remote' ||
      pathname === '/.well-known/oauth-authorization-server' ||
      pathname === '/oauth/register' ||
      pathname === '/oauth/authorize' ||
      pathname === '/oauth/token';

    const isBridgeRoute =
      isOAuthRoute ||
      pathname === '/api/orbit-777/bridge/health' ||
      pathname === '/api/orbit-777/mcp' ||
      pathname === '/api/orbit-777/mcp-remote' ||
      pathname.startsWith('/api/chatgpt/');

    if (!isBridgeRoute) {
      next();
      return;
    }

    const requestOrigin = resolveRequestOrigin(req);

    // OAuth 2.1 Discovery & Endpoints (RFC 9728 / RFC 8414 / RFC 7591 / OAuth 2.1 PKCE)
    if (isOAuthRoute) {
      if (
        req.method === 'GET' &&
        (pathname === '/.well-known/oauth-protected-resource' ||
          pathname === '/.well-known/oauth-protected-resource/api/orbit-777/mcp-remote')
      ) {
        sendJson(res, 200, getProtectedResourceMetadata(requestOrigin));
        return;
      }

      if (req.method === 'GET' && pathname === '/.well-known/oauth-authorization-server') {
        sendJson(res, 200, getAuthorizationServerMetadata(requestOrigin));
        return;
      }

      if (!checkRateLimit()) {
        sendJson(res, 429, { error: 'too_many_requests' });
        return;
      }

      if (req.method === 'POST' && pathname === '/oauth/register') {
        try {
          const body = await readJsonBody(req);
          const reg = await registerOAuthClient(body);
          sendJson(res, 201, reg);
        } catch (err) {
          sendJson(res, 400, {
            error: 'invalid_client_metadata',
            error_description: err instanceof Error ? err.message : 'Registration failed',
          });
        }
        return;
      }

      if (pathname === '/oauth/authorize') {
        if (req.method === 'GET') {
          try {
            const params = Object.fromEntries(parsedUrl.searchParams.entries());
            const validated = await validateAuthorizeRequest(params);
            sendHtml(res, 200, renderAuthorizePage(validated));
          } catch (err) {
            sendHtml(
              res,
              400,
              `<!doctype html><html><body><h2>Richiesta OAuth non valida</h2><p>${
                err instanceof Error ? err.message : 'Invalid request'
              }</p></body></html>`
            );
          }
          return;
        }
        if (req.method === 'POST') {
          try {
            const form = await readFormOrJsonBody(req);
            const validated = await validateAuthorizeRequest(form);
            const redirectUrl = new URL(validated.redirectUri);

            if (form.decision === 'deny') {
              redirectUrl.searchParams.set('error', 'access_denied');
              if (validated.stateParam) {
                redirectUrl.searchParams.set('state', validated.stateParam);
              }
              res.statusCode = 302;
              res.setHeader('Location', redirectUrl.toString());
              res.end();
              return;
            }

            try {
              const code = await issueAuthorizationCode(
                validated,
                String(form.passcode || ''),
                form.approved_scope || validated.scopes
              );
              redirectUrl.searchParams.set('code', code);
              if (validated.stateParam) {
                redirectUrl.searchParams.set('state', validated.stateParam);
              }
              res.statusCode = 302;
              res.setHeader('Location', redirectUrl.toString());
              res.end();
            } catch (authErr) {
              sendHtml(
                res,
                401,
                renderAuthorizePage(
                  validated,
                  authErr instanceof Error ? authErr.message : 'Passcode non valido'
                )
              );
            }
          } catch (err) {
            sendJson(res, 400, {
              error: 'invalid_request',
              error_description: err instanceof Error ? err.message : 'Authorization failed',
            });
          }
          return;
        }
      }

      if (req.method === 'POST' && pathname === '/oauth/token') {
        try {
          const body = await readFormOrJsonBody(req);
          const tokens = await exchangeOAuthToken(body);
          sendJson(res, 200, tokens);
        } catch (err) {
          sendJson(res, 400, {
            error: 'invalid_grant',
            error_description: err instanceof Error ? err.message : 'Token exchange failed',
          });
        }
        return;
      }

      sendJson(res, 405, { error: 'method_not_allowed' });
      return;
    }

    // Block cross-origin browser requests on API/MCP routes
    const origin = req.headers.origin;
    if (origin && !ALLOWED_LOCAL_ORIGINS.has(origin) && origin !== requestOrigin) {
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
        oauth21Ready: true,
        endpoints: {
          openapi: '/api/chatgpt/openapi.json',
          mcpLocal: '/api/orbit-777/mcp',
          mcpRemote: '/api/orbit-777/mcp-remote',
          oauthProtectedResource: '/.well-known/oauth-protected-resource',
          oauthAuthorizationServer: '/.well-known/oauth-authorization-server',
          projects: '/api/chatgpt/projects',
          tasks: '/api/chatgpt/tasks',
          handoff: '/api/chatgpt/handoff',
          stage: '/api/chatgpt/stage',
          proposals: '/api/chatgpt/proposals',
          websiteCheck: '/api/chatgpt/website-check',
        },
      });
      return;
    }

    // Public OpenAPI schema (schema metadata only, zero data/secrets)
    if (req.method === 'GET' && pathname === '/api/chatgpt/openapi.json') {
      sendJson(res, 200, buildOpenApiSchema(requestOrigin));
      return;
    }

    if (!checkRateLimit()) {
      sendJson(res, 429, { ok: false, error: 'Rate limit exceeded' });
      return;
    }

    // Remote ChatGPT MCP Perimeter (OAuth 2.1 Bearer access token, 14 authorized tools, explicit write auth + revision lock + audit)
    if (pathname === '/api/orbit-777/mcp-remote') {
      const oauthAuth = verifyOAuthAccessTokenSync(req.headers.authorization);
      if (!oauthAuth.ok) {
        const wwwAuth = `Bearer resource_metadata="${requestOrigin}/.well-known/oauth-protected-resource", scope="orbit777:read orbit777:write"`;
        sendJson(
          res,
          401,
          {
            ok: false,
            error: 'Unauthorized: valid OAuth 2.1 access token required',
          },
          { 'WWW-Authenticate': wwwAuth }
        );
        return;
      }

      try {
        const scopes = oauthAuth.scopes || ['orbit777:read'];
        const mcpServer = createOrbit777McpServer({
          profile: 'remote',
          writeEnabled: scopes.includes('orbit777:write'),
          codeWriteEnabled: false,
          actor: oauthAuth.clientId || 'chatgpt-oauth',
          transport: 'mcp-remote',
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
            error: err instanceof Error ? err.message : 'Remote MCP transport error',
          });
        }
      }
      return;
    }

    // Local authenticated routes require static local Bearer token from ~/.config/orbit777/bridge.env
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

    // Local Streamable HTTP MCP endpoint (full 21-tool local profile)
    if (pathname === '/api/orbit-777/mcp') {
      try {
        const mcpServer = createOrbit777McpServer({
          profile: 'local',
          writeEnabled: true,
          codeWriteEnabled: true,
          actor: 'local-http-mcp',
          transport: 'mcp-http-local',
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

      if (pathname === '/api/chatgpt/website-check' && req.method === 'GET') {
        sendJson(res, 200, { ok: true, ...(await checkLocalWebsite()) });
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
            expectedRevision: body.expectedRevision,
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
        sendJson(res, 200, {
          ok: true,
          ...(await readWorkspaceFile(body.path, body.startLine, body.endLine)),
        });
        return;
      }

      if (pathname === '/api/chatgpt/files/edit' && req.method === 'POST') {
        const body = await readJsonBody(req);
        sendJson(res, 200, await editWorkspaceFile(body.path, body.target, body.replacement));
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
