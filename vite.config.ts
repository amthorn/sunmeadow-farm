import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function computeBuildHash(): string {
  try {
    const gitHash = execSync('git rev-parse --short=8 HEAD', {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
    if (gitHash) return gitHash;
  } catch {
    // Not a git repository; fall back to hashing source files
  }

  const hash = crypto.createHash('sha256');
  const collectFiles = (dir: string): string[] => {
    if (!fs.existsSync(dir)) return [];
    const results: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        results.push(...collectFiles(full));
      } else if (entry.isFile()) {
        results.push(full);
      }
    }
    return results;
  };

  const files = [
    ...collectFiles(path.resolve(__dirname, 'src')),
    path.resolve(__dirname, 'index.html'),
    path.resolve(__dirname, 'public/sw.js'),
  ].sort();

  for (const file of files) {
    if (fs.existsSync(file)) {
      hash.update(path.relative(__dirname, file));
      hash.update(fs.readFileSync(file));
    }
  }
  return hash.digest('hex').slice(0, 8);
}

const buildHash = computeBuildHash();
const buildTime = new Date().toISOString();

export default defineConfig({
  plugins: [react()],
  define: {
    __BUILD_HASH__: JSON.stringify(buildHash),
    __BUILD_TIME__: JSON.stringify(buildTime),
  },
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8080',
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
