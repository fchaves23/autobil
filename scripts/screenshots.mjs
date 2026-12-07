// Gera os prints do app (modo demonstração) usados na landing page.
// Uso: rode o app sem Supabase (VITE_SUPABASE_URL= npx vite --port 5174) e depois:
//   node scripts/screenshots.mjs http://localhost:5174
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'

const base = process.argv[2] ?? 'http://localhost:5174'
const out = 'public/landing'
const browserPath = 'C:/Program Files/Google/Chrome/Application/chrome.exe'

await mkdir(out, { recursive: true })
const browser = await chromium.launch({ executablePath: browserPath })
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'light' })

// Entra no modo demonstração (cria o carro de exemplo)
await page.goto(base + '/entrar', { waitUntil: 'domcontentloaded', timeout: 90000 })
await page.evaluate(() => localStorage.clear())
await page.goto(base + '/entrar', { waitUntil: 'domcontentloaded', timeout: 90000 })
await page.click('button:has-text("Criar conta")')
await page.fill('#auth-name', 'Lucas Ferreira')
await page.fill('#auth-email', 'lucas@email.com')
await page.fill('#auth-password', 'demo123')
await page.press('#auth-password', 'Enter')
await page.waitForSelector('.hero-value', { timeout: 60000 })
await page.addStyleTag({ content: '.demo-banner,.offline-banner,.toast{display:none!important} *{transition:none!important;animation:none!important}' })
await page.waitForTimeout(800)

async function shot(name) {
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${out}/${name}.png` })
  console.log('ok', name)
}
async function nav(label) {
  const inNav = await page.evaluate((l) => {
    const b = [...document.querySelectorAll('.nav-btn')].find((x) => x.textContent.includes(l))
    if (b) b.click()
    return !!b
  }, label)
  if (!inNav) {
    await page.click('button.avatar-btn')
    await page.waitForTimeout(300)
    await page.click(`.menu button:has-text("${label}")`)
  }
  await page.waitForTimeout(700)
  await page.evaluate(() => window.scrollTo(0, 0))
}

await shot('inicio')

await page.evaluate(() => window.scrollTo(0, 560))
await shot('inicio-graficos')

await nav('Relatórios')
await page.evaluate(() => {
  const c = [...document.querySelectorAll('.card')].find((x) => x.innerText.startsWith('Gastos por'))
  window.scrollTo(0, c.getBoundingClientRect().top + window.scrollY - 70)
})
await shot('relatorios')

await nav('Viagens')
await shot('viagens')

await nav('Acerto')
await shot('acerto')

await nav('Histórico')
await shot('historico')

await nav('Início')
await page.click('.nav-fab')
await page.waitForSelector('#entry-price')
await page.fill('#entry-odo', '48.120')
await page.fill('#entry-price', '6,19')
await page.fill('#entry-amount', '250')
await page.evaluate(() => {
  document.activeElement?.blur()
  document.querySelector('.sheet')?.scrollTo(0, 0)
})
await shot('abastecer')

await browser.close()
