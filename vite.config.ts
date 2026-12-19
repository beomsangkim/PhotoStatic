/// <reference types="vitest/config" />
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const CANONICAL = 'https://photostatic.vercel.app/'

/** Per-deployment index.html: canonical/OG URLs follow VITE_PUBLIC_URL, and VITE_HIDE_CREDIT=1 drops the author meta. */
function siteHtml(env: Record<string, string>): Plugin {
  const url = env.VITE_PUBLIC_URL ? env.VITE_PUBLIC_URL.replace(/\/?$/, '/') : CANONICAL
  return {
    name: 'site-html',
    transformIndexHtml(html) {
      let out = html.replaceAll(CANONICAL, url)
      if (env.VITE_HIDE_CREDIT === '1') out = out.replace(/\s*<meta name="author"[^>]*>/, '')
      return out
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), siteHtml(loadEnv(mode, process.cwd(), 'VITE_'))],
  test: { environment: 'node', include: ['src/**/*.test.ts'], setupFiles: ['src/test-setup.ts'] },
}))
