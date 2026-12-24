// Visual check of the redesigned admin search palette.
import { chromium } from 'playwright'

const BASE = 'http://localhost:3000'
const browser = await chromium.launch()

for (const [name, viewport] of [['desktop', { width: 1440, height: 900 }], ['narrow', { width: 390, height: 844 }]]) {
  const page = await browser.newPage({ viewport })
  await page.goto(BASE + '/auth/login', { waitUntil: 'networkidle' })
  await page.fill('input[type="email"]', 'manager@spargs.co.za')
  await page.fill('input[type="password"]', 'password')
  await page.click('button[type="submit"]')
  await page.waitForURL((u) => !u.pathname.startsWith('/auth'), { timeout: 60000 }).catch(() => {})
  await page.goto(BASE + '/admin/dashboard', { waitUntil: 'networkidle' })

  if (name === 'narrow') {
    await page.click('button[aria-label="Open admin navigation"]')
    await page.waitForTimeout(400)
    await page.click('button:has-text("Search")')
  } else {
    await page.click('button:has-text("Search")')
  }
  await page.waitForTimeout(600)
  await page.fill('input[aria-label="Search admin"]', 'tee')
  await page.waitForTimeout(4000)
  await page.screenshot({ path: `scripts/palette-${name}.png` })
  await page.close()
}

await browser.close()
console.log('done')
