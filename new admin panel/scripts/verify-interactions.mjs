import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { launchBrowser, loadApp, loadBuild } from './qa-helpers.mjs'

const outputDir = path.resolve(process.env.QA_OUTPUT || 'qa-artifacts')
await mkdir(outputDir, { recursive: true })
const build = await loadBuild()
const browser = await launchBrowser()
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'fr-FR' })
const page = await context.newPage()
page.setDefaultTimeout(5_000)
const report = { interactions: [], consoleErrors: [], pageErrors: [] }
page.on('console', message => { if (message.type() === 'error') report.consoleErrors.push(message.text()) })
page.on('pageerror', error => report.pageErrors.push(error.message))

const run = async (name, route, action) => {
  try {
    await loadApp(page, route, build)
    await action(page)
    report.interactions.push({ name, status: 'passed' })
  } catch (error) {
    report.interactions.push({ name, status: 'failed', error: error.message })
  }
}

await run('Global command palette opens and closes', '/', async p => {
  await p.locator('.utility-search').click()
  await p.getByRole('dialog', { name: 'Recherche rapide' }).waitFor()
  await p.keyboard.press('Escape')
  await p.getByRole('dialog', { name: 'Recherche rapide' }).waitFor({ state: 'detached' })
})
await run('New appointment modal opens and closes', '/', async p => {
  await p.getByRole('button', { name: /Nouveau rendez-vous/i }).first().click()
  await p.getByRole('dialog', { name: /Ajouter un moment/i }).waitFor()
  await p.getByRole('button', { name: 'Fermer' }).last().click()
  await p.getByRole('dialog', { name: /Ajouter un moment/i }).waitFor({ state: 'detached' })
})
await run('Notification panel opens', '/', async p => {
  await p.locator('.desktop-utility .icon-button--notification').click()
  await p.locator('.notification-panel').waitFor()
})
await run('Reservations week/day/list modes work', '/reservations', async p => {
  for (const label of ['Semaine', 'Jour']) {
    await p.getByRole('button', { name: label, exact: true }).click()
    const cls = await p.getByRole('button', { name: label, exact: true }).getAttribute('class')
    if (!cls?.includes('active')) throw new Error(`${label} did not become active`)
  }
  await p.locator('.segmented button').last().click()
  if (!(await p.locator('.reservation-list').count())) throw new Error('List view did not render')
})
await run('Messages can be opened and replied to', '/messages', async p => {
  await p.locator('.conversation').first().click()
  const editor = p.locator('.reply-box textarea')
  await editor.fill('Merci, votre demande a bien été prise en compte.')
  await p.getByRole('button', { name: /Envoyer/i }).last().click()
  await p.getByText('Merci, votre demande a bien été prise en compte.', { exact: true }).waitFor()
})
await run('Client drawer opens', '/clients', async p => {
  await p.locator('.client-card').first().click()
  await p.locator('.drawer').waitFor()
  await p.getByRole('button', { name: 'Fermer' }).last().click()
})
await run('Service edit modal opens', '/services', async p => {
  await p.getByRole('button', { name: /Modifier/i }).first().click()
  await p.getByRole('dialog').waitFor()
  await p.getByRole('button', { name: 'Fermer' }).last().click()
})
await run('Inventory drawer and restock action work', '/stock', async p => {
  await p.getByRole('button', { name: /Gérer /i }).first().click()
  await p.locator('.drawer').waitFor()
  const button = p.getByRole('button', { name: /Ajouter 5 unités/i })
  if (await button.count()) await button.click()
})
await run('Checkout selection exposes payment action', '/encaissement', async p => {
  const appointment = p.locator('.payment-due-row').first()
  await appointment.click()
  if (!(await p.getByRole('button', { name: /Encaisser/i }).count())) throw new Error('Checkout action unavailable')
})
await run('Settings tabs switch', '/parametres', async p => {
  for (const label of ['Planning', 'Notifications', 'Paiements', 'Sécurité', 'L’atelier']) {
    await p.getByRole('button', { name: label, exact: true }).click()
  }
  await p.getByLabel(/Nom commercial/i).waitFor()
})
await run('Primary actions expose visible hover feedback', '/', async p => {
  const button = p.locator('.desktop-new-appointment')
  const before = await button.evaluate((element) => {
    const style = getComputedStyle(element)
    return { background: style.backgroundColor, shadow: style.boxShadow, transform: style.transform }
  })
  await button.hover()
  await p.waitForTimeout(260)
  const after = await button.evaluate((element) => {
    const style = getComputedStyle(element)
    return { background: style.backgroundColor, shadow: style.boxShadow, transform: style.transform }
  })
  if (JSON.stringify(before) === JSON.stringify(after)) throw new Error('Primary button has no perceivable hover change')
})
await run('Keyboard focus is clearly visible', '/', async p => {
  await p.keyboard.press('Tab')
  const focused = p.locator(':focus')
  const focus = await focused.evaluate((element) => {
    const style = getComputedStyle(element)
    return { tag: element.tagName, width: style.outlineWidth, style: style.outlineStyle, color: style.outlineColor }
  })
  if (focus.style === 'none' || focus.width === '0px' || focus.color === 'rgba(0, 0, 0, 0)') throw new Error(`Focus indicator is not visible on ${focus.tag}`)
})
await run('A complete appointment can be created', '/', async p => {
  await p.getByRole('button', { name: /Nouveau rendez-vous/i }).first().click()
  const dialog = p.getByRole('dialog', { name: /Ajouter un moment/i })
  await dialog.getByLabel('Cliente').fill('Cliente QA')
  await dialog.getByLabel('Téléphone').fill('06 12 34 56 78')
  await dialog.getByRole('button', { name: 'Créer le rendez-vous' }).click()
  await dialog.waitFor({ state: 'detached' })
  await p.getByText('Rendez-vous créé pour Cliente QA', { exact: true }).waitFor()
  await p.getByRole('link', { name: 'Réservations', exact: true }).click()
  const created = p.locator('.compact-booking').filter({ hasText: 'Cliente QA' })
  for (let step = 0; step < 3 && !(await created.count()); step += 1) {
    await p.getByRole('button', { name: 'Semaine suivante' }).click()
  }
  await created.first().waitFor()
})
await run('A new service is created and rendered', '/services', async p => {
  await p.getByRole('button', { name: /Nouvelle prestation/i }).click()
  const dialog = p.getByRole('dialog', { name: /Nouvelle prestation/i })
  await dialog.getByLabel('Nom de la prestation').fill('Manucure signature QA')
  await dialog.getByLabel('Description').fill('Test complet de la création de prestation.')
  await dialog.getByRole('button', { name: 'Créer la prestation' }).click()
  await dialog.waitFor({ state: 'detached' })
  await p.getByText('Manucure signature QA', { exact: true }).waitFor()
})
await run('Profile and settings utility actions respond', '/', async p => {
  await p.getByRole('button', { name: /Sarah Martin/i }).click()
  await p.getByRole('menu').waitFor()
  await p.getByRole('menuitem', { name: /Paramètres du compte/i }).click()
  await p.getByRole('heading', { name: 'Paramètres' }).waitFor()
  await p.getByRole('button', { name: 'Copier', exact: true }).click()
  await p.locator('.toast').waitFor()
  await p.getByRole('button', { name: 'Notifications', exact: true }).click()
  await p.getByRole('button', { name: 'Envoyer un test', exact: true }).click()
  await p.getByText('SMS de test envoyé à Sarah', { exact: true }).waitFor()
})

await context.close()
await browser.close()
report.summary = {
  passed: report.interactions.filter(x => x.status === 'passed').length,
  total: report.interactions.length,
  consoleErrors: report.consoleErrors.length,
  pageErrors: report.pageErrors.length,
}
await writeFile(path.join(outputDir, 'interactions.json'), JSON.stringify(report, null, 2))
console.log(JSON.stringify(report.summary, null, 2))
const failed = report.summary.passed !== report.summary.total || report.summary.consoleErrors || report.summary.pageErrors
process.exit(failed ? 1 : 0)
