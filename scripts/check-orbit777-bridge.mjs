#!/usr/bin/env node
import assert from 'node:assert/strict';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { loadBridgeToken, ORBIT777_ROOT } from '../server/orbit777-core.mjs';

const BASE_URL = 'http://127.0.0.1:5777';
const token = loadBridgeToken();
assert.ok(token.length >= 24, 'Bridge token must be configured in ~/.config/orbit777/bridge.env');

console.log('1. Checking loopback HTTP health & OpenAPI schema...');
const healthRes = await fetch(`${BASE_URL}/api/orbit-777/bridge/health`);
assert.equal(healthRes.status, 200, 'Health endpoint must return 200');
const healthJson = await healthRes.json();
assert.equal(healthJson.ok, true);
assert.equal(healthJson.authConfigured, true);
console.log('   OK health:', healthJson.service, healthJson.mode);

const openApiRes = await fetch(`${BASE_URL}/api/chatgpt/openapi.json`);
assert.equal(openApiRes.status, 200, 'OpenAPI endpoint must return 200');
const openApiJson = await openApiRes.json();
assert.equal(openApiJson.openapi, '3.1.0');
console.log('   OK openapi paths:', Object.keys(openApiJson.paths).length);

console.log('2. Checking security guards (unauthorized rejection & cross-origin block)...');
const unauthRes = await fetch(`${BASE_URL}/api/chatgpt/projects`);
assert.equal(unauthRes.status, 401, 'Unauthenticated request must return 401');

const badTokenRes = await fetch(`${BASE_URL}/api/chatgpt/projects`, {
  headers: { Authorization: 'Bearer invalid-token-test' },
});
assert.equal(badTokenRes.status, 401, 'Invalid token must return 401');

const badOriginRes = await fetch(`${BASE_URL}/api/chatgpt/projects`, {
  headers: {
    Authorization: `Bearer ${token}`,
    Origin: 'https://evil.example.com',
  },
});
assert.equal(badOriginRes.status, 403, 'Cross-origin request must return 403');
console.log('   OK 401 unauth, 401 invalid token, 403 cross-origin');

console.log('3. Checking authenticated HTTP API read (projects, tasks, code)...');
const projRes = await fetch(`${BASE_URL}/api/chatgpt/projects`, {
  headers: { Authorization: `Bearer ${token}` },
});
assert.equal(projRes.status, 200);
const projJson = await projRes.json();
assert.equal(projJson.ok, true);
assert.ok(projJson.projects.some((p) => p.code === 'ORBIT777'), 'ORBIT777 project must exist');
console.log('   OK projects:', projJson.projects.map((p) => `${p.code}(${p.tasksTotal})`).join(', '));

const readFileRes = await fetch(`${BASE_URL}/api/chatgpt/files/read`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ path: 'package.json', startLine: 1, endLine: 20 }),
});
assert.equal(readFileRes.status, 200);
const readFileJson = await readFileRes.json();
assert.ok(readFileJson.content.includes('"name": "orbit-777"'));
console.log('   OK code read package.json');

const escapeRes = await fetch(`${BASE_URL}/api/chatgpt/files/read`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ path: '../../../.ssh/known_hosts' }),
});
assert.equal(escapeRes.status, 400, 'Path traversal must be blocked');
console.log('   OK path traversal blocked');

console.log('4. Checking stdio MCP server (Codex & Antigravity transport)...');
const stdioTransport = new StdioClientTransport({
  command: process.execPath,
  args: [path.join(ORBIT777_ROOT, 'server', 'orbit777-mcp.mjs')],
  cwd: ORBIT777_ROOT,
  env: {
    ...process.env,
    ORBIT777_ROOT,
    ORBIT777_MCP_WRITE_ENABLED: '1',
    ORBIT777_MCP_CODE_WRITE_ENABLED: '1',
  },
});
const stdioClient = new Client({ name: 'orbit777-verifier-stdio', version: '1.0.0' });
await stdioClient.connect(stdioTransport);
const toolsList = await stdioClient.listTools();
assert.ok(toolsList.tools.length >= 18, 'Expected >= 18 MCP tools');
console.log('   OK stdio MCP tools:', toolsList.tools.length);

const summaryRes = await stdioClient.callTool({
  name: 'orbit777_workspace_summary',
  arguments: {},
});
const summaryData = JSON.parse(summaryRes.content[0].text);
assert.equal(summaryData.app, 'ORBIT 777');

// Authorized write round-trip (create -> update -> delete smoke task, restoring exact task count)
const createdRes = await stdioClient.callTool({
  name: 'orbit777_create_task',
  arguments: {
    projectId: 'ORBIT777',
    title: '__BRIDGE_CONNECTIVITY_CHECK__',
    description: 'Automated ephemeral smoke test task',
    priority: 'Bassa',
    status: 'Da iniziare',
  },
});
const createdData = JSON.parse(createdRes.content[0].text);
const tempTaskId = createdData.result.id;
assert.ok(tempTaskId, 'Created task must have id');

const updatedRes = await stdioClient.callTool({
  name: 'orbit777_update_task',
  arguments: {
    taskId: tempTaskId,
    status: 'Completato',
    notes: 'Verified read/write round-trip',
  },
});
const updatedData = JSON.parse(updatedRes.content[0].text);
assert.equal(updatedData.result.status, 'Completato');

const deletedRes = await stdioClient.callTool({
  name: 'orbit777_delete_task',
  arguments: {
    taskId: tempTaskId,
    confirm: true,
  },
});
const deletedData = JSON.parse(deletedRes.content[0].text);
assert.equal(deletedData.result.deletedId, tempTaskId);
console.log('   OK stdio MCP task write/update/delete round-trip (cleaned up)');

await stdioClient.close();

console.log('5. Checking Streamable HTTP MCP (/api/orbit-777/mcp) with Bearer auth...');
const httpTransport = new StreamableHTTPClientTransport(
  new URL(`${BASE_URL}/api/orbit-777/mcp`),
  {
    requestInit: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  }
);
const httpClient = new Client({ name: 'orbit777-verifier-http', version: '1.0.0' });
await httpClient.connect(httpTransport);
const httpTools = await httpClient.listTools();
assert.equal(httpTools.tools.length, toolsList.tools.length);
const httpProj = await httpClient.callTool({
  name: 'orbit777_list_projects',
  arguments: {},
});
const httpProjData = JSON.parse(httpProj.content[0].text);
assert.ok(httpProjData.projects.some((p) => p.code === 'ORBIT777'));
await httpClient.close();
console.log('   OK Streamable HTTP MCP tools:', httpTools.tools.length);

console.log('\nALL ORBIT 777 CONNECTION & SECURITY TESTS PASSED.');
