// Deploys committed code only: builds a clean checkout of HEAD, refuses unpushed or modified tracked files, tags the deployment with the commit SHA.
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const run = (cmd, opts = {}) => execSync(cmd, { stdio: 'inherit', ...opts })
const out = cmd => execSync(cmd, { encoding: 'utf8' }).trim()
if (out('git status --porcelain --untracked-files=no')) throw new Error('Tracked files have uncommitted changes. Commit first.')
run('git fetch origin main --quiet')
const sha = out('git rev-parse HEAD')
if (sha !== out('git rev-parse origin/main')) throw new Error('HEAD differs from origin/main. Push (or pull) first.')
const message = out('git log -1 --format=%s')
const repo = process.cwd()
const content = path.resolve(process.env.FLOW_CONTENT_DIR ?? path.join(repo, '../flow-content'))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'flow-deploy-'))
const dir = path.join(tmp, 'src')
run(`git worktree add --detach "${dir}" ${sha}`)
const link = path.join(dir, 'node_modules')
try {
  fs.symlinkSync(path.join(repo, 'node_modules'), link, 'junction')
  const env = { ...process.env, FLOW_CONTENT_DIR: content, WRANGLER_HIDE_BANNER: 'true' }
  run('npx vite build', { cwd: dir, env })
  run('node scripts/export-static.mjs', { cwd: dir, env })
  run(`npx wrangler pages deploy dist --project-name flow-workspace --branch main --commit-hash ${sha} --commit-message "${message.replace(/"/g, '')}" --commit-dirty=false`, { cwd: dir, env })
  console.log(`Deployed commit ${sha}`)
} finally {
  try { fs.rmdirSync(link) } catch { /* link missing */ }
  run(`git worktree remove --force "${dir}"`)
  fs.rmSync(tmp, { recursive: true, force: true })
}
