import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import {
  loadOwnerPasscode,
  ORBIT777_AUDIT_LOG_FILE,
  ORBIT777_DATA_FILE,
  ORBIT777_ROOT,
} from '../server/orbit777-core.mjs';
import { revokeTestClient } from '../server/orbit777-oauth.mjs';

const BASE_URL = 'http://127.0.0.1:5777';
const passcode = loadOwnerPasscode();
assert.ok(passcode.length >= 16, 'Passcode/token must be configured in ~/.config/orbit777/bridge.env');

const wsBefore = JSON.parse(await fs.readFile(ORBIT777_DATA_FILE, 'utf8'));
const revBefore = wsBefore.revision;
console.log(`Initial workspace revision (must remain unchanged): ${revBefore}`);

console.log('1. Checking loopback health & OAuth 2.1 discovery metadata...');
const healthRes = await fetch(`${BASE_URL}/api/orbit-777/bridge/health`);
assert.equal(healthRes.status, 200);
const health = await healthRes.json();
assert.equal(health.ok, true);
assert.equal(health.oauth21Ready, true);
console.log('   OK bridge/health oauth21Ready=true');

const prmRes = await fetch(`${BASE_URL}/.well-known/oauth-protected-resource`);
assert.equal(prmRes.status, 200);
const prm = await prmRes.json();
assert.ok(String(prm.resource).endsWith('/api/orbit-777/mcp-remote'));

const asRes = await fetch(`${BASE_URL}/.well-known/oauth-authorization-server`);
assert.equal(asRes.status, 200);
const asMeta = await asRes.json();
assert.ok(asMeta.code_challenge_methods_supported.includes('S256'));
console.log('   OK RFC 9728 + RFC 8414 metadata verified');

console.log('2. Checking unauthenticated 401 + WWW-Authenticate on /api/orbit-777/mcp-remote...');
const unauthRes = await fetch(`${BASE_URL}/api/orbit-777/mcp-remote`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: '{}',
});
assert.equal(unauthRes.status, 401);
const wwwAuth = unauthRes.headers.get('www-authenticate') || '';
assert.ok(wwwAuth.includes('resource_metadata='), '401 must include RFC 9728 WWW-Authenticate');
console.log('   OK 401 + WWW-Authenticate header:', wwwAuth);

console.log('3. Testing OAuth 2.1 + PKCE S256 + DCR flow (ephemeral client, cleaned up after)...');
const regRes = await fetch(`${BASE_URL}/oauth/register`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    client_name: 'ORBIT777 Read-Only Verifier',
    redirect_uris: ['http://127.0.0.1:5777/oauth-test-cb'],
    token_endpoint_auth_method: 'none',
  }),
});
assert.equal(regRes.status, 201);
const reg = await regRes.json();
const clientId = reg.client_id;
assert.ok(clientId);

try {
  const codeVerifier = randomBytes(32).toString('base64url');
  const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');
  const state = randomBytes(8).toString('hex');

  const authForm = new URLSearchParams({
    client_id: clientId,
    redirect_uri: 'http://127.0.0.1:5777/oauth-test-cb',
    response_type: 'code',
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    state,
    passcode,
    decision: 'approve',
    approved_scope: 'orbit777:read',
  });
  authForm.append('approved_scope', 'orbit777:write');

  const authRes = await fetch(`${BASE_URL}/oauth/authorize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: authForm.toString(),
    redirect: 'manual',
  });
  assert.equal(authRes.status, 302);
  const location = authRes.headers.get('location') || '';
  const locUrl = new URL(location);
  const code = locUrl.searchParams.get('code');
  assert.ok(code);
  assert.equal(locUrl.searchParams.get('state'), state);

  const tokenRes = await fetch(`${BASE_URL}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: clientId,
      redirect_uri: 'http://127.0.0.1:5777/oauth-test-cb',
      code,
      code_verifier: codeVerifier,
    }).toString(),
  });
  assert.equal(tokenRes.status, 200);
  const tokenJson = await tokenRes.json();
  assert.ok(tokenJson.access_token);
  console.log('   OK OAuth 2.1 + PKCE S256 token issued, scope:', tokenJson.scope);

  console.log('4. Testing /api/orbit-777/mcp-remote in READ-ONLY mode...');
  const remoteTransport = new StreamableHTTPClientTransport(
    new URL(`${BASE_URL}/api/orbit-777/mcp-remote`),
    {
      requestInit: {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      },
    }
  );
  const remoteClient = new Client({ name: 'orbit777-remote-ro-test', version: '1.1.0' });
  await remoteClient.connect(remoteTransport);
  const remoteList = await remoteClient.listTools();
  const remoteNames = remoteList.tools.map((t) => t.name);
  assert.equal(remoteNames.length, 14, `Expected 14 remote tools, got ${remoteNames.length}`);
  assert.ok(remoteNames.includes('orbit777_check_website'));
  assert.ok(remoteNames.includes('orbit777_workspace_summary'));
  assert.ok(!remoteNames.includes('orbit777_write_file'));
  assert.ok(!remoteNames.includes('orbit777_read_file'));
  assert.ok(!remoteNames.includes('orbit777_delete_task'));
  console.log('   OK mcp-remote exposes exactly 14 authorized tools (0 file/delete tools)');

  const rSum = JSON.parse((await remoteClient.callTool({ name: 'orbit777_workspace_summary', arguments: {} })).content[0].text);
  const rProj = JSON.parse((await remoteClient.callTool({ name: 'orbit777_list_projects', arguments: {} })).content[0].text);
  const rHand = JSON.parse((await remoteClient.callTool({ name: 'orbit777_list_handoffs_and_notes', arguments: { project: 'ORBIT777' } })).content[0].text);
  const rWeb = JSON.parse((await remoteClient.callTool({ name: 'orbit777_check_website', arguments: {} })).content[0].text);
  assert.equal(rSum.revision, revBefore);
  assert.ok(rProj.projects.some((p) => p.code === 'ORBIT777'));
  assert.ok(rHand.handoffs.length >= 1);
  assert.equal(rWeb.homepage.httpStatus, 200);
  assert.equal(rWeb.bridge.ok, true);
  console.log(`   OK read tools: rev=${rSum.revision}, projects=${rProj.projects.map((p) => p.code).join(',')}, web=200`);

  // Verify write guards reject unapproved / missing-revision calls WITHOUT mutating DB
  const unauthWrite = await remoteClient.callTool({
    name: 'orbit777_create_task',
    arguments: { projectId: 'ORBIT777', title: 'Should be rejected' },
  });
  assert.equal(unauthWrite.isError, true);
  assert.ok(unauthWrite.content[0].text.includes('EXPLICIT_AUTHORIZATION_REQUIRED'));

  const missingRevWrite = await remoteClient.callTool({
    name: 'orbit777_create_task',
    arguments: { projectId: 'ORBIT777', title: 'Should be rejected', userAuthorized: true },
  });
  assert.equal(missingRevWrite.isError, true);
  assert.ok(missingRevWrite.content[0].text.includes('REVISION_REQUIRED'));

  const blockedCodeRead = await remoteClient.callTool({
    name: 'orbit777_read_file',
    arguments: { path: 'package.json' },
  });
  assert.equal(blockedCodeRead.isError, true);
  assert.ok(blockedCodeRead.content[0].text.includes('not authorized'));
  console.log('   OK remote guards enforced: explicit auth, expectedRevision, and blocked file tools');

  await remoteClient.close();
} finally {
  await revokeTestClient(clientId);
}

console.log('5. Testing local stdio server/orbit777-mcp.mjs (21 tools incl. orbit777_check_website)...');
const stdioTransport = new StdioClientTransport({
  command: process.execPath,
  args: [path.join(ORBIT777_ROOT, 'server', 'orbit777-mcp.mjs')],
  cwd: ORBIT777_ROOT,
  env: { ...process.env, ORBIT777_ROOT, ORBIT777_MCP_WRITE_ENABLED: '0', ORBIT777_MCP_CODE_WRITE_ENABLED: '0' },
});
const stdioClient = new Client({ name: 'orbit777-stdio-ro-test', version: '1.1.0' });
await stdioClient.connect(stdioTransport);
const stdioNames = (await stdioClient.listTools()).tools.map((t) => t.name);
assert.equal(stdioNames.length, 21, `Expected 21 local stdio tools, got ${stdioNames.length}`);
assert.ok(stdioNames.includes('orbit777_check_website'));
const stdioWeb = JSON.parse((await stdioClient.callTool({ name: 'orbit777_check_website', arguments: {} })).content[0].text);
assert.equal(stdioWeb.homepage.httpStatus, 200);
await stdioClient.close();
console.log('   OK local stdio exposes 21 tools including native orbit777_check_website');

console.log('6. Verifying fixed plugin manifest & audit log & zero DB mutation...');
const pluginDir = path.join(
  process.env.HOME || '',
  '.codex/plugins/cache/created-by-me-remote/orbit-project-workflow/1.1.0'
);
const codexManifest = JSON.parse(await fs.readFile(path.join(pluginDir, '.codex-plugin/plugin.json'), 'utf8'));
const dotMcp = JSON.parse(await fs.readFile(path.join(pluginDir, '.mcp.json'), 'utf8'));
assert.equal(codexManifest.mcpServers, './.mcp.json');
assert.ok(dotMcp.mcpServers.orbit777.command);

const auditRaw = await fs.readFile(ORBIT777_AUDIT_LOG_FILE, 'utf8');
assert.ok(auditRaw.trim().split('\n').length >= 4, 'Audit log must record remote operations');

const wsAfter = JSON.parse(await fs.readFile(ORBIT777_DATA_FILE, 'utf8'));
assert.equal(wsAfter.revision, revBefore, 'Workspace revision MUST NOT change during read-only tests!');
console.log(`   OK workspace revision unchanged (${wsAfter.revision}), audit log active, plugin manifest fixed.`);
console.log('\nALL READ-ONLY ORBIT777 OAUTH 2.1 + MCP + PLUGIN CHECKS PASSED.');
