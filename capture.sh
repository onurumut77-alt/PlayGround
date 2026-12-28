#!/usr/bin/env bash
set -euo pipefail

: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory}"

/usr/bin/time -p node --input-type=module <<'NODE'
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

const url = process.env.CAPTURE_URL
const output = process.env.CAPTURE_DIR
const runtime = join(process.env.HOME, '.local/share/omgithub-playwright')
let browser
let exitCode = 1
const transient = error => Object.assign(error instanceof Error ? error : new Error(String(error)), { exitCode: 75 })

try {
  new URL(url)
  mkdirSync(output, { recursive: true })
  const require = createRequire(join(runtime, 'package.json'))
  const { chromium } = require('playwright')
  const config = JSON.parse(await readFile(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'))
  if (process.platform === 'linux') {
    const display = (await readFile(join(runtime, 'display'), 'utf8')).trim()
    if (display) process.env.DISPLAY ||= `:${display}`
  }
  browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }).catch(error => { throw transient(error) })

  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }).catch(error => { throw transient(error) })
    page.setDefaultTimeout(30000)
    const pageErrors = []
    page.on('pageerror', error => pageErrors.push(error.message))
    const response = await page.goto(url, { waitUntil: 'load', timeout: 45000 }).catch(error => { throw transient(error) })
    if (!response) throw transient(new Error(`No response from ${url}`))
    if (!response.ok()) {
      const temporary = response.status() >= 500 || [408, 429].includes(response.status())
      throw Object.assign(new Error(`HTTP ${response.status()} loading ${url}`), { exitCode: temporary ? 75 : 1 })
    }
    await page.locator('#board').waitFor({ state: 'visible', timeout: 30000 })
    await page.waitForFunction(() => document.querySelectorAll('#board .cell').length >= 40 && document.querySelector('#rollBtn') && document.querySelector('#turnName') && document.body.innerText.trim().length > 30, null, { timeout: 30000 })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(500)
    if (pageErrors.length) throw new Error(`Page rendering error: ${pageErrors.join('; ')}`)
    await page.screenshot({ path: join(output, `final-${name}.png`), fullPage: true, timeout: 30000 }).catch(error => {
      if (!browser.isConnected() || error.name === 'TimeoutError') throw transient(error)
      throw error
    })
    await page.close()
    console.log(`Captured ${name} (${width}x${height}) from ${url}`)
  }
  exitCode = 0
} catch (error) {
  console.error(error)
  exitCode = error.exitCode || 1
} finally {
  if (browser) {
    try { await browser.close() }
    catch (error) { console.error(error); if (exitCode === 0) exitCode = 75 }
  }
}
process.exitCode = exitCode
NODE
