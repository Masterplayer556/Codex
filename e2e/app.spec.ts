import { expect, test } from '@playwright/test'

// Sprache fest auf Deutsch, damit die Texte stabil sind
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('codex.settings')) localStorage.setItem('codex.settings', JSON.stringify({ lang: 'de' }))
  })
})

test('Startseite erkennt Caesar und öffnet das Tool', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('searchbox').fill('KDOOR ZHOW')
  await page.getByRole('button', { name: 'Suchen', exact: true }).click()
  const card = page.getByRole('article', { name: 'Erkennung' })
  await expect(card).toContainText('Caesar · Verschiebung 3', { timeout: 15000 })
  await card.getByRole('link', { name: /Caesar/ }).click()
  await expect(page).toHaveURL(/#\/decoder\/caesar/)
  await expect(page.getByRole('region', { name: 'Ausgabe' })).toContainText('HALLO WELT')
})

test('Mehr-Tab: Fall anlegen', async ({ page }) => {
  await page.goto('./#/more')
  await page.getByRole('link', { name: 'Fälle' }).click()
  await page.getByLabel('Neuer Fall').fill('GC12345')
  await page.getByRole('button', { name: 'Fall anlegen' }).click()
  await expect(page.getByRole('heading', { name: 'GC12345' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'GC12345' })).toBeVisible()
})

test('Werkbank: Kette aus der Erkennung', async ({ page }) => {
  // Base64(Caesar 5) eines deutschen Satzes
  const plain = 'Der Schatz liegt unter der alten Eiche am Waldrand'
  const shifted = plain.replace(/[a-z]/gi, (c) => {
    const b = c <= 'Z' ? 65 : 97
    return String.fromCharCode(((c.charCodeAt(0) - b + 5) % 26) + b)
  })
  await page.goto('./')
  await page.getByRole('searchbox').fill(Buffer.from(shifted).toString('base64'))
  await page.getByRole('button', { name: 'Suchen', exact: true }).click()
  const card = page.getByRole('article', { name: 'Erkennung' })
  await expect(card).toContainText('Base64 → Caesar · Verschiebung 5', { timeout: 15000 })
  await card.getByRole('button', { name: 'In Werkbank weiterarbeiten' }).click()
  await expect(page).toHaveURL(/#\/workbench/)
  await expect(page.locator('body')).toContainText(plain)
})

test('funktioniert offline nach dem ersten Besuch', async ({ page, context, browserName }) => {
  await page.goto('./')
  await expect(page.getByRole('searchbox')).toBeVisible()
  // Warten, bis der Service Worker aktiv ist und alles vorab im Cache liegt
  const ok = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false
    await navigator.serviceWorker.ready
    return true
  })
  expect(ok, 'Service Worker verfügbar').toBe(true)

  if (browserName !== 'chromium') {
    // Playwright kann «offline» nur in Chromium zusammen mit einem Service Worker nachstellen
    // (WebKit bricht dann das Neuladen ab). Hier darum prüfen, dass Seite und Start-Skript im Cache liegen.
    const cached = await page.evaluate(async () => {
      const scripts = [...document.querySelectorAll<HTMLScriptElement>('script[type=module][src]')].map((s) => s.src)
      const urls = [new URL('index.html', location.href).href, ...scripts]
      const hits = await Promise.all(urls.map((u) => caches.match(u, { ignoreSearch: true })))
      return { urls: urls.length, hits: hits.filter(Boolean).length }
    })
    expect(cached.urls).toBeGreaterThan(1)
    expect(cached.hits).toBe(cached.urls)
    return
  }

  await page.reload()
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('searchbox')).toBeVisible()
  await page.goto('./#/decoder/caesar?input=KDOOR&mode=decrypt&shift=3')
  await expect(page.getByRole('region', { name: 'Ausgabe' })).toContainText('HALLO')
  await context.setOffline(false)
})
