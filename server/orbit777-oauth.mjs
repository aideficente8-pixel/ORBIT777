import * as fs from 'node:fs/promises';
import * as fsSync from 'node:fs';
import path from 'node:path';
import { homedir } from 'node:os';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { loadOwnerPasscode } from './orbit777-core.mjs';

export const OAUTH_STATE_FILE = path.join(
  homedir(),
  '.config',
  'orbit777',
  'oauth-state.json'
);

const ALLOWED_REDIRECT_HOSTS = new Set([
  'chatgpt.com',
  'chat.openai.com',
  'platform.openai.com',
  '127.0.0.1',
  'localhost',
]);

const SUPPORTED_SCOPES = ['orbit777:read', 'orbit777:write'];
const CODE_TTL_MS = 5 * 60 * 1000;
const ACCESS_TOKEN_TTL_SEC = 12 * 60 * 60;
const REFRESH_TOKEN_TTL_SEC = 30 * 24 * 60 * 60;

// In-memory short-lived authorization codes (5 min TTL, single-use)
const pendingAuthCodes = new Map();

let stateLock = Promise.resolve();
function withStateLock(fn) {
  const next = stateLock.then(fn, fn);
  stateLock = next.catch(() => {});
  return next;
}

function sha256Hex(value) {
  return createHash('sha256').update(String(value), 'utf8').digest('hex');
}

function sha256Base64Url(value) {
  return createHash('sha256').update(String(value), 'utf8').digest('base64url');
}

function safeEqualText(a, b) {
  const ha = createHash('sha256').update(String(a || ''), 'utf8').digest();
  const hb = createHash('sha256').update(String(b || ''), 'utf8').digest();
  return timingSafeEqual(ha, hb);
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function readOAuthState() {
  try {
    const raw = await fs.readFile(OAUTH_STATE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      version: 1,
      clients: parsed?.clients && typeof parsed.clients === 'object' ? parsed.clients : {},
      accessTokens:
        parsed?.accessTokens && typeof parsed.accessTokens === 'object'
          ? parsed.accessTokens
          : {},
      refreshTokens:
        parsed?.refreshTokens && typeof parsed.refreshTokens === 'object'
          ? parsed.refreshTokens
          : {},
    };
  } catch {
    return { version: 1, clients: {}, accessTokens: {}, refreshTokens: {} };
  }
}

async function saveOAuthState(state) {
  const dir = path.dirname(OAUTH_STATE_FILE);
  await fs.mkdir(dir, { recursive: true, mode: 0o700 });
  const now = Date.now();
  // Prune expired tokens on save
  for (const [k, v] of Object.entries(state.accessTokens)) {
    if (!v || v.expiresAt <= now) delete state.accessTokens[k];
  }
  for (const [k, v] of Object.entries(state.refreshTokens)) {
    if (!v || v.expiresAt <= now) delete state.refreshTokens[k];
  }
  const tmp = `${OAUTH_STATE_FILE}.tmp.${process.pid}.${Date.now()}`;
  await fs.writeFile(tmp, JSON.stringify(state, null, 2), { encoding: 'utf8', mode: 0o600 });
  await fs.rename(tmp, OAUTH_STATE_FILE);
  await fs.chmod(OAUTH_STATE_FILE, 0o600).catch(() => {});
}

export function isAllowedRedirectUri(rawUri) {
  try {
    const u = new URL(rawUri);
    const isLocal = u.hostname === '127.0.0.1' || u.hostname === 'localhost';
    if (!isLocal && u.protocol !== 'https:') return false;
    if (isLocal && u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    return ALLOWED_REDIRECT_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

function normalizeScopes(rawScope) {
  const parts = String(rawScope || '')
    .split(/\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const valid = parts.filter((s) => SUPPORTED_SCOPES.includes(s));
  return valid.length > 0 ? [...new Set(valid)] : ['orbit777:read', 'orbit777:write'];
}

export function getProtectedResourceMetadata(origin) {
  return {
    resource: `${origin}/api/orbit-777/mcp-remote`,
    authorization_servers: [origin],
    bearer_methods_supported: ['header'],
    scopes_supported: SUPPORTED_SCOPES,
    resource_name: 'ORBIT777 Live Workspace MCP',
  };
}

export function getAuthorizationServerMetadata(origin) {
  return {
    issuer: origin,
    authorization_endpoint: `${origin}/oauth/authorize`,
    token_endpoint: `${origin}/oauth/token`,
    registration_endpoint: `${origin}/oauth/register`,
    response_types_supported: ['code'],
    response_modes_supported: ['query'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    token_endpoint_auth_methods_supported: ['none', 'client_secret_post'],
    code_challenge_methods_supported: ['S256'],
    scopes_supported: SUPPORTED_SCOPES,
  };
}

export async function registerOAuthClient(body = {}) {
  const redirectUris = Array.isArray(body.redirect_uris) ? body.redirect_uris : [];
  if (redirectUris.length === 0 || !redirectUris.every(isAllowedRedirectUri)) {
    throw new Error(
      'Invalid redirect_uris: only ChatGPT (chatgpt.com / chat.openai.com / platform.openai.com) or localhost URIs are allowed'
    );
  }
  const clientName = String(body.client_name || 'ChatGPT MCP Client').trim().slice(0, 120);
  const tokenEndpointAuthMethod =
    body.token_endpoint_auth_method === 'client_secret_post'
      ? 'client_secret_post'
      : 'none';

  const clientId = `orbit777_cli_${randomBytes(12).toString('hex')}`;
  const clientSecret =
    tokenEndpointAuthMethod === 'client_secret_post'
      ? randomBytes(24).toString('hex')
      : undefined;

  return withStateLock(async () => {
    const state = await readOAuthState();
    const record = {
      client_id: clientId,
      client_name: clientName,
      redirect_uris: redirectUris,
      token_endpoint_auth_method: tokenEndpointAuthMethod,
      ...(clientSecret ? { client_secret_hash: sha256Hex(clientSecret) } : {}),
      created_at: new Date().toISOString(),
    };
    state.clients[clientId] = record;
    await saveOAuthState(state);

    return {
      client_id: clientId,
      ...(clientSecret ? { client_secret: clientSecret } : {}),
      client_id_issued_at: Math.floor(Date.now() / 1000),
      client_name: clientName,
      redirect_uris: redirectUris,
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: tokenEndpointAuthMethod,
    };
  });
}

export async function validateAuthorizeRequest(params) {
  const clientId = String(params.client_id || '').trim();
  const redirectUri = String(params.redirect_uri || '').trim();
  const responseType = String(params.response_type || '').trim();
  const codeChallenge = String(params.code_challenge || '').trim();
  const codeChallengeMethod = String(params.code_challenge_method || '').trim();
  const stateParam = String(params.state || '').trim();
  const resource = String(params.resource || '').trim();
  const scopes = normalizeScopes(params.scope);

  if (responseType !== 'code') {
    throw new Error('Unsupported response_type (only "code" is supported)');
  }
  if (!codeChallenge || codeChallengeMethod !== 'S256') {
    throw new Error('PKCE S256 (code_challenge + code_challenge_method=S256) is required');
  }
  if (!isAllowedRedirectUri(redirectUri)) {
    throw new Error('redirect_uri is not allowed');
  }

  const oauthState = await readOAuthState();
  const client = oauthState.clients[clientId];
  if (!client) {
    throw new Error('Unknown client_id (register first via /oauth/register)');
  }
  if (!Array.isArray(client.redirect_uris) || !client.redirect_uris.includes(redirectUri)) {
    throw new Error('redirect_uri does not match registered client');
  }

  return {
    client,
    clientId,
    redirectUri,
    codeChallenge,
    stateParam,
    resource,
    scopes,
  };
}

export function renderAuthorizePage(validated, errorMessage = '') {
  const scopesHtml = validated.scopes
    .map(
      (s) =>
        `<label style="display:flex;align-items:center;gap:8px;margin:6px 0;"><input type="checkbox" name="approved_scope" value="${escapeHtml(s)}" checked /><code>${escapeHtml(s)}</code></label>`
    )
    .join('');

  return `<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Autorizza connessione ORBIT777 MCP</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; background: #07090e; color: #e9eef8; display: flex; min-height: 100vh; align-items: center; justify-content: center; margin: 0; padding: 20px; }
    .card { width: 100%; max-width: 440px; background: #101522; border: 1px solid #26314a; border-radius: 14px; padding: 24px; box-shadow: 0 20px 50px rgba(0,0,0,0.45); }
    h1 { font-size: 20px; margin: 0 0 8px; }
    p { font-size: 14px; color: #a7b4cc; line-height: 1.5; }
    .meta { background: #0a0e17; border: 1px solid #1f2940; border-radius: 10px; padding: 12px; font-size: 13px; margin: 14px 0; }
    .err { background: #3b131c; border: 1px solid #f43f5e; color: #fecdd3; border-radius: 8px; padding: 10px; font-size: 13px; margin-bottom: 12px; }
    input[type=password] { width: 100%; box-sizing: border-box; padding: 10px 12px; border-radius: 8px; border: 1px solid #33415c; background: #0a0e17; color: #fff; font-size: 14px; margin: 8px 0 14px; }
    .actions { display: flex; gap: 10px; }
    button { flex: 1; padding: 11px 14px; border-radius: 9px; border: 0; font-weight: 700; cursor: pointer; font-size: 14px; }
    .approve { background: #a3e635; color: #07090e; }
    .deny { background: #1e2638; color: #cbd5e1; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Autorizza ORBIT777 MCP</h1>
    <p>Il client <strong>${escapeHtml(validated.client.client_name)}</strong> richiede accesso al perimetro remoto ORBIT777 (14 strumenti operativi; nessuna modifica diretta al codice sorgente).</p>
    ${errorMessage ? `<div class="err">${escapeHtml(errorMessage)}</div>` : ''}
    <form method="POST" action="/oauth/authorize">
      <input type="hidden" name="client_id" value="${escapeHtml(validated.clientId)}" />
      <input type="hidden" name="redirect_uri" value="${escapeHtml(validated.redirectUri)}" />
      <input type="hidden" name="response_type" value="code" />
      <input type="hidden" name="code_challenge" value="${escapeHtml(validated.codeChallenge)}" />
      <input type="hidden" name="code_challenge_method" value="S256" />
      <input type="hidden" name="state" value="${escapeHtml(validated.stateParam)}" />
      <input type="hidden" name="resource" value="${escapeHtml(validated.resource)}" />
      <div class="meta">
        <div><strong>Permessi richiesti:</strong></div>
        ${scopesHtml}
      </div>
      <label for="passcode" style="font-size:13px;font-weight:600;">Passcode locale (da <code>~/.config/orbit777/bridge.env</code>):</label>
      <input id="passcode" name="passcode" type="password" autocomplete="off" required />
      <div class="actions">
        <button class="deny" type="submit" name="decision" value="deny">Rifiuta</button>
        <button class="approve" type="submit" name="decision" value="approve">Autorizza</button>
      </div>
    </form>
  </div>
</body>
</html>`;
}

export async function issueAuthorizationCode(validated, passcode, approvedScopes) {
  const expected = loadOwnerPasscode();
  if (!expected || expected.length < 16) {
    throw new Error('Local passcode/token not configured in ~/.config/orbit777/bridge.env');
  }
  if (!safeEqualText(passcode, expected)) {
    throw new Error('Passcode non valido');
  }

  const scopes = normalizeScopes(
    Array.isArray(approvedScopes) ? approvedScopes.join(' ') : approvedScopes
  );
  const code = `orb777_code_${randomBytes(24).toString('hex')}`;
  pendingAuthCodes.set(code, {
    clientId: validated.clientId,
    redirectUri: validated.redirectUri,
    codeChallenge: validated.codeChallenge,
    scopes,
    resource: validated.resource,
    expiresAt: Date.now() + CODE_TTL_MS,
  });

  // Clean expired codes
  const now = Date.now();
  for (const [k, v] of pendingAuthCodes.entries()) {
    if (v.expiresAt <= now) pendingAuthCodes.delete(k);
  }

  return code;
}

export async function exchangeOAuthToken(params = {}) {
  const grantType = String(params.grant_type || '').trim();
  const clientId = String(params.client_id || '').trim();
  const clientSecret = String(params.client_secret || '').trim();

  return withStateLock(async () => {
    const state = await readOAuthState();
    const client = state.clients[clientId];
    if (!client) {
      throw new Error('invalid_client');
    }
    if (client.token_endpoint_auth_method === 'client_secret_post') {
      if (!clientSecret || !safeEqualText(sha256Hex(clientSecret), client.client_secret_hash)) {
        throw new Error('invalid_client');
      }
    }

    let scopes = ['orbit777:read'];
    if (grantType === 'authorization_code') {
      const code = String(params.code || '').trim();
      const redirectUri = String(params.redirect_uri || '').trim();
      const codeVerifier = String(params.code_verifier || '').trim();

      const record = pendingAuthCodes.get(code);
      pendingAuthCodes.delete(code);
      if (!record || record.expiresAt <= Date.now()) {
        throw new Error('invalid_grant: authorization code expired or unknown');
      }
      if (record.clientId !== clientId || record.redirectUri !== redirectUri) {
        throw new Error('invalid_grant: client_id or redirect_uri mismatch');
      }
      if (!codeVerifier || sha256Base64Url(codeVerifier) !== record.codeChallenge) {
        throw new Error('invalid_grant: PKCE code_verifier verification failed');
      }
      scopes = record.scopes;
    } else if (grantType === 'refresh_token') {
      const refreshToken = String(params.refresh_token || '').trim();
      const rtHash = sha256Hex(refreshToken);
      const existing = state.refreshTokens[rtHash];
      if (!existing || existing.expiresAt <= Date.now() || existing.clientId !== clientId) {
        throw new Error('invalid_grant: refresh token invalid or expired');
      }
      delete state.refreshTokens[rtHash];
      scopes = existing.scopes;
    } else {
      throw new Error('unsupported_grant_type');
    }

    const accessToken = `orb777_at_${randomBytes(32).toString('hex')}`;
    const newRefreshToken = `orb777_rt_${randomBytes(32).toString('hex')}`;
    const now = Date.now();

    state.accessTokens[sha256Hex(accessToken)] = {
      clientId,
      clientName: client.client_name,
      scopes,
      issuedAt: now,
      expiresAt: now + ACCESS_TOKEN_TTL_SEC * 1000,
    };
    state.refreshTokens[sha256Hex(newRefreshToken)] = {
      clientId,
      clientName: client.client_name,
      scopes,
      issuedAt: now,
      expiresAt: now + REFRESH_TOKEN_TTL_SEC * 1000,
    };
    await saveOAuthState(state);

    return {
      access_token: accessToken,
      token_type: 'Bearer',
      expires_in: ACCESS_TOKEN_TTL_SEC,
      refresh_token: newRefreshToken,
      scope: scopes.join(' '),
    };
  });
}

export function verifyOAuthAccessTokenSync(authHeader) {
  if (!authHeader || typeof authHeader !== 'string') {
    return { ok: false, reason: 'missing-header' };
  }
  const match = authHeader.trim().match(/^Bearer\s+(.+)$/i);
  if (!match || !match[1]?.trim()) {
    return { ok: false, reason: 'missing-header' };
  }
  const token = match[1].trim();
  const hash = sha256Hex(token);
  try {
    const raw = fsSync.readFileSync(OAUTH_STATE_FILE, 'utf8');
    const state = JSON.parse(raw);
    const rec = state?.accessTokens?.[hash];
    if (!rec) return { ok: false, reason: 'invalid-token' };
    if (rec.expiresAt <= Date.now()) return { ok: false, reason: 'expired-token' };
    return {
      ok: true,
      clientId: rec.clientId,
      clientName: rec.clientName,
      scopes: Array.isArray(rec.scopes) ? rec.scopes : ['orbit777:read'],
    };
  } catch {
    return { ok: false, reason: 'invalid-token' };
  }
}

export async function revokeTestClient(clientId) {
  return withStateLock(async () => {
    const state = await readOAuthState();
    delete state.clients[clientId];
    for (const [k, v] of Object.entries(state.accessTokens)) {
      if (v?.clientId === clientId) delete state.accessTokens[k];
    }
    for (const [k, v] of Object.entries(state.refreshTokens)) {
      if (v?.clientId === clientId) delete state.refreshTokens[k];
    }
    await saveOAuthState(state);
  });
}
