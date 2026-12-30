import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readonlyWorkspacePlugin } from './server/readonly-workspace';
import { chatgptBridge777Plugin } from './server/chatgpt-bridge-777';
import { githubStarsPlugin } from './server/github-stars';
import { bestReposPlugin } from './server/best-repos';

export default defineConfig({
  plugins: [react(), githubStarsPlugin(), bestReposPlugin(), chatgptBridge777Plugin(), readonlyWorkspacePlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');

          if (
            normalized.includes('/node_modules/react/') ||
            normalized.includes('/node_modules/react-dom/') ||
            normalized.includes('/node_modules/scheduler/')
          ) {
            return 'vendor-react';
          }

          if (normalized.includes('/node_modules/lucide-react/')) {
            return 'vendor-icons';
          }

          if (normalized.includes('/node_modules/@xyflow/')) {
            return 'vendor-xyflow';
          }

          if (
            normalized.includes('/src/components/ResourceHubRedesign.tsx') ||
            normalized.includes('/src/data/orbitCatalog.ts')
          ) {
            return 'view-resource-hub';
          }

          if (
            normalized.includes('/src/data/tradingVaultData.ts') ||
            normalized.includes('/src/data/folderBlueprintSnapshot.ts')
          ) {
            return 'data-trading-vault';
          }

          if (
            normalized.includes('/src/components/OrbitCoversView.tsx') ||
            normalized.includes('/src/components/OrbitCoversCard.tsx') ||
            normalized.includes('/src/components/OrbitDashboardView.tsx') ||
            normalized.includes('/src/components/FolderBlueprintModal.tsx')
          ) {
            return 'view-covers-dashboard';
          }

          if (
            normalized.includes('/src/components/TradingVaultView.tsx') ||
            normalized.includes('/src/components/CreateEntityFormModal.tsx') ||
            normalized.includes('/src/components/OverviewBuilder.tsx')
          ) {
            return 'view-trading-vault';
          }

          if (
            normalized.includes('/src/components/ProjectsWorkspaceView.tsx') ||
            normalized.includes('/src/components/ProjectInfoRedesign.tsx') ||
            normalized.includes('/src/components/ProjectPanoramicaRedesign.tsx') ||
            normalized.includes('/src/components/StudioRamiFormView.tsx') ||
            normalized.includes('/src/components/GlobalSidebarViews.tsx') ||
            normalized.includes('/src/components/OsComparisonViews.tsx') ||
            normalized.includes('/src/components/FocusCockpitView.tsx') ||
            normalized.includes('/src/components/SpatialCanvasView.tsx') ||
            normalized.includes('/src/components/BaseFormView.tsx') ||
            normalized.includes('/src/components/QnaHub.tsx') ||
            normalized.includes('/src/data/baseFormData.ts') ||
            normalized.includes('/src/data/realSnapshotFallback.ts')
          ) {
            return 'view-projects-studio';
          }

          return undefined;
        },
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5777,
    strictPort: true,
    allowedHosts: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 5777,
    strictPort: true,
  },
});
