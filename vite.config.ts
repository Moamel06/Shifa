import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const PRODUCTION_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "media-src 'self' blob: data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

export default defineConfig(({ command }) => ({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'inject-production-csp',
      transformIndexHtml(html) {
        if (command !== 'build') return html
        const metaTags = [
          `<meta http-equiv="Content-Security-Policy" content="${PRODUCTION_CSP}" />`,
          `<meta name="referrer" content="no-referrer" />`,
          `<meta http-equiv="X-Content-Type-Options" content="nosniff" />`,
        ].join('\n    ')
        return html.replace(
          '<meta charset="UTF-8" />',
          `<meta charset="UTF-8" />\n    ${metaTags}`
        )
      },
    },
  ],
}))
