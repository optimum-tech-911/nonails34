import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { launchBrowser, loadApp, loadBuild, routes } from './qa-helpers.mjs'

const outputDir = path.resolve(process.env.QA_OUTPUT || 'qa-artifacts')
await mkdir(outputDir, { recursive: true })
const build = await loadBuild()
const browser = await launchBrowser()
const report = { generatedAt: new Date().toISOString(), routes: [], consoleErrors: [], pageErrors: [], accessibility: [] }
const viewports = [
  { name: 'desktop', width: 1440, height: 1000 },
  { name: 'tablet', width: 1024, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
]

for (const viewport of viewports) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1, reducedMotion: 'reduce', locale: 'fr-FR' })
  const page = await context.newPage()
  page.on('console', message => { if (message.type() === 'error') report.consoleErrors.push({ viewport: viewport.name, text: message.text() }) })
  page.on('pageerror', error => report.pageErrors.push({ viewport: viewport.name, text: error.message }))
  for (const [name, route] of routes) {
    await loadApp(page, route, build)
    const structural = await page.evaluate(() => {
      const isVisible = el => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 0 && r.height > 0 }
      const ids = [...document.querySelectorAll('[id]')].map(el => el.id).filter(Boolean)
      return {
        viewport: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth,
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        emptyControls: [...document.querySelectorAll('button, a[href]')].filter(isVisible).filter(el => !(el.textContent || '').trim() && !el.getAttribute('aria-label') && !el.getAttribute('title')).map(el => el.outerHTML.slice(0, 180)),
        duplicateIds: [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))],
      }
    })
    if (viewport.name === 'desktop') {
      await page.addScriptTag({ content: build.axeSource })
      const axe = await page.evaluate(async () => window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
        rules: { region: { enabled: false } },
      }))
      report.accessibility.push({ name, route, violations: axe.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, targets: v.nodes.map(n => n.target) })) })
    }
    const screenshot = `${viewport.name}-${name}.png`
    await page.screenshot({ path: path.join(outputDir, screenshot), fullPage: true })
    report.routes.push({ viewport: viewport.name, name, route, title: await page.locator('h1').first().textContent().catch(() => null), screenshot, ...structural })
  }
  await context.close()
}
await browser.close()

let interactionReport = { interactions: [], summary: { passed: 0, total: 0, consoleErrors: 0, pageErrors: 0 } }
try { interactionReport = JSON.parse(await readFile(path.join(outputDir, 'interactions.json'), 'utf8')) } catch {}
report.interactions = interactionReport.interactions
report.summary = {
  interactionFailures: interactionReport.summary.total - interactionReport.summary.passed,
  consoleErrors: report.consoleErrors.length + interactionReport.summary.consoleErrors,
  pageErrors: report.pageErrors.length + interactionReport.summary.pageErrors,
  overflows: report.routes.filter(x => x.overflow).length,
  emptyControls: report.routes.reduce((sum, x) => sum + x.emptyControls.length, 0),
  duplicateIds: report.routes.reduce((sum, x) => sum + x.duplicateIds.length, 0),
  accessibility: report.accessibility.reduce((sum, x) => sum + x.violations.length, 0),
}
await writeFile(path.join(outputDir, 'qa-report.json'), JSON.stringify(report, null, 2))
const md = [
  '# L’Atelier UI verification', '', `Generated: ${report.generatedAt}`, '',
  '## Automated results', '',
  `- Routes × viewports checked: ${report.routes.length}`,
  `- Interaction checks passed: ${interactionReport.summary.passed}/${interactionReport.summary.total}`,
  `- Console errors: ${report.summary.consoleErrors}`,
  `- Uncaught page errors: ${report.summary.pageErrors}`,
  `- Horizontal overflow cases: ${report.summary.overflows}`,
  `- Empty interactive controls: ${report.summary.emptyControls}`,
  `- Duplicate IDs: ${report.summary.duplicateIds}`,
  `- Accessibility rule violations: ${report.summary.accessibility}`, '',
  '## Interaction checks', '',
  ...report.interactions.map(x => `- ${x.status === 'passed' ? 'PASS' : 'FAIL'} — ${x.name}${x.error ? `: ${x.error}` : ''}`), '',
  '## Accessibility findings', '',
  ...report.accessibility.flatMap(x => x.violations.length ? [`### ${x.name}`, ...x.violations.map(v => `- ${v.impact ?? 'unknown'}: ${v.id} — ${v.help} (${v.nodes} nodes)`), ''] : [`- PASS — ${x.name}`, '']),
]
await writeFile(path.join(outputDir, 'QA_REPORT.md'), md.join('\n'))
console.log(JSON.stringify(report.summary, null, 2))
process.exit(Object.values(report.summary).some(Boolean) ? 1 : 0)
