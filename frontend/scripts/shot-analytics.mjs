// Screenshot the analytics page for layout review (desktop + narrow).
import { chromium } from 'playwright'

const name = process.argv[2] ?? 'analytics'
const BASE = 'http://localhost:3000'
const browser = await chromium.launch()

async function login(page) {
  for (let attempt = 0; attempt < 2; attempt++) {
    await page.goto(BASE + '/auth/login', { waitUntil: 'domcontentloaded', timeout: 120000 })
    const submit = page.locator('button[type="submit"]')
    await submit.waitFor({ state: 'visible', timeout: 60000 })
    // Dev hydration can lag behind first paint; typing into a not-yet-hydrated
    // form leaves the submit handler unwired.
    await page.waitForTimeout(5000)
    await page.fill('input[type="email"]', 'manager@spargs.co.za')
    await page.fill('input[type="password"]', 'password')
    await page.waitForTimeout(1500)
    await Promise.all([
      page.waitForURL((u) => !u.pathname.startsWith('/auth'), { timeout: 60000 }).catch(() => {}),
      submit.click(),
    ])
    if (!page.url().includes('/auth')) return true
    console.log(`login attempt ${attempt + 1} did not leave /auth`)
  }
  return false
}

for (const [suffix, viewport] of [
  ['desktop', { width: 1440, height: 1000 }],
  ['narrow', { width: 390, height: 900 }],
]) {
  const page = await browser.newPage({ viewport })
  if (!(await login(page))) {
    console.log(`[${suffix}] login failed; skipping`)
    await page.close()
    continue
  }
  await page.goto(BASE + '/admin/analytics', { waitUntil: 'domcontentloaded', timeout: 120000 })
  await page.waitForSelector('#overview', { timeout: 60000 }).catch(() => {
    console.log(`[${suffix}] no #overview at ${page.url()}`)
  })
  // Wait for real data: the overview swaps its skeleton for the revenue line
  // (or an error note) once the payload lands.
  await page
    .waitForFunction(
      () =>
        document.querySelector('#overview p.font-display') ||
        document.querySelector('#overview p.text-error'),
      null,
      { timeout: 45000 },
    )
    .catch(() => console.log(`[${suffix}] data still loading; shooting skeletons`))
  await page.waitForTimeout(2500)
  await page.screenshot({ path: `scripts/${name}-${suffix}.png`, fullPage: true })
  await page.close()
}

await browser.close()
console.log('done')
