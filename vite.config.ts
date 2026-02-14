import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function normalizeBase(base: string): string {
  if (!base.startsWith('/')) {
    return `/${base.replace(/\/+$/, '')}/`;
  }
  return base.endsWith('/') ? base : `${base}/`;
}

function getHtmlInputs(root: string): Record<string, string> {
  const input: Record<string, string> = {
    main: path.resolve(root, 'index.html')
  };

  const vizRoot = path.resolve(root, 'viz');
  if (!fs.existsSync(vizRoot)) {
    return input;
  }

  const entries = fs.readdirSync(vizRoot, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) {
      continue;
    }

    const file = path.resolve(vizRoot, entry.name, 'index.html');
    if (fs.existsSync(file)) {
      input[`viz-${entry.name}`] = file;
    }
  }

  return input;
}

const root = process.cwd();
const base = normalizeBase(process.env.VITE_BASE_PATH ?? '/');

export default defineConfig({
  base,
  plugins: [react()],
  build: {
    rollupOptions: {
      input: getHtmlInputs(root)
    }
  },
  test: {
    environment: 'jsdom',
    setupFiles: './vitest.setup.ts',
    css: true,
    clearMocks: true
  }
});
