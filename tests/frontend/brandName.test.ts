import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(__dirname, '../..')

function stringValues(node: unknown, out: string[] = []): string[] {
  if (typeof node === 'string') out.push(node)
  else if (node && typeof node === 'object') for (const v of Object.values(node)) stringValues(v, out)
  return out
}

describe('display name', () => {
  it('no vi.json value still says AuraTranslate except the repository path', () => {
    const values = stringValues(JSON.parse(readFileSync(join(root, 'src/i18n/vi.json'), 'utf8')))
    const stale = values.filter((v) => v.replace('vannamhh/AuraTranslate', '').includes('AuraTranslate'))
    expect(stale).toEqual([])
  })

  it('no string literal in main.ts still says AuraTranslate', () => {
    const lines = readFileSync(join(root, 'src/main.ts'), 'utf8').split('\n')
    const stale = lines.filter((l) => /['"`][^'"`]*AuraTranslate/.test(l) && !l.trimStart().startsWith('//'))
    expect(stale).toEqual([])
  })
})
