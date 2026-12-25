import * as fs from 'node:fs/promises';
import * as fsSync from 'node:fs';
import path from 'node:path';
import { homedir } from 'node:os';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const ORBIT777_ROOT = path.resolve(
  process.env.ORBIT777_ROOT || path.resolve(__dirname, '..')
);

export const ORBIT777_DATA_FILE = path.resolve(
  process.env.ORBIT777_DATA_FILE || path.join(ORBIT777_ROOT, 'data', 'workspace.json')
);

export const ORBIT777_BACKUP_DIR = path.join(path.dirname(ORBIT777_DATA_FILE), 'backups');

export const ORBIT777_STAGING_FILE = path.join(
  path.dirname(ORBIT777_DATA_FILE),
  'chatgpt-staging.json'
);

export const ORBIT777_AUDIT_LOG_FILE = path.join(
  path.dirname(ORBIT777_DATA_FILE),
  'mcp-audit.jsonl'
);

export const ORBIT777_BASE_URL = (
  process.env.ORBIT777_BASE_URL || 'http://127.0.0.1:5777'
).replace(/\/+$/, '');

export const BRIDGE_ENV_FILE = path.join(
  homedir(),
  '.config',
  'orbit777',
  'bridge.env'
);

const SHARED_RESOURCES_FILE = path.join(
  homedir(),
  'Library',
  'Application Support',
  'Orbit',
  'shared-workspace-v1',
  'workspace.json'
);

const VALID_PRIORITIES = new Set(['Critica', 'Alta', 'Media', 'Bassa']);
const VALID_STATUSES = new Set(['Da iniziare', 'In corso', 'Completato']);
const MAX_BACKUPS = 10;
const MAX_FILE_READ_BYTES = 256 * 1024;
const MAX_FILE_WRITE_BYTES = 512 * 1024;

let writeChain = Promise.resolve();

function withWriteLock(fn) {
  const next = writeChain.then(fn, fn);
  writeChain = next.catch(() => {});
  return next;
}

export function loadEnvValueFromBridgeFile(targetKey) {
  if (process.env[targetKey]?.trim()) {
    return process.env[targetKey].trim();
  }
  try {
    const raw = fsSync.readFileSync(BRIDGE_ENV_FILE, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if (key === targetKey && val) {
        return val;
      }
    }
  } catch {
    // Env file missing
  }
  return '';
}

export function loadBridgeToken() {
  return loadEnvValueFromBridgeFile('ORBIT777_BRIDGE_TOKEN');
}

export function loadOwnerPasscode() {
  return (
    loadEnvValueFromBridgeFile('ORBIT777_OAUTH_PASSCODE') ||
    loadEnvValueFromBridgeFile('ORBIT777_BRIDGE_TOKEN')
  );
}

export async function appendAuditLog(entry = {}) {
  try {
    const record = {
      at: new Date().toISOString(),
      transport: String(entry.transport || 'unknown'),
      actor: String(entry.actor || 'unknown'),
      tool: String(entry.tool || 'unknown'),
      ok: Boolean(entry.ok),
      ...(entry.revisionBefore !== undefined ? { revisionBefore: entry.revisionBefore } : {}),
      ...(entry.revisionAfter !== undefined ? { revisionAfter: entry.revisionAfter } : {}),
      ...(entry.projectId ? { projectId: String(entry.projectId) } : {}),
      ...(entry.taskId ? { taskId: String(entry.taskId) } : {}),
      ...(entry.error ? { error: String(entry.error).slice(0, 300) } : {}),
    };
    await fs.mkdir(path.dirname(ORBIT777_AUDIT_LOG_FILE), { recursive: true });
    await fs.appendFile(ORBIT777_AUDIT_LOG_FILE, JSON.stringify(record) + '\n', {
      encoding: 'utf8',
      mode: 0o600,
    });
  } catch {
    // Non-fatal audit write failure
  }
}

export async function checkLocalWebsite() {
  async function probe(route, mode) {
    try {
      const res = await fetch(`${ORBIT777_BASE_URL}${route}`, {
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
        headers: {
          Accept: mode === 'html' ? 'text/html' : 'application/json',
        },
      });
      if (!res.ok) {
        return { httpStatus: res.status, ok: false };
      }
      if (mode === 'html') {
        const body = await res.text();
        const match = body.match(/<title\b[^>]*>([^<]*)<\/title>/i);
        return {
          httpStatus: res.status,
          ok: true,
          title: match?.[1]?.trim() || null,
          contentType: res.headers.get('content-type') || null,
        };
      }
      const body = await res.json();
      return {
        httpStatus: res.status,
        ok: body?.ok === true,
        service: body?.service || null,
        mode: body?.mode || null,
        authConfigured: body?.authConfigured === true,
      };
    } catch {
      return { ok: false, error: 'Local service unreachable or invalid response' };
    }
  }

  const [homepage, bridge] = await Promise.all([
    probe('/', 'html'),
    probe('/api/orbit-777/bridge/health', 'json'),
  ]);

  return {
    url: `${ORBIT777_BASE_URL}/`,
    homepage,
    bridge,
    visualInspection: false,
    checkedAt: new Date().toISOString(),
  };
}

export function verifyBearerToken(authHeader) {
  const expected = loadBridgeToken();
  if (!expected || expected.length < 24) {
    return { ok: false, reason: 'not-configured' };
  }
  if (!authHeader || typeof authHeader !== 'string') {
    return { ok: false, reason: 'missing-header' };
  }
  const match = authHeader.trim().match(/^Bearer\s+(.+)$/i);
  if (!match || !match[1]?.trim()) {
    return { ok: false, reason: 'missing-header' };
  }
  const supplied = match[1].trim();
  const a = createHash('sha256').update(expected, 'utf8').digest();
  const b = createHash('sha256').update(supplied, 'utf8').digest();
  return timingSafeEqual(a, b)
    ? { ok: true, reason: 'ok' }
    : { ok: false, reason: 'invalid-token' };
}

export async function readWorkspace() {
  const raw = await fs.readFile(ORBIT777_DATA_FILE, 'utf8');
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid ORBIT 777 workspace.json structure');
  }
  if (!Array.isArray(parsed.projects)) parsed.projects = [];
  if (!Array.isArray(parsed.tasks)) parsed.tasks = [];
  if (!parsed.studioProjects || typeof parsed.studioProjects !== 'object') {
    parsed.studioProjects = {};
  }
  return parsed;
}

async function createPreWriteBackup(currentRaw, currentRev) {
    await fs.mkdir(ORBIT777_BACKUP_DIR, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const name = `workspace.rev${currentRev || 0}.${stamp}.json`;
    await fs.writeFile(path.join(ORBIT777_BACKUP_DIR, name), currentRaw, 'utf8');

    const files = (await fs.readdir(ORBIT777_BACKUP_DIR))
      .filter((f) => f.startsWith('workspace.') && f.endsWith('.json'))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    while (files.length > MAX_BACKUPS) {
      const oldest = files.shift();
      if (oldest) {
        await fs.unlink(path.join(ORBIT777_BACKUP_DIR, oldest)).catch(() => {});
      }
    }
}

export async function mutateWorkspace(mutator, options = {}) {
  return withWriteLock(async () => {
    const currentRaw = await fs.readFile(ORBIT777_DATA_FILE, 'utf8');
    const ws = JSON.parse(currentRaw);
    if (!Array.isArray(ws.projects)) ws.projects = [];
    if (!Array.isArray(ws.tasks)) ws.tasks = [];
    if (!ws.studioProjects || typeof ws.studioProjects !== 'object') {
      ws.studioProjects = {};
    }

    const currentRev = Number(ws.revision) || 0;
    if (options.expectedRevision !== undefined && options.expectedRevision !== null) {
      const expected = Number(options.expectedRevision);
      if (!Number.isInteger(expected) || expected !== currentRev) {
        throw new Error(
          `REVISION_CONFLICT: expected revision ${options.expectedRevision}, but live revision is ${currentRev}. Re-read workspace state before writing.`
        );
      }
    }

    const result = await mutator(ws);

    await createPreWriteBackup(currentRaw, currentRev);

    const nextRev = currentRev + 1;
    ws.revision = nextRev;
    ws.updatedAt = new Date().toISOString();

    const tmpPath = `${ORBIT777_DATA_FILE}.tmp.${process.pid}.${Date.now()}`;
    await fs.writeFile(tmpPath, JSON.stringify(ws, null, 2), 'utf8');
    await fs.rename(tmpPath, ORBIT777_DATA_FILE);

    return {
      revisionBefore: currentRev,
      revision: nextRev,
      updatedAt: ws.updatedAt,
      result,
    };
  });
}

export async function restoreWorkspaceBackup(filename, expectedRevision) {
  if (!/^workspace\.rev\d+\.[\dT-]+Z\.json$/.test(filename)) throw new Error('Backup non valido');
  const raw = await fs.readFile(path.join(ORBIT777_BACKUP_DIR, filename), 'utf8');
  const backup = JSON.parse(raw);
  if (!Array.isArray(backup.projects) || !Array.isArray(backup.tasks)) throw new Error('Backup incompleto');
  return mutateWorkspace((ws) => {
    for (const key of Object.keys(ws)) delete ws[key];
    Object.assign(ws, backup);
    return { restored: filename };
  }, { expectedRevision });
}

function findProjectInWs(ws, projectIdOrCode) {
  const key = String(projectIdOrCode || '').trim();
  if (!key) return null;
  const lower = key.toLowerCase();
  return (
    ws.projects.find((p) => p.id === key) ||
    ws.projects.find((p) => String(p.code || '').toLowerCase() === lower) ||
    ws.projects.find((p) => String(p.name || '').toLowerCase() === lower) ||
    null
  );
}

function ensureStudioProject(ws, projectId) {
  if (!ws.studioProjects[projectId]) {
    ws.studioProjects[projectId] = {
      checkpoint: '',
      nextTaskId: '',
      lastTaskId: '',
      lastOpened: new Date().toISOString(),
      entries: [],
      prompts: [],
      resources: [],
    };
  }
  const sp = ws.studioProjects[projectId];
  if (!Array.isArray(sp.entries)) sp.entries = [];
  if (!Array.isArray(sp.prompts)) sp.prompts = [];
  if (!Array.isArray(sp.resources)) sp.resources = [];
  return sp;
}

export async function getWorkspaceSummary() {
  const ws = await readWorkspace();
  const projects = ws.projects.map((p) => {
    const pTasks = ws.tasks.filter((t) => t.projectId === p.id);
    const done = pTasks.filter((t) => t.status === 'Completato').length;
    const inProgress = pTasks.filter((t) => t.status === 'In corso').length;
    const todo = pTasks.filter((t) => t.status === 'Da iniziare').length;
    const sp = ws.studioProjects[p.id];
    return {
      id: p.id,
      code: p.code,
      name: p.name,
      priority: p.priority,
      active: p.active !== false,
      tasksTotal: pTasks.length,
      tasksDone: done,
      tasksInProgress: inProgress,
      tasksTodo: todo,
      completionPct: pTasks.length ? Math.round((done / pTasks.length) * 100) : 0,
      notesCount: Array.isArray(sp?.entries) ? sp.entries.length : 0,
      handoffsCount: Array.isArray(sp?.prompts) ? sp.prompts.length : 0,
    };
  });

  return {
    app: 'ORBIT 777',
    rootPath: ORBIT777_ROOT,
    dataFile: ORBIT777_DATA_FILE,
    baseUrl: ORBIT777_BASE_URL,
    revision: ws.revision,
    updatedAt: ws.updatedAt,
    projectsCount: projects.length,
    tasksCount: ws.tasks.length,
    projects,
  };
}

export async function listProjects() {
  const summary = await getWorkspaceSummary();
  return {
    revision: summary.revision,
    updatedAt: summary.updatedAt,
    projects: summary.projects,
  };
}

export async function getProjectDetail(projectIdOrCode, { includeTasks = true } = {}) {
  const ws = await readWorkspace();
  const project = findProjectInWs(ws, projectIdOrCode);
  if (!project) {
    throw new Error(`Project not found: ${projectIdOrCode}`);
  }
  const tasks = ws.tasks.filter((t) => t.projectId === project.id);
  const studio = ws.studioProjects[project.id] || {
    checkpoint: '',
    entries: [],
    prompts: [],
    resources: [],
  };
  return {
    revision: ws.revision,
    updatedAt: ws.updatedAt,
    project,
    stats: {
      totalTasks: tasks.length,
      completedTasks: tasks.filter((t) => t.status === 'Completato').length,
      inProgressTasks: tasks.filter((t) => t.status === 'In corso').length,
      todoTasks: tasks.filter((t) => t.status === 'Da iniziare').length,
    },
    tasks: includeTasks
      ? tasks.map((t) => ({
          id: t.id,
          parentId: t.parentId,
          wbsCode: t.wbsCode,
          title: t.title,
          priority: t.priority,
          status: t.status,
          progressPercentage: t.progressPercentage,
          owner: t.owner,
          formApproved: Boolean(t.formApproved),
        }))
      : undefined,
    studioEntriesCount: Array.isArray(studio.entries) ? studio.entries.length : 0,
    studioPromptsCount: Array.isArray(studio.prompts) ? studio.prompts.length : 0,
    recentEntries: (studio.entries || []).slice(-10),
    recentHandoffs: (studio.prompts || []).slice(-10),
  };
}

export async function updateProject(projectIdOrCode, patch = {}) {
  return mutateWorkspace((ws) => {
    const project = findProjectInWs(ws, projectIdOrCode);
    if (!project) {
      throw new Error(`Project not found: ${projectIdOrCode}`);
    }
    if (typeof patch.name === 'string' && patch.name.trim()) {
      project.name = patch.name.trim();
    }
    if (typeof patch.description === 'string') {
      project.description = patch.description.trim();
    }
    if (typeof patch.desiredOutcome === 'string') {
      project.desiredOutcome = patch.desiredOutcome.trim();
    }
    if (typeof patch.color === 'string' && patch.color.trim()) {
      project.color = patch.color.trim();
    }
    if (typeof patch.priority === 'string') {
      if (!VALID_PRIORITIES.has(patch.priority)) {
        throw new Error(`Invalid priority: ${patch.priority}`);
      }
      project.priority = patch.priority;
    }
    if (typeof patch.active === 'boolean') {
      project.active = patch.active;
    }
    return project;
  }, { expectedRevision: patch.expectedRevision });
}

export async function listTasks(filters = {}) {
  const ws = await readWorkspace();
  let tasks = ws.tasks;

  if (filters.projectId || filters.projectCode) {
    const project = findProjectInWs(ws, filters.projectId || filters.projectCode);
    if (!project) {
      throw new Error(`Project not found: ${filters.projectId || filters.projectCode}`);
    }
    tasks = tasks.filter((t) => t.projectId === project.id);
  }
  if (filters.status) {
    tasks = tasks.filter((t) => t.status === filters.status);
  }
  if (filters.priority) {
    tasks = tasks.filter((t) => t.priority === filters.priority);
  }
  if (filters.parentId !== undefined) {
    const targetParent = filters.parentId === 'null' ? null : filters.parentId;
    tasks = tasks.filter((t) => t.parentId === targetParent);
  }
  if (filters.query && String(filters.query).trim()) {
    const q = String(filters.query).trim().toLowerCase();
    tasks = tasks.filter(
      (t) =>
        String(t.title || '').toLowerCase().includes(q) ||
        String(t.description || '').toLowerCase().includes(q) ||
        String(t.wbsCode || '').toLowerCase().includes(q) ||
        String(t.notes || '').toLowerCase().includes(q)
    );
  }

  const limit = Math.min(Math.max(Number(filters.limit) || 100, 1), 500);
  const sliced = tasks.slice(0, limit).map((t) => ({
    id: t.id,
    projectId: t.projectId,
    parentId: t.parentId,
    wbsCode: t.wbsCode,
    title: t.title,
    description: t.description,
    priority: t.priority,
    status: t.status,
    progressPercentage: t.progressPercentage,
    owner: t.owner,
    dueDate: t.dueDate,
    formApproved: Boolean(t.formApproved),
    checklistCount: Array.isArray(t.checklist) ? t.checklist.length : 0,
    checklistDone: Array.isArray(t.checklist)
      ? t.checklist.filter((c) => c.done).length
      : 0,
  }));

  return {
    revision: ws.revision,
    totalMatched: tasks.length,
    returned: sliced.length,
    tasks: sliced,
  };
}

export async function getTaskDetail(taskId) {
  const ws = await readWorkspace();
  const task = ws.tasks.find((t) => t.id === taskId);
  if (!task) {
    throw new Error(`Task not found: ${taskId}`);
  }
  const children = ws.tasks
    .filter((t) => t.parentId === task.id)
    .map((c) => ({
      id: c.id,
      wbsCode: c.wbsCode,
      title: c.title,
      status: c.status,
      priority: c.priority,
    }));
  return {
    revision: ws.revision,
    task,
    children,
  };
}

export async function createTask(input = {}) {
  const title = String(input.title || '').trim();
  if (!title) throw new Error('Task title is required');

  const priority = input.priority || 'Media';
  if (!VALID_PRIORITIES.has(priority)) {
    throw new Error(`Invalid priority: ${priority}`);
  }
  const status = input.status || 'Da iniziare';
  if (!VALID_STATUSES.has(status)) {
    throw new Error(`Invalid status: ${status}`);
  }

  return mutateWorkspace((ws) => {
    const project = findProjectInWs(ws, input.projectId || input.projectCode);
    if (!project) {
      throw new Error(`Project not found: ${input.projectId || input.projectCode}`);
    }

    let parentId = input.parentId ?? null;
    if (parentId !== null) {
      const parent = ws.tasks.find(
        (t) => t.id === parentId && t.projectId === project.id
      );
      if (!parent) {
        throw new Error(`Parent task ${parentId} not found in project ${project.id}`);
      }
    }

    const siblings = ws.tasks.filter(
      (t) => t.projectId === project.id && t.parentId === parentId
    );
    let wbsCode = String(input.wbsCode || '').trim();
    if (!wbsCode) {
      if (parentId) {
        const parent = ws.tasks.find((t) => t.id === parentId);
        wbsCode = `${parent?.wbsCode || '1'}.${siblings.length + 1}`;
      } else {
        wbsCode = String(siblings.length + 1);
      }
    }

    const checklist = Array.isArray(input.checklist)
      ? input.checklist
          .map((item, idx) => {
            if (typeof item === 'string') {
              return { id: `chk-${Date.now()}-${idx}`, text: item.trim(), done: false };
            }
            return {
              id: item?.id || `chk-${Date.now()}-${idx}`,
              text: String(item?.text || '').trim(),
              done: Boolean(item?.done),
            };
          })
          .filter((c) => c.text)
      : [];

    const newTask = {
      id: String(input.id || '').trim() || `task-${randomUUID().slice(0, 8)}`,
      projectId: project.id,
      parentId,
      wbsCode,
      title,
      description: String(input.description || '').trim(),
      priority,
      status,
      progressPercentage:
        typeof input.progressPercentage === 'number'
          ? Math.max(0, Math.min(100, Math.round(input.progressPercentage)))
          : status === 'Completato'
            ? 100
            : status === 'In corso'
              ? 50
              : 0,
      owner: String(input.owner || 'ORBIT 777 · Shared Agent').trim(),
      notes: String(input.notes || '').trim(),
      checklist,
      ...(input.dueDate ? { dueDate: String(input.dueDate).trim() } : {}),
      ...(input.category ? { category: String(input.category).trim() } : {}),
      formApproved: Boolean(input.formApproved),
      formContent:
        input.formContent && typeof input.formContent === 'object'
          ? input.formContent
          : {},
    };

    if (ws.tasks.some((t) => t.id === newTask.id)) {
      throw new Error(`Task id already exists: ${newTask.id}`);
    }

    ws.tasks.push(newTask);
    return newTask;
  }, { expectedRevision: input.expectedRevision });
}

export async function updateTask(taskId, patch = {}) {
  return mutateWorkspace((ws) => {
    const task = ws.tasks.find((t) => t.id === taskId);
    if (!task) {
      throw new Error(`Task not found: ${taskId}`);
    }
    if (typeof patch.title === 'string' && patch.title.trim()) {
      task.title = patch.title.trim();
    }
    if (typeof patch.description === 'string') {
      task.description = patch.description.trim();
    }
    if (typeof patch.notes === 'string') {
      task.notes = patch.notes;
    }
    if (typeof patch.owner === 'string' && patch.owner.trim()) {
      task.owner = patch.owner.trim();
    }
    if (typeof patch.wbsCode === 'string' && patch.wbsCode.trim()) {
      task.wbsCode = patch.wbsCode.trim();
    }
    if (typeof patch.dueDate === 'string') {
      task.dueDate = patch.dueDate.trim();
    }
    if (typeof patch.priority === 'string') {
      if (!VALID_PRIORITIES.has(patch.priority)) {
        throw new Error(`Invalid priority: ${patch.priority}`);
      }
      task.priority = patch.priority;
    }
    if (typeof patch.status === 'string') {
      if (!VALID_STATUSES.has(patch.status)) {
        throw new Error(`Invalid status: ${patch.status}`);
      }
      task.status = patch.status;
      if (patch.progressPercentage === undefined) {
        if (patch.status === 'Completato') task.progressPercentage = 100;
        else if (patch.status === 'Da iniziare') task.progressPercentage = 0;
        else if (task.progressPercentage === 0 || task.progressPercentage === 100) {
          task.progressPercentage = 50;
        }
      }
    }
    if (typeof patch.progressPercentage === 'number') {
      task.progressPercentage = Math.max(
        0,
        Math.min(100, Math.round(patch.progressPercentage))
      );
    }
    if (typeof patch.formApproved === 'boolean') {
      task.formApproved = patch.formApproved;
    }
    if (Array.isArray(patch.checklist)) {
      task.checklist = patch.checklist
        .map((item, idx) => {
          if (typeof item === 'string') {
            return { id: `chk-${Date.now()}-${idx}`, text: item.trim(), done: false };
          }
          return {
            id: item?.id || `chk-${Date.now()}-${idx}`,
            text: String(item?.text || '').trim(),
            done: Boolean(item?.done),
          };
        })
        .filter((c) => c.text);
    }
    if (patch.formContent && typeof patch.formContent === 'object') {
      task.formContent = {
        ...(task.formContent || {}),
        ...patch.formContent,
      };
    }
    return task;
  }, { expectedRevision: patch.expectedRevision });
}

export async function deleteTask(taskId, { confirm = false, expectedRevision } = {}) {
  if (!confirm) {
    throw new Error('Deletion requires confirm: true');
  }
  return mutateWorkspace((ws) => {
    const idx = ws.tasks.findIndex((t) => t.id === taskId);
    if (idx === -1) {
      throw new Error(`Task not found: ${taskId}`);
    }
    const [removed] = ws.tasks.splice(idx, 1);
    return { deletedId: removed.id, title: removed.title };
  }, { expectedRevision });
}

export async function listStudioData(projectIdOrCode) {
  const ws = await readWorkspace();
  const project = findProjectInWs(ws, projectIdOrCode);
  if (!project) {
    throw new Error(`Project not found: ${projectIdOrCode}`);
  }
  const sp = ws.studioProjects[project.id] || {
    checkpoint: '',
    entries: [],
    prompts: [],
    resources: [],
  };
  return {
    revision: ws.revision,
    projectId: project.id,
    projectCode: project.code,
    checkpoint: sp.checkpoint || '',
    entries: sp.entries || [],
    handoffs: sp.prompts || [],
    resources: sp.resources || [],
  };
}

export async function addStudioEntry(projectIdOrCode, input = {}) {
  const text = String(input.text || '').trim();
  if (!text) throw new Error('Entry text is required');
  return mutateWorkspace((ws) => {
    const project = findProjectInWs(ws, projectIdOrCode);
    if (!project) {
      throw new Error(`Project not found: ${projectIdOrCode}`);
    }
    const sp = ensureStudioProject(ws, project.id);
    const entry = {
      id: `note-${randomUUID().slice(0, 8)}`,
      ...(input.title ? { title: String(input.title).trim() } : {}),
      kind: String(input.kind || 'Nota').trim(),
      text,
      at: new Date().toISOString(),
      tags: Array.isArray(input.tags)
        ? input.tags.map((t) => String(t).trim()).filter(Boolean)
        : [],
      confirmedToForm: Boolean(input.confirmedToForm),
    };
    sp.entries.push(entry);
    sp.lastOpened = entry.at;
    return entry;
  }, { expectedRevision: input.expectedRevision });
}

export async function addAiHandoff(projectIdOrCode, input = {}) {
  const text = String(input.text || '').trim();
  if (!text) throw new Error('Handoff text is required');
  return mutateWorkspace((ws) => {
    const project = findProjectInWs(ws, projectIdOrCode);
    if (!project) {
      throw new Error(`Project not found: ${projectIdOrCode}`);
    }
    const sp = ensureStudioProject(ws, project.id);
    const handoff = {
      id: `handoff-${randomUUID().slice(0, 8)}`,
      title: String(input.title || 'AI Handoff').trim(),
      aiModel: String(input.aiModel || 'ChatGPT / Codex').trim(),
      text,
      createdAt: new Date().toISOString(),
    };
    sp.prompts.unshift(handoff);
    sp.lastOpened = handoff.createdAt;
    return handoff;
  }, { expectedRevision: input.expectedRevision });
}

export async function listStagedProposals(statusFilter = '') {
  try {
    const raw = await fs.readFile(ORBIT777_STAGING_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    let proposals = Array.isArray(parsed?.proposals) ? parsed.proposals : [];
    if (statusFilter) {
      proposals = proposals.filter((p) => p.status === statusFilter);
    }
    return { count: proposals.length, proposals };
  } catch {
    return { count: 0, proposals: [] };
  }
}

export async function stageProposal(input = {}) {
  return withWriteLock(async () => {
    let store = { version: 1, proposals: [] };
    try {
      const raw = await fs.readFile(ORBIT777_STAGING_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.proposals)) store = parsed;
    } catch {
      // First proposal
    }

    const now = new Date().toISOString();
    const proposal = {
      id: `prop-${randomUUID().slice(0, 8)}`,
      idempotencyKey: input.idempotencyKey ? String(input.idempotencyKey).trim() : undefined,
      receivedAt: now,
      updatedAt: now,
      status: 'pending',
      mode: input.mode === 'create-project' ? 'create-project' : 'update-project',
      targetProjectId: String(input.targetProjectId || 'orbit-777-master-project').trim(),
      sourceClient: String(input.sourceClient || 'ChatGPT').trim(),
      title: String(input.title || 'Proposta ChatGPT').trim(),
      summary: String(input.summary || input.rawText || '').trim(),
      tasks: Array.isArray(input.tasks) ? input.tasks : [],
      notes: Array.isArray(input.notes) ? input.notes : [],
    };

    if (proposal.idempotencyKey) {
      const existing = store.proposals.find(
        (p) => p.idempotencyKey === proposal.idempotencyKey
      );
      if (existing) {
        return { duplicate: true, proposal: existing };
      }
    }

    store.proposals.unshift(proposal);
    if (store.proposals.length > 100) {
      store.proposals = store.proposals.slice(0, 100);
    }

    const tmp = `${ORBIT777_STAGING_FILE}.tmp.${process.pid}.${Date.now()}`;
    await fs.writeFile(tmp, JSON.stringify(store, null, 2), 'utf8');
    await fs.rename(tmp, ORBIT777_STAGING_FILE);
    return { duplicate: false, proposal };
  });
}

// ========================================================
// SAFE JAILED WORKSPACE FILE OPERATIONS (CODE CONSULTATION & EDITS)
// ========================================================

const BLOCKED_SEGMENTS = new Set(['node_modules', '.git', 'dist', '.DS_Store']);

function isSensitiveFilename(relPath) {
  const norm = relPath.replace(/\\/g, '/');
  const base = path.basename(norm).toLowerCase();
  if (base === '.env' || base.startsWith('.env.')) return true;
  if (base.includes('secret') || base.includes('token') || base.includes('credential')) {
    return true;
  }
  if (base.endsWith('.pem') || base.endsWith('.key') || base.endsWith('.p12')) {
    return true;
  }
  return false;
}

export async function resolveSafeWorkspacePath(relPath, { forWrite = false } = {}) {
  const cleaned = String(relPath || '.').replace(/^\/+/, '');
  const resolved = path.resolve(ORBIT777_ROOT, cleaned);
  const rootWithSep = ORBIT777_ROOT.endsWith(path.sep)
    ? ORBIT777_ROOT
    : ORBIT777_ROOT + path.sep;

  if (resolved !== ORBIT777_ROOT && !resolved.startsWith(rootWithSep)) {
    throw new Error('Access denied: path escapes ORBIT 777 workspace');
  }

  const relative = path.relative(ORBIT777_ROOT, resolved);
  const parts = relative ? relative.split(path.sep) : [];
  for (const seg of parts) {
    if (BLOCKED_SEGMENTS.has(seg)) {
      throw new Error(`Access denied: blocked directory (${seg})`);
    }
  }
  if (relative && isSensitiveFilename(relative)) {
    throw new Error('Access denied: sensitive credential/env file');
  }

  if (forWrite) {
    const normRel = relative.replace(/\\/g, '/');
    if (
      normRel === 'data/workspace.json' ||
      normRel.startsWith('data/backups/') ||
      normRel === 'data/chatgpt-staging.json'
    ) {
      throw new Error(
        'Direct raw write to workspace data files is blocked; use structured project/task/handoff tools.'
      );
    }
  }

  // Verify existing path or parent directory does not symlink outside ORBIT777_ROOT
  const realRoot = await fs.realpath(ORBIT777_ROOT);
  const checkTarget = fsSync.existsSync(resolved) ? resolved : path.dirname(resolved);
  if (fsSync.existsSync(checkTarget)) {
    const realTarget = await fs.realpath(checkTarget);
    const realRootSep = realRoot.endsWith(path.sep) ? realRoot : realRoot + path.sep;
    if (realTarget !== realRoot && !realTarget.startsWith(realRootSep)) {
      throw new Error('Access denied: symlink points outside ORBIT 777 workspace');
    }
  }

  return { resolved, relative: relative.replace(/\\/g, '/') || '.' };
}

export async function listWorkspaceFiles(subpath = '.', maxDepth = 3) {
  const { resolved, relative } = await resolveSafeWorkspacePath(subpath);
  const depthLimit = Math.min(Math.max(Number(maxDepth) || 3, 1), 6);
  const items = [];

  async function walk(dir, depth) {
    if (depth > depthLimit || items.length >= 400) return;
    const entries = await fs.readdir(dir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (BLOCKED_SEGMENTS.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      const rel = path.relative(ORBIT777_ROOT, full).replace(/\\/g, '/');
      if (isSensitiveFilename(rel)) continue;
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) {
        items.push({ path: rel, type: 'dir' });
        await walk(full, depth + 1);
      } else if (entry.isFile()) {
        const st = await fs.stat(full);
        items.push({ path: rel, type: 'file', size: st.size });
      }
      if (items.length >= 400) break;
    }
  }

  const stat = await fs.stat(resolved);
  if (!stat.isDirectory()) {
    return { basePath: relative, items: [{ path: relative, type: 'file', size: stat.size }] };
  }
  await walk(resolved, 1);
  return { basePath: relative, count: items.length, items };
}

export async function readWorkspaceFile(relPath, startLine = 1, endLine = 250) {
  const { resolved, relative } = await resolveSafeWorkspacePath(relPath);
  const st = await fs.stat(resolved);
  if (!st.isFile()) throw new Error(`Not a file: ${relative}`);
  if (st.size > MAX_FILE_READ_BYTES && startLine === 1 && endLine > 500) {
    throw new Error(`File too large (${st.size} bytes); request a smaller line range`);
  }
  const text = await fs.readFile(resolved, 'utf8');
  const lines = text.split(/\r?\n/);
  const s = Math.max(1, Number(startLine) || 1);
  const e = Math.min(lines.length, Math.max(s, Number(endLine) || s + 249));
  const slice = lines.slice(s - 1, e).map((l, i) => `${s + i}: ${l}`).join('\n');
  return {
    path: relative,
    totalLines: lines.length,
    startLine: s,
    endLine: e,
    content: slice,
  };
}

export async function writeWorkspaceFile(relPath, content) {
  if (typeof content !== 'string') {
    throw new Error('File content must be a string');
  }
  if (Buffer.byteLength(content, 'utf8') > MAX_FILE_WRITE_BYTES) {
    throw new Error('Content exceeds max allowed file write size (512 KB)');
  }
  const { resolved, relative } = await resolveSafeWorkspacePath(relPath, { forWrite: true });
  await fs.mkdir(path.dirname(resolved), { recursive: true });
  const tmp = `${resolved}.tmp.${process.pid}.${Date.now()}`;
  await fs.writeFile(tmp, content, 'utf8');
  await fs.rename(tmp, resolved);
  return {
    ok: true,
    path: relative,
    bytes: Buffer.byteLength(content, 'utf8'),
  };
}

export async function editWorkspaceFile(relPath, target, replacement) {
  if (typeof target !== 'string' || !target.length) {
    throw new Error('Non-empty target string is required');
  }
  if (typeof replacement !== 'string') {
    throw new Error('Replacement string is required');
  }
  const { resolved, relative } = await resolveSafeWorkspacePath(relPath, { forWrite: true });
  const current = await fs.readFile(resolved, 'utf8');
  const count = current.split(target).length - 1;
  if (count === 0) {
    throw new Error(`Target snippet not found in ${relative}`);
  }
  if (count > 1) {
    throw new Error(`Target snippet matched ${count} times in ${relative}; provide more surrounding context`);
  }
  const updated = current.replace(target, replacement);
  const tmp = `${resolved}.tmp.${process.pid}.${Date.now()}`;
  await fs.writeFile(tmp, updated, 'utf8');
  await fs.rename(tmp, resolved);
  return {
    ok: true,
    path: relative,
    replacements: 1,
  };
}

export async function searchWorkspaceCode(query, subpath = 'src', maxResults = 50) {
  const needle = String(query || '').trim().toLowerCase();
  if (!needle) throw new Error('Search query is required');
  const { resolved } = await resolveSafeWorkspacePath(subpath);
  const limit = Math.min(Math.max(Number(maxResults) || 50, 1), 200);
  const matches = [];
  const textExts = new Set([
    '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json', '.css', '.md', '.html', '.txt',
  ]);

  async function walk(dir) {
    if (matches.length >= limit) return;
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (matches.length >= limit) break;
      if (BLOCKED_SEGMENTS.has(entry.name) || entry.isSymbolicLink()) continue;
      const full = path.join(dir, entry.name);
      const rel = path.relative(ORBIT777_ROOT, full).replace(/\\/g, '/');
      if (isSensitiveFilename(rel)) continue;
      if (entry.isDirectory()) {
        await walk(full);
      } else if (entry.isFile() && textExts.has(path.extname(entry.name).toLowerCase())) {
        const st = await fs.stat(full);
        if (st.size > 512 * 1024) continue;
        const lines = (await fs.readFile(full, 'utf8')).split(/\r?\n/);
        for (let i = 0; i < lines.length; i += 1) {
          if (lines[i].toLowerCase().includes(needle)) {
            matches.push({
              path: rel,
              line: i + 1,
              text: lines[i].trim().slice(0, 220),
            });
            if (matches.length >= limit) break;
          }
        }
      }
    }
  }

  await walk(resolved);
  return { query, count: matches.length, matches };
}

export async function searchResources(query = '', kind = '', limit = 40) {
  try {
    const raw = await fs.readFile(SHARED_RESOURCES_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed?.workspace?.resourceHub?.resources)
      ? parsed.workspace.resourceHub.resources
      : [];
    const q = String(query || '').trim().toLowerCase();
    const k = String(kind || '').trim().toLowerCase();
    const max = Math.min(Math.max(Number(limit) || 40, 1), 150);

    const out = [];
    for (const r of list) {
      const c = r?.content || {};
      const name = String(c.name || '');
      const desc = String(c.description || c.purpose || '');
      const url = String(c.url || '');
      const rKind = String(c.kind || 'website');
      const tags = Array.isArray(c.tags) ? c.tags : [];
      if (k && rKind.toLowerCase() !== k) continue;
      if (q) {
        const hay = `${name} ${desc} ${url} ${tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      out.push({
        id: r.id,
        name,
        description: desc,
        url,
        kind: rKind,
        tags,
        status: c.status || 'explore',
      });
      if (out.length >= max) break;
    }
    return { totalCatalog: list.length, returned: out.length, resources: out };
  } catch {
    return { totalCatalog: 0, returned: 0, resources: [] };
  }
}
