import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = resolve(__dirname, '../..')
const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8')
const stripComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '')
const styleOf = (sfc: string): string => stripComments(/<style[^>]*>([\s\S]*)<\/style>/.exec(sfc)?.[1] ?? '')
const templateOf = (sfc: string): string => /<template>([\s\S]*)<\/template>\s*<style/.exec(sfc)?.[1] ?? ''

function bodies(css: string, selector: string): string[] {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter((m) => m[1]!.split(',').some((s) => s.trim() === selector))
    .map((m) => m[2]!)
}

function body(css: string, selector: string): string {
  const hits = bodies(css, selector)
  expect(hits.length, `no rule for ${selector}`).toBeGreaterThan(0)
  return hits.join(';')
}

const SCREENS = [
  { file: 'src/GlossaryManageOverlay.vue', list: '.gm-list', row: '.gm-row-current', badge: '.gm-badge' },
  { file: 'src/TmManageOverlay.vue', list: '.tm-list', row: '.tm-row-current', badge: '.tm-badge' },
  { file: 'src/ConventionManageOverlay.vue', list: '.cvm-table', row: '.cvm-row-current', badge: '.cvm-badge' },
] as const

describe('management screens: Sửa and Xoá are icons on the row', () => {
  for (const { file } of SCREENS) {
    it(`${file} puts two named icon buttons in a .ui-row-acts wrapper and no text Sửa/Xoá button`, () => {
      const tpl = templateOf(read(file))
      const wrapper = /class="[^"]*ui-row-acts[^"]*"[\s\S]*?<\/span>/.exec(tpl)
      expect(wrapper, 'no .ui-row-acts wrapper').not.toBeNull()
      const icons = [...wrapper![0].matchAll(/<button[\s\S]*?<\/button>/g)].map((m) => m[0])
      expect(icons).toHaveLength(2)
      for (const [index, name] of ['edit', 'delete'].entries()) {
        expect(icons[index]).toContain('class="ui-icon-btn"')
        expect(icons[index]).toContain('tabindex="-1"')
        expect(icons[index]).toMatch(/:aria-label="t\(/)
        expect(icons[index]).toContain(`<AppIcon name="${name}" />`)
      }
      expect(tpl).not.toMatch(/\{\{\s*t\('[a-z.]*manage\.edit'\)\s*\}\}/)
    })
  }

  it('Convention keeps Save/Cancel as text buttons while a row is edited', () => {
    const tpl = templateOf(read('src/ConventionManageOverlay.vue'))
    expect(tpl).toContain('data-convention-save')
    expect(tpl).toContain('data-convention-cancel')
  })
})

describe('management screens: the table draws no frame on focus and the current row carries a 2px primary bar', () => {
  for (const { file, list, row } of SCREENS) {
    it(`${file}`, () => {
      const css = styleOf(read(file))
      const focus = body(css, `${list}:focus-visible`)
      expect(focus).toMatch(/outline:\s*none/)
      expect(focus).not.toMatch(/border/)
      const current = body(css, row) + ';' + bodies(css, `${row} > td:first-child`).join(';')
      expect(current).toMatch(/surface-accent/)
      expect(current).toMatch(/border-left(-color)?:[^;]*(2px solid )?var\(--color-primary\)/)
    })
  }
})

describe('management screens: the current row keeps its status bar inside the primary bar', () => {
  const CASES = [
    { file: 'src/GlossaryManageOverlay.vue', row: '.gm-row-current', work: '.gm-row-current.gm-row-bar-work > td:first-child::before' },
    { file: 'src/ConventionManageOverlay.vue', row: '.cvm-row-current', work: '.cvm-row-current.cvm-row-bar-work > td:first-child::before' },
  ]
  for (const { file, row, work } of CASES) {
    it(`${file} draws the status bar with a ::before inside the 2px primary border`, () => {
      const css = styleOf(read(file))
      expect(body(css, `${row} > td:first-child`)).toMatch(/position:\s*relative/)
      const rule = css.match(/([^{}]+)\{([^{}]*)\}/g)?.find((r) => r.includes(work)) ?? ''
      expect(rule).toMatch(/position:\s*absolute/)
      expect(rule).toMatch(/border-left:\s*2px solid var\(--color-confirmed\)/)
    })
  }

  it('Glossary pending rows keep the dashed draft bar when current', () => {
    const css = styleOf(read('src/GlossaryManageOverlay.vue'))
    expect(body(css, '.gm-row-current.gm-row-bar-pending > td:first-child::before')).toMatch(/border-left:\s*2px dashed var\(--color-draft\)/)
  })

  it('Glossary no longer re-declares the dead .gm-badge-shadowed block', () => {
    expect(styleOf(read('src/GlossaryManageOverlay.vue'))).not.toMatch(/(^|\n)\.gm-badge-shadowed\s*\{/)
  })
})

describe('management screens: bottom bar and labels', () => {
  it('Glossary bottom bar keeps Đẩy lên Toàn cục, Chuyển lên/xuống and CSV as Secondary buttons', () => {
    const tpl = templateOf(read('src/GlossaryManageOverlay.vue'))
    for (const command of ['promote', 'prev', 'next', 'export_csv', 'import_csv']) {
      expect(tpl).toMatch(new RegExp(`class="gm-act ui-btn"[^>]*(?:\\s[^>]*)?[\\s\\S]{0,200}dispatch\\('glossary\\.manage\\.${command}'\\)`))
    }
  })

  it('Convention moves Tắt/Bật ở Tác phẩm này and Xuất/Nhập into the bar below the table', () => {
    const tpl = templateOf(read('src/ConventionManageOverlay.vue'))
    const bar = /<div class="cvm-bar">([\s\S]*?)\n      <\/div>/.exec(tpl)?.[1] ?? ''
    const ignoredBranch = tpl.indexOf('<ConventionIgnoreCard v-if="conventionManageTab')
    expect(ignoredBranch).toBeGreaterThanOrEqual(0)
    const before = tpl.slice(ignoredBranch, tpl.indexOf('<div class="cvm-bar">'))
    const opens = before.match(/<template\b/g)?.length ?? 0
    const closes = before.match(/<\/template>/g)?.length ?? 0
    expect(opens, 'bar sits outside every template branch, so the Đã bỏ qua tab keeps Xuất/Nhập').toBe(closes)
    const buttons = bar.split('<button').slice(1)
    for (const attr of ['data-convention-disable', 'data-convention-enable']) {
      const open = buttons.find((chunk) => chunk.includes(attr)) ?? ''
      expect(open, attr).toMatch(/:disabled="[^"]*conventionManageEditing/)
      expect(open, attr).toContain("conventionManageTab === 'rules'")
    }
    for (const attr of ['data-convention-disable', 'data-convention-enable', 'data-convention-export', 'data-convention-import-open']) {
      expect(bar, attr).toContain(attr)
    }
    const head = /<div class="cvm-head-actions">([\s\S]*?)<\/div>/.exec(tpl)?.[1] ?? ''
    expect(head).not.toContain('data-convention-export')
    expect(head).not.toContain('data-convention-import-open')
    expect(tpl).not.toMatch(/<td class="cvm-cell-actions">[\s\S]*data-convention-disable[\s\S]*<\/td>/)
  })

  const BADGES = [
    ...SCREENS.map(({ file, badge }) => ({ file, badge })),
    { file: 'src/PromptLibraryOverlay.vue', badge: '.pl-badge' },
  ]
  for (const { file, badge } of BADGES) {
    it(`${file} ${badge} has no border`, () => {
      const css = styleOf(read(file))
      expect(body(css, badge)).not.toMatch(/border/)
      expect(css).not.toMatch(new RegExp(`${badge.replace('.', '\\.')}[a-z-]*\\s*\\{[^}]*border`))
    })
  }
})

describe('Library work card', () => {
  const css = styleOf(read('src/modes/LibraryMode.vue'))

  it('the chosen card is a 2px primary outside ring and hover recolours nothing', () => {
    expect(body(css, '.work-cell--current')).toMatch(/outline:\s*2px solid var\(--color-primary\)/)
    expect(bodies(css, '.work-cell:hover').join('')).not.toMatch(/border|outline/)
    expect(body(css, '.work-cell')).not.toMatch(/border-color/)
  })

  it('the four states are bold-or-plain coloured text without a fill', () => {
    const colours: Record<string, string> = {
      in_progress: '--color-primary',
      done: '--color-confirmed',
    }
    for (const [state, token] of Object.entries(colours)) {
      const rule = body(css, `.work-status--${state}`)
      expect(rule).toContain(`var(${token})`)
      expect(rule).not.toMatch(/background/)
    }
    expect(body(css, '.work-status')).toMatch(/color:\s*var\(--color-on-surface-variant\)/)
    expect(body(css, '.work-status')).not.toMatch(/background|border/)
    for (const state of ['paused', 'not_started']) {
      expect(bodies(css, `.work-status--${state}`).join('')).not.toMatch(/background|--color-tm|--color-primary|--color-confirmed/)
    }
  })

  it('the progress bar is 4px and its fill is primary', () => {
    expect(body(css, '.work-progress-track')).toMatch(/height:\s*4px/)
    expect(body(css, '.work-progress-fill')).toMatch(/background:\s*var\(--color-primary\)/)
  })

  it('the cover buttons show only on the chosen, hovered or focused card', () => {
    for (const state of ['.work-cell--current', '.work-cell:hover', '.work-cell:focus-within']) {
      expect(css).toContain(`${state} .work-go-slot`)
      expect(css).toContain(`${state} .work-more`)
    }
    expect(body(css, '.work-go-slot')).toMatch(/visibility:\s*hidden|opacity:\s*0|display:\s*none/)
  })
})

describe('no ink fill outside controls', () => {
  function walk(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const path = join(dir, name)
      return statSync(path).isDirectory() ? walk(path) : [path]
    })
  }

  it('no source line paints a background with on-surface', () => {
    const hits = walk(join(ROOT, 'src'))
      .filter((path) => /\.(vue|css|ts)$/.test(path))
      .flatMap((path) =>
        readFileSync(path, 'utf8')
          .split('\n')
          .filter((line) => /background[^;]*var\(--color-on-surface\)/.test(line))
          .map((line) => `${path}: ${line.trim()}`),
      )
    expect(hits).toEqual([])
  })
})
