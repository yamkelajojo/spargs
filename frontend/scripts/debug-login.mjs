import { chromium } from 'playwright'

const BASE = 'http://localhost:3000'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
page.on('console', (msg) => console.log(`[console:${msg.type()}] ${msg.text()}`))
page.on('pageerror', (err) => console.log(`[pageerror] ${err.message}`))
page.on('request', (req) => {
  if (req.url().includes('/api/auth')) console.log(`[request] ${req.method()} ${req.url()}`)
})
page.on('response', (res) => {
  if (res.url().includes('/api/auth')) console.log(`[response ${res.status()}] ${res.url()}`)
})

await page.goto(BASE + '/auth/login', { waitUntil: 'domcontentloaded', timeout: 120000 })
const submit = page.locator('button[type="submit"]')
await submit.waitFor({ state: 'visible', timeout: 60000 })
await page.waitForTimeout(6000)
await page.fill('input[type="email"]', 'manager@spargs.co.za')
await page.fill('input[type="password"]', 'password')
await page.waitForTimeout(2000)
await submit.click()
for (let i = 0; i < 10; i++) {
  await page.waitForTimeout(1500)
  console.log(`t+${(i + 1) * 1.5}s url: ${page.url()}`)
  if (!page.url().includes('/auth/login')) break
}
const alertText = await page.locator('[role="alert"]').allTextContents().catch(() => [])
console.log('alerts:', JSON.stringify(alertText))
await page.screenshot({ path: 'scripts/login-debug.png' })
await browser.close()
