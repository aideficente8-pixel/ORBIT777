import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readonlyWorkspacePlugin } from './server/readonly-workspace';
import { chatgptBridge777Plugin } from './server/chatgpt-bridge-777';
import { githubStarsPlugin } from './server/github-stars';

export default defineConfig({
  plugins: [react(), githubStarsPlugin(), chatgptBridge777Plugin(), readonlyWorkspacePlugin()],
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
