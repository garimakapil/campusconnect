import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn, spawnSync } from 'node:child_process'

// Each browser run gets a new SQLite database. No deployment credentials are used.
const directory = mkdtempSync(join(tmpdir(), 'campusconnect-qa-'))
const cwd = fileURLToPath(new URL('../../backend/', import.meta.url))
const env = { ...process.env, CAMPUSCONNECT_TEST_SQLITE: join(directory, 'qa.sqlite3') }
const python = process.env.QA_PYTHON || 'python'
const settings = '--settings=config.test_settings'
const cleanup = () => { try { rmSync(directory, { recursive: true, force: true }) } catch { /* Windows may still hold SQLite open */ } }
process.on('exit', cleanup)
for (const args of [['manage.py', 'migrate', settings, '--noinput'], ['manage.py', 'seed_qa', settings]]) {
  const result = spawnSync(python, args, { cwd, env, stdio: 'inherit' })
  if (result.status !== 0) throw new Error(`QA setup failed: ${result.error?.message || result.status}`)
}
const server = spawn(python, ['manage.py', 'runserver', '127.0.0.1:8009', '--noreload', settings], { cwd, env, stdio: 'inherit' })
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal))
server.on('exit', code => process.exit(code || 0))
