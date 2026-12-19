import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// The three pages still served from the old HTML app (public/*.html) read the
// API address from window.APP_CONFIG in /config.js. Build that file from the
// same VITE_API_BASE_URL the React app uses, so there is one setting.
function legacyConfigJs(apiBaseUrl) {
  const source = `window.APP_CONFIG = ${JSON.stringify({ API_BASE_URL: apiBaseUrl || '' })};\n`

  return {
    name: 'legacy-config-js',
    configureServer(server) {
      server.middlewares.use('/config.js', (req, res) => {
        res.setHeader('Content-Type', 'application/javascript')
        res.end(source)
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'config.js', source })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env }

  return {
    plugins: [react(), legacyConfigJs(env.VITE_API_BASE_URL)],
  }
})
