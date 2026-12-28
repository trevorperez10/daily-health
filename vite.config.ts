import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** After a build, writes a service worker that stores every built file for offline use. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    closeBundle() {
      const files = (readdirSync('dist', { recursive: true, withFileTypes: true }))
        .filter((f) => f.isFile() && f.name !== 'sw.js' && !f.name.startsWith('.'))
        .map((f) => join(f.parentPath ?? f.path, f.name))
        .sort()
      const hash = createHash('sha256')
      files.forEach((f) => hash.update(f).update(readFileSync(f)))
      const urls = files.map((f) => './' + f.replaceAll('\\', '/').replace(/^dist\//, ''))
      const source = readFileSync('src/sw.js', 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace("['__FILES__']", JSON.stringify(urls))
      writeFileSync('dist/sw.js', source)
    },
  }
}

export default defineConfig({
  base: './', // works at a domain root or in a subfolder such as GitHub Pages
  plugins: [react(), tailwindcss(), offline()],
})
