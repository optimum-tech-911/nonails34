import { chromium } from 'playwright-core'
import { createRequire } from 'node:module'
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'

const require = createRequire(import.meta.url)

export const routes = [
  ['overview', '/'], ['reservations', '/reservations'], ['messages', '/messages'],
  ['clients', '/clients'], ['team', '/equipe'], ['checkout', '/encaissement'],
  ['services', '/services'], ['inventory', '/stock'], ['reports', '/rapports'],
  ['settings', '/parametres'],
]

export async function loadBuild() {
  const distDir = path.resolve('dist')
  const assets = await readdir(path.join(distDir, 'assets'))
  const cssName = assets.find(name => name.endsWith('.css'))
  const jsName = assets.find(name => name.endsWith('.js'))
  if (!cssName || !jsName) throw new Error('Build assets not found. Run npm run build first.')
  const [css, js, axeSource] = await Promise.all([
    readFile(path.join(distDir, 'assets', cssName), 'utf8'),
    readFile(path.join(distDir, 'assets', jsName), 'utf8'),
    readFile(require.resolve('axe-core/axe.min.js'), 'utf8'),
  ])
  return { css, js, axeSource }
}

export function buildHtml(route, build) {
  return `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>L’Atelier QA</title><style>${build.css}</style></head><body><div id="root"></div><script>window.__LATELIER_QA_ROUTE__=${JSON.stringify(route)};</script><script type="module">${build.js.replaceAll('</script>', '<\\/script>')}</script></body></html>`
}

export async function launchBrowser() {
  return chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
  })
}

export async function loadApp(page, route, build) {
  await page.setContent(buildHtml(route, build), { waitUntil: 'domcontentloaded' })
  await page.locator('.app-shell').waitFor({ state: 'visible', timeout: 15_000 })
  await page.waitForTimeout(80)
}
