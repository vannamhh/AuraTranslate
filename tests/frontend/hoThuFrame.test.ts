import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PanelFrame from '../../src/panels/PanelFrame.vue'

const ROOT = resolve(__dirname, '../..')
const read = (path: string): string => readFileSync(join(ROOT, path), 'utf8')
const stripComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '')

function ruleBody(css: string, selector: string): string {
  const clean = stripComments(css)
  const hits = [...clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) =>
    m[1]!.split(',').some((s) => s.trim().replace(/\s+/g, ' ') === selector),
  )
  expect(hits.length, `no rule for ${selector}`).toBeGreaterThan(0)
  return hits.map((m) => m[2]!).join(';')
}

const styleOf = (sfc: string): string => /<style[^>]*>([\s\S]*)<\/style>/.exec(sfc)?.[1] ?? ''

const tokens = JSON.parse(read('src/tokens/tokens.json')) as {
  colors: Record<'light' | 'dark', Record<string, string>>
  panelSeparator: Record<'light' | 'dark', { mechanism: string; gap: string; borderWidth: string; radius: string }>
  shadows: Record<'light' | 'dark', Record<string, string>>
  spacing: Record<string, string>
  rounded: Record<string, string>
}

describe('Hồ thu tokens', () => {
  it('carries 46 colours per theme including the six new ones', () => {
    for (const theme of ['light', 'dark'] as const) {
      const colors = tokens.colors[theme]
      expect(Object.keys(colors)).toHaveLength(46)
      for (const name of ['surface-page', 'surface-nav', 'surface-nav-active', 'on-nav', 'cover-7-from', 'cover-7-to']) {
        expect(colors[name], `${theme} ${name}`).toMatch(/^#[0-9a-f]{6}$/)
      }
    }
  })

  it('separates panels by the same 14px gap, no rule and the one corner radius, in both themes', () => {
    for (const theme of ['light', 'dark'] as const) {
      expect(tokens.panelSeparator[theme]).toMatchObject({ mechanism: 'gap', gap: '14px', borderWidth: '0px', radius: 'DEFAULT' })
      expect(tokens.shadows[theme]['panel']).toBeTruthy()
    }
    expect(tokens.spacing['panel-gap']).toBe('14px')
  })

  it('has one corner radius, 4px, and every rule in src uses it; full only for true circles', () => {
    expect(Object.keys(tokens.rounded).filter((k) => !k.startsWith('$')).sort()).toEqual(['DEFAULT', 'full', 'none', 'window'])
    expect(tokens.rounded['DEFAULT']).toBe('4px')
    const allowed = /^(var\(--radius-(default|none)\)|var\(--panel-radius\)|calc\(var\(--radius-default\) - 2px\)|((var\(--radius-default\)|0) ?){4})$/
    const round = new Set(["src/tokens/controls.css .ui-check input[type='radio']", "src/tokens/controls.css .ui-check input[type='radio']:checked::after", 'src/tokens/controls.css .ui-switch__track', 'src/tokens/controls.css .ui-switch__track::after', 'src/tokens/controls.css ::-webkit-scrollbar-thumb'])
    const files = execFileSync('git', ['ls-files', 'src/*.vue', 'src/*.css'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean)
    const offScale: string[] = []
    let seen = 0
    for (const file of files) {
      const text = stripComments(read(file))
      for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        for (const d of m[2]!.matchAll(/(?:^|;|\s)[\w-]*radius:\s*([^;]+)/g)) {
          seen += 1
          const value = d[1]!.trim()
          const where = `${file} ${m[1]!.trim().split('\n').pop()!.trim()}`
          if (value === 'var(--radius-full)' ? !round.has(where) : !allowed.test(value)) offScale.push(`${where}: ${value}`)
        }
      }
    }
    expect(seen).toBeGreaterThan(50)
    expect(offScale).toEqual([])
  })
})

describe('Workspace panel shape', () => {
  const css = read('src/layout/dockview-theme.css')

  it('draws no rule between panels', () => {
    expect(ruleBody(css, '.dockview-theme-aura')).toMatch(/--dv-separator-border:\s*transparent/)
    expect(ruleBody(css, '.dockview-theme-aura .dv-groupview')).toMatch(/border:\s*var\(--panel-border-width\) solid var\(--panel-border-color\)/)
  })

  it('gives each panel the panel radius and the panel shadow', () => {
    const group = ruleBody(css, '.dockview-theme-aura .dv-groupview')
    expect(group).toMatch(/border-radius:\s*var\(--panel-radius\)/)
    expect(group).toMatch(/box-shadow:\s*var\(--shadow-panel\)/)
  })

  it('releases overflow on the splitview boxes leading to a panel so shadows are not clipped', () => {
    for (const selector of [
      '.dockview-theme-aura .dv-view:has(.dv-groupview)',
      '.dockview-theme-aura .dv-split-view-container:has(.dv-groupview)',
    ]) {
      expect(ruleBody(css, selector), selector).toMatch(/overflow:\s*visible/)
    }
  })

  it('pads each grid leaf by half the gap and shows background through it', () => {
    expect(ruleBody(css, '.dockview-theme-aura .dv-view:has(> .dv-groupview)')).toMatch(/padding:\s*calc\(var\(--panel-gap\) \/ 2\)/)
    expect(ruleBody(css, '.dockview-theme-aura .dv-dockview')).toMatch(/background-color:\s*var\(--color-background\)/)
  })
})

describe('reading areas sit on surface-page, the frame does not', () => {
  it('PanelFrame paints surface-page only for the page variant', () => {
    expect(ruleBody(styleOf(read('src/panels/PanelFrame.vue')), '.panel--page')).toMatch(/background-color:\s*var\(--color-surface-page\)/)
    const plain = mount(PanelFrame, { props: { owner: 'panel.test_plain', statusKey: 'panel.grid.status' } })
    const page = mount(PanelFrame, { props: { owner: 'panel.test_page', statusKey: 'panel.grid.status', page: true } })
    expect(plain.get('section').classes()).not.toContain('panel--page')
    expect(page.get('section').classes()).toContain('panel--page')
  })

  it('the Translate grid and both Review screens use the page variant', () => {
    expect(read('src/panels/GridPanel.vue')).toMatch(/<PanelFrame owner="panel\.grid"[^>]*\bpage>/)
    expect(read('src/panels/ReviewMinePanel.vue')).toMatch(/<PanelFrame owner="panel\.review_mine"[^>]*\bpage>/)
    expect(read('src/panels/ReviewCopyPanel.vue')).toMatch(/<PanelFrame owner="panel\.review_copy"[^>]*\bpage>/)
  })

  it('the Reading Mode page is surface-page', () => {
    expect(ruleBody(styleOf(read('src/modes/ReadingMode.vue')), '.mode')).toMatch(/background:\s*var\(--color-surface-page\)/)
  })

  it('the cool frame keeps surface or background', () => {
    for (const file of [
      'src/panels/LookupPanel.vue',
      'src/panels/AiTranslationPanel.vue',
      'src/modes/LibraryMode.vue',
      'src/StatusBar.vue',
      'src/App.vue',
    ]) {
      expect(read(file), file).not.toMatch(/surface-page/)
    }
    expect(read('src/panels/LookupPanel.vue')).not.toMatch(/<PanelFrame[^>]*\bpage>/)
    expect(read('src/panels/AiTranslationPanel.vue')).not.toMatch(/<PanelFrame[^>]*\bpage>/)
  })

  it('the reading stop card is split by a top rule, not a sunken fill', () => {
    const frontier = ruleBody(styleOf(read('src/modes/ReadingMode.vue')), '.frontier')
    expect(frontier).toMatch(/border-top:\s*1px solid var\(--color-outline\)/)
    expect(frontier).not.toMatch(/surface-sunken/)
  })
})

describe('navigation bar', () => {
  const app = read('src/App.vue')
  const css = styleOf(app)

  it('is surface-nav at nav-height with on-nav text', () => {
    const bar = ruleBody(css, '.titlebar')
    expect(bar).toMatch(/background:\s*var\(--color-surface-nav\)/)
    expect(bar).toMatch(/color:\s*var\(--color-on-nav\)/)
    expect(bar).toMatch(/height:\s*var\(--space-nav-height\)/)
  })

  it('sets the lockup wordmark and every label on one baseline', () => {
    expect(app).toMatch(/class="titlebar-line ui-row"/)
    expect(ruleBody(css, '.titlebar-line')).not.toMatch(/align-items/)
    for (const selector of ['.modes', '.titlebar-right']) {
      expect(ruleBody(css, selector), selector).toMatch(/align-items:\s*baseline/)
    }
    const controls = read('src/tokens/controls.css')
    expect(ruleBody(controls, '.ui-seg--nav.ui-seg--icons .ui-seg__item')).toMatch(/align-items:\s*center/)
  })

  it('every tab is on-nav without opacity; the open tab is surface-nav-active at 600', () => {
    const tab = ruleBody(css, '.mode-tab')
    expect(tab).toMatch(/color:\s*var\(--color-on-nav\)/)
    expect(stripComments(css)).not.toMatch(/opacity/)
    const open = ruleBody(css, '.mode-tab.on')
    expect(open).toMatch(/background:\s*var\(--color-surface-nav-active\)/)
    expect(open).toMatch(/font-weight:\s*var\(--weight-ui-md-strong\)/)
    expect(tokens.colors.light['surface-nav']).not.toBe(tokens.colors.light['surface-nav-active'])
  })

  it('locked nav items are not drawn', () => {
    const controls = read('src/tokens/controls.css')
    for (const selector of ['.ui-seg--nav .ui-seg__item:disabled', '.ui-seg--nav .ui-seg__item:disabled:hover', '.ui-btn--nav:disabled', '.ui-btn--nav:disabled:hover']) {
      expect(ruleBody(controls, selector), selector).toMatch(/display:\s*none/)
    }
    expect(stripComments(controls)).not.toMatch(/\.ui-(seg|btn)--nav[^{]*\{[^}]*dashed/)
  })

  it('the layout switch and the Review button are still locked by the state that hides them', () => {
    const app = read('src/App.vue')
    expect(app).toContain(':disabled="reviewModeIsOpen || attributionIsOpen"')
    expect(app).toContain(':disabled="attributionIsOpen"')
  })

  it('tab focus ring is on-nav', () => {
    expect(ruleBody(css, '.mode-tab:focus-visible')).toMatch(/outline:\s*2px solid var\(--color-on-nav\)/)
  })

  it('shows the lockup file untouched at lockup-height, before the tabs', () => {
    expect(app).toMatch(/<img class="titlebar-lockup" src="\.\/assets\/brand\/thoixao-lockup-dark\.svg"/)
    expect(app.indexOf('titlebar-lockup')).toBeLessThan(app.indexOf('<nav class="modes">'))
    expect(ruleBody(css, '.titlebar-lockup')).toMatch(/height:\s*var\(--space-lockup-height\)/)
    expect(tokens.spacing['lockup-height']).toBe('24px')
    expect(read('src/assets/brand/thoixao-lockup-dark.svg')).toBe(
      read('_bmad-output/initiative-auratranslate/branding/logos/thoixao-lockup-dark.svg'),
    )
  })

  it('the lockup stands behind the macOS traffic-light inset', () => {
    expect(ruleBody(css, ":root[data-platform='mac'] .titlebar")).toMatch(/padding-left:\s*var\(--space-traffic-light-inset\)/)
    expect(tokens.spacing['traffic-light-inset']).toBe('91px')
  })

  it('the nav controls take the nav variants of the shared control layer', () => {
    expect(app).toContain('ui-seg--nav')
    expect(app).toContain('ui-btn ui-btn--nav')
    expect(read('src/TitlebarToolsMenu.vue')).toContain('ui-btn ui-btn--nav')
    const controls = read('src/tokens/controls.css')
    expect(ruleBody(controls, '.ui-btn--nav')).toMatch(/color:\s*var\(--color-on-nav\)/)
    expect(ruleBody(controls, '.ui-btn--nav:focus-visible')).toMatch(/outline:\s*2px solid var\(--color-on-nav\)/)
  })
})
