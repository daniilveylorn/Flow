// Seeds ../flow-content (or FLOW_CONTENT_DIR) with the Nameco example project from the Obsidian vault.
// Copies only; never modifies the vault. Crops the "After" panel from each before/after composite.
// Usage: node scripts/seed-nameco.ts [--force]
import fs from 'node:fs/promises'
import path from 'node:path'
import { chromium } from '@playwright/test'
import { stableStringify } from '../src/schema/serialize.ts'
import { validateBoard, validateProject } from '../src/schema/validate.ts'
import type { Board, FlowEdge, FlowNode, ImageRef, Link, Project } from '../src/schema/types.ts'

const REPO = path.resolve(import.meta.dirname, '..')
const CONTENT = path.resolve(process.env.FLOW_CONTENT_DIR ?? path.join(REPO, '../flow-content'))
const VAULT = process.env.NAMECO_VAULT ?? path.resolve(REPO, '../../hub-vault')
const DOCS = path.join(VAULT, 'Projects/Nameco/Documents')
const PDIR = path.join(CONTENT, 'projects/nameco')
const LIVE = 'http://localhost:5180' // verified local demo URL recorded in "Finish V2 Pages.md"

const obsidian = (file: string): Link => ({
  kind: 'obsidian',
  label: 'Obsidian note',
  href: `obsidian://open?vault=hub-vault&file=${encodeURIComponent(`Projects/Nameco/Tasks/${file}`)}`,
})

// Screens from "V2 Page Checklist.md" and each page note. Live paths only where the note names a real route or slug.
const SCREENS = [
  ['discover', 'Discover', '/discover', '/discover', 'Reads like a magazine: one lead cause beside four smaller ones, text-led updates and one full-width community challenge.'],
  ['all-causes', 'All causes', '/causes', '/causes', 'Search beside the title, filters in one line, larger photos in three columns and a wide featured cause opening each group.'],
  ['cause', 'Cause page', '/causes/:id', '/causes/pantry-deliveries', 'One story from a composed three-photo gallery to where the money goes, with one calm giving panel.'],
  ['checkout', 'Checkout', '/donate/:id', '', 'Asks one question: how much would you like to give? The amount leads; the cause photo shows what the gift could do.'],
  ['confirmation', 'Donation confirmation', '/donation-complete', '/donation-complete', 'A thank you first and a receipt second: the cause photo, a personal message and three connected next steps.'],
  ['impact', 'My Impact overview', '/my-impact', '/my-impact', 'A personal story instead of a dashboard. Outcomes such as "18 food parcels" are the largest text.'],
  ['recommendations', 'Recommendations', '/recommendations', '/recommendations', 'Suggestions grouped by why they are shown, led by one large feature with its reason above the title.'],
  ['organisation', 'Organisation page', '/organisations/:id', '/organisations/tartu-pantry', 'Introduced through its work: photo-led mission, key facts in one line and its cause shown as a feature.'],
  ['campaign', 'Campaign page', '/campaigns/:id', '/campaigns/seniors-kitchens-match', 'Photo, goal and one green button as one composition, with recent supporters and the matching partner.'],
  ['initiative', 'Initiative page', '/initiatives/:id', '/initiatives/warmer-winter', 'The campaign layout adapted for longer programmes, with clear steps and larger cause photo cards.'],
  ['businesses', 'Businesses', '/businesses', '/businesses', 'A lighter directory: simpler filters, larger logos with the amount given, and one invitation for companies.'],
  ['business', 'Business profile', '/businesses/:id', '/businesses/kase-bakery', 'Opens with what the business has given; contributions and supported causes form one photo-led list.'],
  ['gift', 'Give a gift', '/gift', '/gift', 'A large live gift card leads and the form supports it. Causes are chosen by photo.'],
  ['gift-details', 'Gift details', '/gift/:id', '', 'The sent card as the recipient sees it, with delivery as a connected line: created, delivered, opened.'],
  ['fundraiser', 'Start a fundraiser', '/fundraisers/new', '/fundraisers/new', 'Four short questions beside a live preview of the page being created.'],
] as const
const NOTE_FILE: Record<string, string> = {
  discover: 'V2 Discover', 'all-causes': 'V2 All Causes', cause: 'V2 Cause Page', checkout: 'V2 Checkout',
  confirmation: 'V2 Donation Confirmation', impact: 'V2 My Impact Overview', recommendations: 'V2 Recommendations',
  organisation: 'V2 Organisation Page', campaign: 'V2 Campaign Page', initiative: 'V2 Initiative Page',
  businesses: 'V2 Businesses', business: 'V2 Business Profile', gift: 'V2 Give a Gift', 'gift-details': 'V2 Gift Details',
  fundraiser: 'V2 Start a Fundraiser',
}

interface Crop { w: number; h: number; full: string; tw: number; th: number; thumb: string }

async function cropAll(): Promise<Record<string, Crop>> {
  const browser = await chromium.launch()
  const page = await browser.newPage()
  const out: Record<string, Crop> = {}
  for (const [key] of SCREENS) {
    for (const variant of ['desktop', 'phone'] as const) {
      const file = path.join(DOCS, `${NOTE_FILE[key]} ${variant}.webp`)
      const b64 = (await fs.readFile(file)).toString('base64')
      const thumbW = variant === 'desktop' ? 560 : 320
      const maxRatio = variant === 'desktop' ? 1.25 : 2
      out[`${key}-${variant}`] = await page.evaluate(async ({ b64, thumbW, maxRatio }) => {
        const blob = await (await fetch(`data:image/webp;base64,${b64}`)).blob()
        const img = await createImageBitmap(blob)
        const x0 = Math.floor(img.width / 2)
        const cw = img.width - x0
        const H = img.height
        const c = new OffscreenCanvas(cw, H)
        const ctx = c.getContext('2d', { willReadFrequently: true })!
        ctx.drawImage(img, x0, 0, cw, H, 0, 0, cw, H)
        const d = ctx.getImageData(0, 0, cw, H).data
        const bi = (2 * cw - 2) * 4 // background sample: top-right corner
        const bg = [d[bi], d[bi + 1], d[bi + 2]]
        const fg = (i: number) => Math.max(Math.abs(d[i] - bg[0]), Math.abs(d[i + 1] - bg[1]), Math.abs(d[i + 2] - bg[2])) > 6
        let top = -1, bottom = -1
        for (let y = 0; y < H; y++) {
          let n = 0
          for (let x = 0; x < cw; x++) if (fg((y * cw + x) * 4)) n++
          if (n > cw * 0.3) { if (top < 0) top = y; bottom = y }
        }
        const rows = bottom - top + 1
        let left = -1, right = -1
        for (let x = 0; x < cw; x++) {
          let n = 0
          for (let y = top; y <= bottom; y++) if (fg((y * cw + x) * 4)) n++
          if (n > rows * 0.3) { if (left < 0) left = x; right = x }
        }
        const w = right - left + 1, h = rows
        const crop = new OffscreenCanvas(w, h)
        crop.getContext('2d')!.drawImage(c, left, top, w, h, 0, 0, w, h)
        const tw = Math.min(thumbW, w)
        const th = Math.min(Math.round((h * tw) / w), Math.round(tw * maxRatio))
        const t = new OffscreenCanvas(tw, th)
        const tctx = t.getContext('2d')!
        tctx.imageSmoothingQuality = 'high'
        tctx.drawImage(crop, 0, 0, w, Math.round((th * w) / tw), 0, 0, tw, th)
        const url = async (cv: OffscreenCanvas, q: number) => {
          const b = await cv.convertToBlob({ type: 'image/webp', quality: q })
          const bytes = new Uint8Array(await b.arrayBuffer())
          let s = ''
          for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
          return btoa(s)
        }
        return { w, h, full: await url(crop, 0.86), tw, th, thumb: await url(t, 0.82) }
      }, { b64, thumbW, maxRatio })
    }
  }
  await browser.close()
  return out
}

function imageRef(key: string, crops: Record<string, Crop>, alt: string): ImageRef {
  const c = crops[key]
  return { asset: `${key}.webp`, w: c.w, h: c.h, alt, thumb: { asset: `${key}-thumb.webp`, w: c.tw, h: c.th } }
}

const card = (id: string, x: number, y: number, kind: 'pillar' | 'friction' | 'outcome' | 'task', title: string, details: string, extra: Partial<FlowNode> = {}): FlowNode =>
  ({ id, type: 'card', kind, title, details, x, y, w: 300, ...extra }) as FlowNode
const edge = (from: string, to: string, kind: FlowEdge['kind'], fromSide?: FlowEdge['fromSide'], toSide?: FlowEdge['toSide']): FlowEdge =>
  ({ id: `e_${from.slice(2)}-${to.slice(2)}`, from, to, kind, fromSide, toSide })

function flowBoard(crops: Record<string, Crop>): Board {
  const C = 340, R = 540
  const pos: Record<string, [number, number]> = {
    discover: [0, 0], 'all-causes': [C, 0], cause: [2 * C, 0], checkout: [3 * C, 0], confirmation: [4 * C, 0], impact: [5 * C, 0],
    recommendations: [C, R], organisation: [2 * C, R], campaign: [3 * C, R], gift: [4 * C, R], 'gift-details': [5 * C, R],
    businesses: [0, 2 * R], business: [C, 2 * R], initiative: [3 * C, 2 * R], fundraiser: [4 * C, 2 * R],
  }
  const nodes: FlowNode[] = [
    { id: 'n_flow-title', type: 'text', x: 0, y: -64, text: 'Nameco V2 donor flow · redesigned pages, 10 December 2026', size: 'm' },
  ]
  for (const [key, title, route, live, details] of SCREENS) {
    const links: Link[] = []
    if (live) links.push({ kind: 'live', label: 'Local demo', href: `${LIVE}${live}` })
    links.push(obsidian(NOTE_FILE[key]))
    nodes.push({
      id: `n_${key}`, type: 'screen', x: pos[key][0], y: pos[key][1], w: 280, title, meta: route, details,
      image: imageRef(`${key}-desktop`, crops, `${title}, desktop, after redesign`),
      variants: [{ label: 'Phone', image: imageRef(`${key}-phone`, crops, `${title}, phone, after redesign`) }],
      links,
    })
  }
  const edges = [
    edge('n_discover', 'n_all-causes', 'flow'), edge('n_all-causes', 'n_cause', 'flow'), edge('n_cause', 'n_checkout', 'flow'),
    edge('n_checkout', 'n_confirmation', 'flow'), edge('n_confirmation', 'n_impact', 'flow'),
    edge('n_discover', 'n_recommendations', 'flow', 'b', 'l'), edge('n_recommendations', 'n_cause', 'flow', 'r', 'b'),
    edge('n_organisation', 'n_cause', 'flow', 't', 'b'), edge('n_campaign', 'n_checkout', 'flow', 't', 'b'),
    edge('n_initiative', 'n_campaign', 'relates', 't', 'b'), edge('n_businesses', 'n_business', 'flow'),
    edge('n_business', 'n_organisation', 'relates', 'r', 'b'), edge('n_gift', 'n_gift-details', 'flow'),
  ]
  return { schema: 'flow.board/1', id: 'flow', nodes, edges }
}

function pillarsBoard(): Board {
  const X = 380
  const cols = [
    ['people', 'People and places first', 'Each main page opens with one dominant photo or one strong statement.',
      'Photos are mostly small, equal-sized thumbnails. They fill slots instead of telling the story.', 'cause',
      'Cause page: a composed gallery with one large photo and two smaller, a strong title and a readable story column.'],
    ['outcomes', 'Outcomes as the headline', '"18 food parcels" is the large type; euros and percentages support it. Nameco\'s own signature.',
      'Nearly all text sits between 13px and 19px at similar weights, so nothing leads the eye.', 'checkout',
      'Checkout: what the gift could do sits on the cause photo and updates as the amount changes.'],
    ['quiet', 'Quiet interface', 'Black, white and a warm off-white do most of the work. Green is kept for giving, progress and verified.',
      'Green is used for buttons, filters, icons, avatars, bars, links and the footer, so it no longer signals anything.', 'gift-details',
      'One green action per view with white text; all other actions dark, outlined or plain text.'],
    ['rhythm', 'Varied rhythm', 'Large and small, image and text, full and narrow. No two neighbouring sections share a layout.',
      'Almost every page is built the same way: title, filter row, line, small heading, rows or a four-column grid.', 'discover',
      'Discover is paced as an editorial page, alternating large features, compact rows and text-led moments.'],
  ] as const
  const nodes: FlowNode[] = [{ id: 'n_pillars-title', type: 'text', x: 0, y: -64, text: 'Design pillars mapped to V2 screens', size: 'm' }]
  const edges: FlowEdge[] = []
  const link = obsidian('General V2 Design Improvement')
  cols.forEach(([k, name, pillar, friction, screen, outcome], i) => {
    const x = i * X
    nodes.push(card(`n_${k}-friction`, x, 0, 'friction', 'Generic today', friction, { links: [link] }))
    nodes.push(card(`n_${k}-pillar`, x, 190, 'pillar', name, pillar, { links: [link] }))
    nodes.push({ id: `n_${k}-screen`, type: 'ref', x: x + 10, y: 390, w: 280, ref: { board: 'flow', node: `n_${screen}` } })
    nodes.push(card(`n_${k}-outcome`, x, 900, 'outcome', 'Intended outcome', outcome, { links: [link] }))
    edges.push(edge(`n_${k}-friction`, `n_${k}-pillar`, 'relates', 'b', 't'))
    edges.push(edge(`n_${k}-pillar`, `n_${k}-screen`, 'flow', 'b', 't'))
    edges.push(edge(`n_${k}-screen`, `n_${k}-outcome`, 'flow', 'b', 't'))
  })
  nodes.push(card('n_payment-fails', X, 1090, 'friction', 'Payment fails',
    'If a payment fails, checkout moves to a clear message.', { links: [obsidian('V2 Checkout')] }))
  edges.push(edge('n_outcomes-outcome', 'n_payment-fails', 'failure', 'b', 't'))
  return { schema: 'flow.board/1', id: 'pillars', nodes, edges }
}

function devBoard(): Board {
  const design = obsidian('General V2 Design Improvement')
  const task = (id: string, i: number, group: string, title: string, details: string, status: 'open' | 'active' | 'done', progress?: [number, number], link = design) =>
    ({ id, type: 'card', kind: 'task', title, details, status, progress, x: 20, y: 48 + i * 180, w: 300, group, links: [link] }) as FlowNode
  const group = (id: string, x: number, title: string, n: number): FlowNode =>
    ({ id, type: 'group', title, x, y: 0, w: 340, h: 48 + n * 180 + 4 })
  const nodes: FlowNode[] = [
    { id: 'n_dev-title', type: 'text', x: 0, y: -64, text: 'Investor demo: V2 development stages', size: 'm' },
    group('n_g-foundations', 0, 'Foundations', 3),
    task('n_finish-pages', 0, 'n_g-foundations', 'Finish V2 pages', 'All missing screens built in the V2 style and browser-verified with Playwright.', 'done', [33, 33], obsidian('Finish V2 Pages')),
    task('n_foundations', 1, 'n_g-foundations', 'Visual foundations', 'Type scale, colour roles, buttons and forms done. Controls, photography and page frames remain.', 'active', [5, 8]),
    task('n_proof', 2, 'n_g-foundations', 'First proof', 'Cause page and My Impact overview finished; direction approved 10 December 2026.', 'done', [2, 2]),
    group('n_g-pages', 420, 'Page redesigns', 6),
    task('n_browse', 0, 'n_g-pages', 'Discover and cause browsing', 'Discover, All Causes, cause, campaign, organisation, business and recommendations.', 'done', [9, 9]),
    task('n_donate', 1, 'n_g-pages', 'Donations and checkout', 'Checkout, confirmation, gift and Start a Fundraiser.', 'done', [4, 4]),
    task('n_impact-tiers', 2, 'n_g-pages', 'My Impact and tiers', 'Overview done. Next: donations, achievements and the tier journey.', 'active', [1, 4]),
    task('n_community', 3, 'n_g-pages', 'Community and groups', 'Groups, group and challenge pages, challenges and leaderboards.', 'open', [0, 4]),
    task('n_transparency', 4, 'n_g-pages', 'Transparency', 'Overview graphic, cause reports table and the verification sequence.', 'open', [0, 3]),
    task('n_accounts', 5, 'n_g-pages', 'Accounts, onboarding and information', 'Sign in, profile, settings, articles, about, help and legal pages.', 'open', [0, 6]),
    group('n_g-release', 840, 'Investor demo release', 5),
    task('n_quality', 0, 'n_g-release', 'Final quality pass', 'Review main pages side by side, fix phone sideways scrolling and text slips, confirm routes.', 'open', [0, 3]),
    task('n_devpanel', 1, 'n_g-release', 'Remove internal controls', 'Remove the developer panel, inspection labels and internal review controls from the demo.', 'open', undefined, obsidian('Investor Demo')),
    task('n_walkthrough', 2, 'n_g-release', 'Guided walkthrough', 'Optional explanatory hotspots and a dismissible guided walkthrough.', 'open', undefined, obsidian('Investor Demo')),
    task('n_verify', 3, 'n_g-release', 'Verify core journeys', 'Core navigation, donation journeys and representative desktop interactions.', 'open', undefined, obsidian('Investor Demo')),
    task('n_demo-url', 4, 'n_g-release', 'Record demo URL', 'Start the local demo server, verify it loads and record its actual URL.', 'open', undefined, obsidian('Investor Demo')),
    { id: 'n_blocker', type: 'note', x: 420, y: 1156, w: 340, text: 'Phone sideways scrolling remains on Donations, Transparency and Onboarding.' },
  ]
  const edges = [
    edge('n_foundations', 'n_proof', 'depends', 'b', 't'),
    edge('n_proof', 'n_browse', 'depends'),
    edge('n_g-pages', 'n_quality', 'depends'),
    edge('n_quality', 'n_verify', 'depends', 'b', 't'),
  ]
  return { schema: 'flow.board/1', id: 'dev', nodes, edges }
}

async function main() {
  const force = process.argv.includes('--force')
  if (!force && (await fs.stat(PDIR).catch(() => null))) {
    console.error(`${PDIR} exists. Re-run with --force to overwrite the seeded files.`)
    process.exit(1)
  }
  const crops = await cropAll()
  const project: Project = {
    schema: 'flow.project/1', id: 'nameco', name: 'Nameco',
    boards: [{ id: 'flow', name: 'User flow' }, { id: 'pillars', name: 'Design pillars' }, { id: 'dev', name: 'Development' }],
  }
  const boards = [flowBoard(crops), pillarsBoard(), devBoard()]
  const errors = [...validateProject(project), ...boards.flatMap((b) => validateBoard(b).map((e) => `${b.id}: ${e}`))]
  if (errors.length) throw new Error(errors.join('\n'))

  await fs.mkdir(path.join(PDIR, 'assets'), { recursive: true })
  await fs.mkdir(path.join(PDIR, 'boards'), { recursive: true })
  for (const [key, c] of Object.entries(crops)) {
    await fs.writeFile(path.join(PDIR, 'assets', `${key}.webp`), Buffer.from(c.full, 'base64'))
    await fs.writeFile(path.join(PDIR, 'assets', `${key}-thumb.webp`), Buffer.from(c.thumb, 'base64'))
  }
  await fs.writeFile(path.join(PDIR, 'project.json'), stableStringify(project))
  for (const b of boards) await fs.writeFile(path.join(PDIR, 'boards', `${b.id}.json`), stableStringify(b))
  console.log(`Seeded ${PDIR}: ${boards.length} boards, ${Object.keys(crops).length} screenshots`)
  for (const [k, c] of Object.entries(crops)) console.log(`${k} ${c.w}x${c.h} thumb ${c.tw}x${c.th}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})

