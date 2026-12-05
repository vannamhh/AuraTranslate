import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const DNS_NAMESPACE = '6ba7b810-9dad-11d1-80b4-00c04fd430c8'

function uuidV5(namespace: string, name: string): string {
  const hash = createHash('sha1')
    .update(Buffer.from(namespace.replace(/-/g, ''), 'hex'))
    .update(name, 'utf8')
    .digest()
  hash[6] = (hash[6]! & 0x0f) | 0x50
  hash[8] = (hash[8]! & 0x3f) | 0x80
  const hex = hash.subarray(0, 16).toString('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

describe('bundle.windows.wix.upgradeCode', () => {
  it('computes UUID v5 correctly for a known vector', () => {
    expect(uuidV5(DNS_NAMESPACE, 'python.org')).toBe('886313e1-3b8a-5372-9b90-0c9aee199e5d')
  })

  it('equals the code Tauri derived for the 1.3.0 installer, so the new MSI upgrades in place', () => {
    const conf = JSON.parse(readFileSync(join(__dirname, '../../src-tauri/tauri.conf.json'), 'utf8'))
    expect(conf.bundle.windows.wix.upgradeCode).toBe(uuidV5(DNS_NAMESPACE, 'AuraTranslate.exe.app.x64'))
  })
})

describe('bundle.windows.wix.template', () => {
  const root = join(__dirname, '../..')
  const conf = JSON.parse(readFileSync(join(root, 'src-tauri/tauri.conf.json'), 'utf8'))

  it('installs into Program Files\\ThoiXao while Programs and Features shows Thôi Xao', () => {
    expect(conf.productName).toBe('ThoiXao')
    expect(conf.bundle.windows.wix.template).toBe('wix/main.wxs')
    const template = readFileSync(join(root, 'src-tauri', conf.bundle.windows.wix.template), 'utf8')
    const installDirs = template.match(/<Directory Id="INSTALLDIR"[^>]*>/g)
    expect(installDirs).toEqual(['<Directory Id="INSTALLDIR" Name="ThoiXao"/>'])
    expect(template).toMatch(/<Product\s+Id="\*"\s+Name="Thôi Xao"/)
  })

  it('pins the Tauri CLI the template was copied from, so a bump forces a re-copy', () => {
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
    const template = readFileSync(join(root, 'src-tauri', conf.bundle.windows.wix.template), 'utf8')
    expect(template).toContain(`main.wxs of Tauri CLI ${pkg.devDependencies['@tauri-apps/cli']},`)
  })
})
