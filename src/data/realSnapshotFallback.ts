import type { WorkspaceSnapshotPayload, RealProject, RealTask } from '../types';
import compiledOrbit777 from './orbit777CompiledProject.json';

const rawCompiled = compiledOrbit777 as any;

const FALLBACK_PROJECTS: RealProject[] = Array.isArray(rawCompiled.projects)
  ? rawCompiled.projects
  : [
      rawCompiled.project || {
        id: 'orbit-777-master-project',
        name: 'ORBIT 777 — Nuovo Spatial & Execution OS',
        code: 'ORBIT777',
        description:
          'Progetto ufficiale ORBIT 777 costruito e documentato seguendo integralmente il metodo ORBIT › FORM.',
        priority: 'Critica',
        color: '#38BDF8',
        createdAt: '2026-11-20T08:45:00.000Z',
        active: true,
      },
      ...(rawCompiled.posbProject ? [rawCompiled.posbProject] : []),
      ...(rawCompiled.provaProject ? [rawCompiled.provaProject] : []),
    ];

const FALLBACK_TASKS: RealTask[] = [
  ...(Array.isArray(rawCompiled.tasks) ? rawCompiled.tasks : []),
  ...(Array.isArray(rawCompiled.posbTasks) ? rawCompiled.posbTasks : []),
  ...(Array.isArray(rawCompiled.provaTasks) ? rawCompiled.provaTasks : []),
];

export const REAL_WORKSPACE_FALLBACK: WorkspaceSnapshotPayload = {
  mode: 'ORBIT_777_FALLBACK',
  sourceFile: 'src/data/orbit777CompiledProject.json',
  revision: 777,
  updatedAt: new Date().toISOString(),
  projects: FALLBACK_PROJECTS,
  tasks: FALLBACK_TASKS,
  studioProjects: rawCompiled.studioProjects || {},
  resourceHub: rawCompiled.resourceHub || {
    totalResources: 0,
    collections: [],
    collectionLinks: [],
    projectLinks: [],
    resources: [],
  },
};
