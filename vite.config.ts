import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// The Copilot preview only loads pages whose responses carry this header.
const previewHeaders = { 'Allow-Connection-Allowlist-From': '*' };

export default defineConfig({
  plugins: [react()],
  server: { headers: previewHeaders },
  preview: { headers: previewHeaders },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
