import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const SCRIPT = join(__dirname, '../../scripts/release-latest-json.mjs')
const TAR = 'thoixao_1.5.0_universal.app.tar.gz'
const MSI = 'thoixao_1.5.0_x64_en-US.msi'
let dir: string

function file(name: string, content: string) {
  writeFileSync(join(dir, name), content)
  return join(dir, name)
}

function run(overrides: Record<string, string> = {}) {
  const args = {
    '--version': '1.5.0',
    '--tag': 'v1.5.0',
    '--repo': 'vannamhh/ThoiXao',
    '--out': join(dir, 'latest.json'),
    '--darwin': join(dir, TAR),
    '--windows': join(dir, MSI),
    ...overrides,
  }
  return spawnSync(process.execPath, [SCRIPT, ...Object.entries(args).flat()], { encoding: 'utf8' })
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'release-latest-json-'))
  file(TAR, 'tar')
  file(`${TAR}.sig`, 'SIG-TAR\n')
  file(MSI, 'msi')
  file(`${MSI}.sig`, 'SIG-MSI\n')
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

describe('release-latest-json', () => {
  it('writes the three platform keys with the renamed file names and their own signatures', () => {
    const r = run()
    expect(r.status).toBe(0)
    const manifest = JSON.parse(readFileSync(join(dir, 'latest.json'), 'utf8'))
    expect(manifest.version).toBe('1.5.0')
    expect(Number.isNaN(Date.parse(manifest.pub_date))).toBe(false)
    expect(Object.keys(manifest.platforms).sort()).toEqual(['darwin-aarch64', 'darwin-x86_64', 'windows-x86_64'])
    const base = 'https://github.com/vannamhh/ThoiXao/releases/download/v1.5.0/'
    expect(manifest.platforms['darwin-x86_64']).toEqual({ signature: 'SIG-TAR', url: `${base}${TAR}` })
    expect(manifest.platforms['darwin-aarch64']).toEqual(manifest.platforms['darwin-x86_64'])
    expect(manifest.platforms['windows-x86_64']).toEqual({ signature: 'SIG-MSI', url: `${base}${MSI}` })
  })

  it.each([
    ['a missing .sig', () => rmSync(join(dir, `${MSI}.sig`)), {}],
    ['an empty .sig', () => file(`${TAR}.sig`, '  \n'), {}],
    ['a tag that differs from the version', () => undefined, { '--tag': 'v1.5.1' }],
    ['a version that is not x.y.z', () => undefined, { '--version': '1.5', '--tag': 'v1.5' }],
    ['a repo that is not owner/name', () => undefined, { '--repo': 'ThoiXao' }],
  ])('refuses %s and writes nothing', (_name, arrange, overrides) => {
    arrange()
    const r = run(overrides as Record<string, string>)
    expect(r.status).toBe(1)
    expect(existsSync(join(dir, 'latest.json'))).toBe(false)
  })
})
