// Usage: node scripts/capture.mjs <label>  -> screenshots/iterations/<label>-<board>.png (1440x900) against the running dev server
import { chromium } from '@playwright/test'
const label = process.argv[2] ?? 'shot'
const url = process.env.FLOW_URL ?? 'http://127.0.0.1:5190'
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
await p.goto(url); await p.waitForSelector('.react-flow__node')
const names = ['user-flow', 'design-pillars', 'development']
for (const [i, n] of names.entries()) { await p.locator('.tab').nth(i).click(); await p.waitForTimeout(600); await p.screenshot({ path: `screenshots/iterations/${label}-${n}.png` }) }
await b.close()
