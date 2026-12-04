import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const SCRIPT = join(__dirname, '../../scripts/release-checksums.mjs')
const NOTES = '## AuraTranslate\n\n### Bản cài này không được ký số\n'
let dir: string

function run(args: string[]) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' })
}
function file(name: string, content: string) {
  const path = join(dir, name)
  writeFileSync(path, content)
  return path
}

function sizeArgs() {
  const mac = file('size-mac.json', JSON.stringify({ os: 'macOS', installerBytes: 9, payloadBytes: 345_000_001, webview2Bytes: 0 }))
  const win = file('size-win.json', JSON.stringify({ os: 'Windows', installerBytes: 9, payloadBytes: 346_000_002, webview2Bytes: 127_000_003 }))
  return ['--sizes', mac, '--sizes', win]
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'release-checksums-'))
  file('notes.md', NOTES)
})
afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
})

describe('release-checksums', () => {
  it('writes SHA256SUMS.txt and a body with both hashes and both verify commands', () => {
    const dmg = file('x.dmg', 'abc')
    const msi = file('y.msi', 'hello')
    const out = join(dir, 'out')
    const r = run(['--notes', join(dir, 'notes.md'), '--out-dir', out, ...sizeArgs(), dmg, msi])
    expect(r.status).toBe(0)
    const sums = readFileSync(join(out, 'SHA256SUMS.txt'), 'utf8').trimEnd().split('\n')
    expect(sums).toHaveLength(2)
    for (const line of sums) expect(line).toMatch(/^[0-9a-f]{64}  [^/\\]+$/)
    const abc = createHash('sha256').update('abc').digest('hex')
    expect(abc.startsWith('ba7816bf')).toBe(true)
    expect(sums[0]).toBe(`${abc}  x.dmg`)
    expect(sums[1]).toBe(`${createHash('sha256').update('hello').digest('hex')}  y.msi`)
    const body = readFileSync(join(out, 'release-body.md'), 'utf8')
    expect(body.startsWith(NOTES)).toBe(true)
    expect(body).toContain('### Kiểm tra tệp tải về (SHA-256)')
    for (const line of sums) {
      const [hash, name] = line.split('  ')
      expect(body).toContain(hash)
      expect(body).toContain(name)
    }
    expect(body).toContain('shasum -a 256 x.dmg')
    expect(body).toContain('shasum -a 256 -c --ignore-missing SHA256SUMS.txt')
    expect(body).toContain('Get-FileHash .\\y.msi -Algorithm SHA256')
  })

  it('fails on a missing file and writes nothing', () => {
    const out = join(dir, 'out')
    const r = run(['--notes', join(dir, 'notes.md'), '--out-dir', out, ...sizeArgs(), join(dir, 'nope.dmg')])
    expect(r.status).not.toBe(0)
    expect(r.stderr).toContain('nope.dmg')
    expect(existsSync(out)).toBe(false)
  })

  it('fails with usage when no file is given', () => {
    const out = join(dir, 'out')
    const r = run(['--notes', join(dir, 'notes.md'), '--out-dir', out, ...sizeArgs()])
    expect(r.status).not.toBe(0)
    expect(r.stderr).toContain('usage')
    expect(existsSync(out)).toBe(false)
  })

  it('fails with usage when no --sizes is given and writes nothing', () => {
    const a = file('a.dmg', '1')
    const out = join(dir, 'out')
    const r = run(['--notes', join(dir, 'notes.md'), '--out-dir', out, a])
    expect(r.status).toBe(1)
    expect(r.stderr).toContain('usage')
    expect(existsSync(out)).toBe(false)
  })

  it('fails on two paths with the same basename', () => {
    mkdirSync(join(dir, 'one'))
    mkdirSync(join(dir, 'two'))
    const a = file('one/a.dmg', '1')
    const b = file('two/a.dmg', '2')
    const out = join(dir, 'out')
    const r = run(['--notes', join(dir, 'notes.md'), '--out-dir', out, ...sizeArgs(), a, b])
    expect(r.status).not.toBe(0)
    expect(r.stderr).toContain('a.dmg')
    expect(existsSync(out)).toBe(false)
  })

  it('fails on a missing notes file and writes nothing', () => {
    const a = file('a.dmg', '1')
    const out = join(dir, 'out')
    const r = run(['--notes', join(dir, 'missing.md'), '--out-dir', out, ...sizeArgs(), a])
    expect(r.status).not.toBe(0)
    expect(r.stderr).toContain('missing.md')
    expect(existsSync(out)).toBe(false)
  })

  describe('NFR6 size lines', () => {
    const MAC = { os: 'macOS', installerBytes: 9, payloadBytes: 345_000_001, webview2Bytes: 0 }
    const WIN = { os: 'Windows', installerBytes: 9, payloadBytes: 346_000_002, webview2Bytes: 127_000_003 }
    function sizes(name: string, value: unknown) {
      return file(name, JSON.stringify(value))
    }
    function runWith(...reports: string[]) {
      const dmg = file('x.dmg', 'abc')
      const msi = file('y.msi', 'hello')
      const out = join(dir, 'out')
      const args = ['--notes', join(dir, 'notes.md'), '--out-dir', out, ...reports.flatMap((r) => ['--sizes', r]), dmg, msi]
      return { r: run(args), out }
    }

    it('appends payload and WebView2 lines for both systems', () => {
      const { r, out } = runWith(sizes('mac.json', MAC), sizes('win.json', WIN))
      expect(r.status).toBe(0)
      const body = readFileSync(join(out, 'release-body.md'), 'utf8')
      expect(body).toContain('### Dung lượng (NFR6)')
      expect(body).toContain('macOS, payload sản phẩm: 345,000,001 byte')
      expect(body).toContain('macOS, WebView2: 0 byte (không nhúng, dùng WKWebView của hệ điều hành)')
      expect(body).toContain('Windows, payload sản phẩm: 346,000,002 byte')
      expect(body).toContain('WebView2 Runtime nhúng (không tính vào trần): 127,000,003 byte')
      expect(body.indexOf('### Dung lượng (NFR6)')).toBeLessThan(body.indexOf('### Kiểm tra tệp tải về'))
    })

    it('writes the lines and stays green when a payload is over the 500,000,000-byte ceiling', () => {
      const { r, out } = runWith(sizes('mac.json', { ...MAC, payloadBytes: 612_000_004 }), sizes('win.json', WIN))
      expect(r.status).toBe(0)
      expect(readFileSync(join(out, 'release-body.md'), 'utf8')).toContain('macOS, payload sản phẩm: 612,000,004 byte')
    })

    it.each([
      ['a payload of 0', { ...MAC, payloadBytes: 0 }, 'payloadBytes'],
      ['no payload field', { os: 'macOS' }, 'payloadBytes'],
      ['a Windows report without WebView2', { ...WIN, webview2Bytes: 0 }, 'webview2Bytes'],
    ])('fails on %s and writes nothing', (_label, bad, field) => {
      const good = bad.os === 'Windows' ? MAC : WIN
      const { r, out } = runWith(sizes('bad.json', bad), sizes('good.json', good))
      expect(r.status).not.toBe(0)
      expect(r.stderr).toContain(field)
      expect(existsSync(out)).toBe(false)
    })

    it('fails when one system has no report and names it', () => {
      const { r, out } = runWith(sizes('mac.json', MAC))
      expect(r.status).not.toBe(0)
      expect(r.stderr).toContain('Windows')
      expect(existsSync(out)).toBe(false)
    })

    it('fails on a missing or unreadable report file', () => {
      const { r, out } = runWith(sizes('mac.json', MAC), join(dir, 'gone.json'))
      expect(r.status).not.toBe(0)
      expect(r.stderr).toContain('gone.json')
      expect(existsSync(out)).toBe(false)
    })
  })
})
