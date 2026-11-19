import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
export default defineConfig({ plugins: [vue()], test: { environment: 'jsdom', environmentOptions: { jsdom: { url: 'http://localhost/' } }, globals: true, include: ['src/__tests__/**/*.spec.ts', 'tests/**/*.spec.ts'], setupFiles: './src/__tests__/setup.ts' } })
