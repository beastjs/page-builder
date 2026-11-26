import { expect, test, type Page } from '@playwright/test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createServer } from 'vite'
import { beastOctane } from 'beast-tsrx/vite'
import tailwindcss from '@tailwindcss/vite'

const entry = `import { createRoot } from 'octane'
import App from './App.btsx'
import './style.css'

const container = document.getElementById('app')
if (container === null) throw new Error('Missing #app container.')

createRoot(container).render(App, { docsUrl: 'https://beast.example/docs' })
`

const app = `import { useState } from 'octane'

props { docsUrl }: { docsUrl: string }
setup const [count, setCount] = useState(0)

main
  h1#intro Build fast apps fast.
  button(type="button" onClick={() => setCount(count + 1)}) Count #{count}
  a(href={docsUrl}) Documentation
`

async function openBuilder(page: Page) {
  await page.getByRole('button', { name: 'Open Beast page builder', exact: true }).click()
  await expect(page.getByText('Builder ready', { exact: true })).toBeVisible()
}

test('a fresh starter can install a section, add reusable Tabs, and publish its first route', async ({ page }) => {
  test.setTimeout(60_000)
  await mkdir('.cache', { recursive: true })
  const root = await mkdtemp(resolve('.cache/starter-browser-'))
  let server: Awaited<ReturnType<typeof createServer>> | undefined
  try {
    await mkdir(join(root, 'src'))
    await writeFile(join(root, 'index.html'), '<!doctype html><div id="app"></div><script type="module" src="/src/main.ts"></script>')
    await writeFile(join(root, 'src/main.ts'), entry)
    await writeFile(join(root, 'src/App.btsx'), app)
    await writeFile(join(root, 'src/style.css'), '@import "tailwindcss";\n')
    const { beastPageBuilder } = await import(pathToFileURL(resolve('dist/vite.js')).href)
    server = await createServer({
      root, configFile: false, plugins: [tailwindcss(), beastOctane(), beastPageBuilder()],
      server: { host: '127.0.0.1', port: 0, fs: { allow: [resolve('.')] } },
    })
    await server.listen()
    const base = server.resolvedUrls!.local[0]!
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(base)
    await expect(page.getByRole('heading', { name: 'Build fast apps fast.' })).toBeVisible()

    await openBuilder(page)
    await page.getByRole('button', { name: /^Browse the section library/ }).click()
    await expect(page.getByLabel('Add to', { exact: true })).toHaveValue('src/App.btsx')
    await page.locator('[data-kind="hero"]').click()
    await page.locator('[data-template="hero-default"]').click()
    await expect(page.locator('.planned-file')).toHaveCount(3)
    await page.getByRole('button', { name: 'Add section', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Section added' })).toBeVisible()
    await page.getByRole('button', { name: 'Close builder', exact: true }).click()
    await expect(page.locator('[data-section="hero"]')).toBeVisible()

    await openBuilder(page)
    await page.getByRole('button', { name: /^Add Tabs to a page/ }).click()
    await expect(page.getByRole('combobox', { name: 'Page route' })).toHaveValue('Home · /')
    await page.getByLabel('Tabs label', { exact: true }).fill('Page links')
    await page.getByLabel('label · Tab 1', { exact: true }).fill('Intro')
    await page.getByLabel('href · Tab 1', { exact: true }).fill('#intro')
    await page.getByRole('button', { name: 'Review Tabs', exact: true }).click()
    await expect(page.locator('.planned-file')).toHaveCount(2)
    await page.getByRole('button', { name: 'Add Tabs', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Your tabs are ready.' })).toBeVisible()
    await page.getByRole('button', { name: 'Close builder', exact: true }).click()
    const tabs = page.getByRole('navigation', { name: 'Page links' })
    await expect(tabs.getByRole('link', { name: 'Intro' })).toHaveAttribute('aria-current', 'location')

    await openBuilder(page)
    await page.getByRole('button', { name: /^Create a new page/ }).click()
    await page.getByLabel('Page name', { exact: true }).fill('AboutPage')
    await page.getByLabel('BTSX page source').fill('main\n  h1 About this starter\n')
    await page.getByRole('button', { name: 'Review page' }).click()
    await expect(page.locator('.planned-file')).toHaveCount(4)
    await page.getByRole('button', { name: 'Create page', exact: true }).click()
    await page.getByRole('link', { name: 'Open page', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'About this starter' })).toBeVisible({ timeout: 20_000 })
    await expect(page).toHaveURL(new URL('/about', base).href)

    await openBuilder(page)
    await page.getByRole('button', { name: /^Browse the section library/ }).click()
    await expect(page.getByLabel('Add to', { exact: true })).toHaveValue('src/RootLayout.btsx')
    await page.locator('[data-kind="topbar"]').click()
    await page.locator('[data-template="topbar-default"]').click()
    await expect(page.getByLabel('Proposed src/RootLayout.btsx')).toContainText("import Topbar from './sections/Topbar.btsx'")
    await page.getByRole('button', { name: 'Add section', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Section added' })).toBeVisible()
    await page.getByRole('button', { name: 'Close builder', exact: true }).click()
    await expect(page.locator('[data-section="topbar"]')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'About this starter' })).toBeVisible()

    await page.goto(base)
    await expect(page.getByRole('heading', { name: 'Build fast apps fast.' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Documentation' })).toHaveAttribute('href', 'https://beast.example/docs')
    await page.getByRole('button', { name: 'Count 0' }).click()
    await expect(page.getByRole('button', { name: 'Count 1' })).toBeVisible()
    await expect(tabs).toBeVisible()
    await expect(page.locator('[data-section="hero"]')).toBeVisible()
    await expect(page.locator('[data-section="topbar"]')).toBeVisible()
  } finally {
    await server?.close()
    await rm(root, { recursive: true, force: true })
  }
})
