import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { contentApi } from './server/contentApi.ts'

export default defineConfig({
  plugins: [react(), contentApi()],
  server: { host: '127.0.0.1', port: 5190 },
})
