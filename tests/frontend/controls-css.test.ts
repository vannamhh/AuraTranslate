import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const CSS = readFileSync(join(__dirname, '../../src/tokens/controls.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

function rulesOf(css: string): { selectors: string[]; body: string }[] {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    selectors: m[1]!.split(',').map((s) => s.trim()),
    body: m[2]!,
  }))
}

function forcedColorsBlock(): string {
  const start = CSS.indexOf('@media (forced-colors: active)')
  expect(start, 'controls.css has no forced-colors block').toBeGreaterThanOrEqual(0)
  return CSS.slice(CSS.indexOf('{', start) + 1)
}

const TOP_LEVEL = rulesOf(CSS.slice(0, CSS.indexOf('@media (forced-colors: active)')))

function declarations(selector: string): string {
  const hits = TOP_LEVEL.filter((rule) => rule.selectors.includes(selector))
  expect(hits.length, `no top-level rule for ${selector}`).toBeGreaterThan(0)
  return hits.map((rule) => rule.body).join(';')
}

describe('controls.css follows DESIGN.md §Điều khiển', () => {
  it('keyboard focus recolours the border of bordered controls and draws a 2px primary ring on borderless buttons', () => {
    for (const selector of ['.ui-chip:focus-visible', '.ui-check input:focus-visible']) {
      const body = declarations(selector)
      expect(body, selector).toMatch(/outline:\s*none/)
      expect(body, selector).toMatch(/border-color:\s*var\(--color-primary\)/)
    }
    for (const selector of ['.ui-btn:focus-visible', '.ui-icon-btn:focus-visible', '.ui-field:focus-visible']) {
      const body = declarations(selector)
      expect(body, selector).toMatch(/outline:\s*2px solid var\(--color-primary\)/)
      expect(body, selector).toMatch(/outline-offset:\s*1px/)
      expect(body, selector).not.toMatch(/outline:\s*none/)
    }
  })

  it('Secondary hover never recolours a border, and Danger keeps its error border and text', () => {
    expect(declarations('.ui-btn:hover')).not.toMatch(/border/)
    const hoverDanger = TOP_LEVEL.filter((rule) =>
      rule.selectors.some((sel) => /\.ui-btn--danger/.test(sel) && /:hover/.test(sel)),
    )
    for (const rule of hoverDanger) expect(rule.body).not.toMatch(/(^|[;\s])(border-color|border|color)\s*:/)
    expect(declarations('.ui-btn--danger')).toMatch(/border-color:\s*var\(--color-error\)/)
  })

  it('focus rules come after hover rules, so focus wins', () => {
    for (const control of ['.ui-field', '.ui-chip']) {
      const hover = CSS.indexOf(`${control}:hover`)
      const focus = CSS.indexOf(`${control}:focus-visible`)
      expect(hover, `${control}:hover`).toBeGreaterThanOrEqual(0)
      expect(focus, `${control}:focus-visible`).toBeGreaterThan(hover)
    }
  })

  it('forced-colors mode draws a Highlight ring on every focusable control', () => {
    const block = forcedColorsBlock()
    expect(block).toMatch(/outline:\s*2px solid Highlight/)
    for (const selector of ['.ui-btn:focus-visible', '.ui-icon-btn:focus-visible', '.ui-field:focus-visible', '.ui-chip:focus-visible', '.ui-chip:has(input:focus-visible)', '.ui-check input:focus-visible', '.ui-tab:focus-visible', '.ui-menu-item:focus-visible']) {
      expect(block, selector).toContain(selector)
    }
  })

  it('a bare checkbox keeps a 28×28px hit area around its 14px box', () => {
    const bare = declarations('.ui-check--bare')
    expect(bare).toMatch(/width:\s*28px/)
    expect(bare).toMatch(/height:\s*28px/)
    const box = declarations('.ui-check input')
    expect(box).toMatch(/width:\s*14px/)
    expect(box).toMatch(/height:\s*14px/)
  })

  it('a one-line label fills the 28px row and its 14px box sits on the centre of the first 21px line', () => {
    const LINE = 21
    const label = declarations('.ui-check')
    expect(label).toMatch(/align-items:\s*flex-start/)
    expect(label).toMatch(/min-height:\s*28px/)
    expect(label).toContain(`padding-block: ${(28 - LINE) / 2}px`)
    const box = declarations('.ui-check input')
    expect(box).toMatch(/align-self:\s*flex-start/)
    expect(box).toContain(`margin: ${(LINE - 14) / 2}px 0 0`)
  })

  it('a fixed-height check centres its box and drops the first-line offset', () => {
    for (const selector of ['.ui-check--bare input', '.ui-menu-item.ui-check input']) {
      const box = declarations(selector)
      expect(box).toMatch(/align-self:\s*center/)
      expect(box).toMatch(/margin:\s*0/)
    }
  })

  it('a segmented control is 28px tall including its border, so it lines up with md buttons and fields', () => {
    expect(declarations('.ui-seg')).toMatch(/(^|;)\s*height:\s*28px/)
    expect(declarations('.ui-seg__item')).not.toMatch(/(^|;)\s*height:/)
    expect(declarations('.ui-btn')).toMatch(/(^|;)\s*height:\s*28px/)
    expect(declarations('.ui-field')).toMatch(/(^|;)\s*height:\s*28px/)
  })

  it('a segment carries a transparent 1px border, so the chosen cell\'s ring appears without moving the label', () => {
    expect(declarations('.ui-seg__item')).toMatch(/(^|;)\s*border:\s*1px solid transparent\s*(;|$)/)
  })

  it('a segment wrapped in its own form still fills the segmented control, because the form is a flex container', () => {
    const settings = readFileSync(join(__dirname, '../../src/SettingsOverlay.vue'), 'utf8')
    const form = settings.match(/\.set-scope-form\s*\{([^{}]*)\}/)?.[1] ?? ''
    expect(form, '.set-scope-form rule').toMatch(/display:\s*flex/)
  })

  it('only two control tiers remain: no sm modifier on buttons, icon buttons, fields or segmented controls', () => {
    for (const selector of ['.ui-btn--sm', '.ui-icon-btn--sm', '.ui-field--sm', '.ui-seg--sm']) {
      expect(TOP_LEVEL.filter((rule) => rule.selectors.includes(selector)), selector).toHaveLength(0)
    }
    expect(declarations('.ui-btn--lg')).toMatch(/(^|;)\s*height:\s*35px/)
  })

  it('cover buttons take the Library mockup fills: surface with primary text, or primary with on-primary text', () => {
    const cover = declarations('.ui-btn--cover')
    expect(cover).toMatch(/background:\s*var\(--color-surface\)/)
    expect(cover).toMatch(/(^|;)\s*color:\s*var\(--color-primary\)/)
    const plain = declarations('.ui-btn--cover-plain')
    expect(plain).toMatch(/background:\s*var\(--color-surface\)/)
    expect(plain).toMatch(/(^|;)\s*color:\s*var\(--color-on-surface-variant\)/)
    const on = declarations('.ui-btn--cover-on')
    expect(on).toMatch(/background:\s*var\(--color-primary\)/)
    expect(on).toMatch(/(^|;)\s*color:\s*var\(--color-on-primary\)/)
  })

  it('Secondary is borderless; hover and press fill surface-sunken; pressed and open take surface-accent with primary text', () => {
    const base = declarations('.ui-btn')
    expect(base).toMatch(/background:\s*none/)
    expect(base).toMatch(/border:\s*1px solid transparent/)
    expect(base).toMatch(/color:\s*var\(--color-on-surface-variant\)/)
    expect(base).toMatch(/border-radius:\s*var\(--radius-default\)/)
    for (const selector of ['.ui-btn:hover', '.ui-btn:active']) {
      expect(declarations(selector), selector).toMatch(/background:\s*var\(--color-surface-sunken\)/)
    }
    for (const selector of [".ui-btn[aria-pressed='true']", ".ui-btn[aria-expanded='true']", ".ui-icon-btn[aria-pressed='true']", ".ui-icon-btn[aria-haspopup][aria-expanded='true']"]) {
      const body = declarations(selector)
      expect(body, selector).toMatch(/background:\s*var\(--color-surface-accent\)/)
      expect(body, selector).toMatch(/color:\s*var\(--color-primary\)/)
    }
    expect(CSS.indexOf(".ui-btn[aria-pressed='true']")).toBeGreaterThan(CSS.indexOf('.ui-btn:active'))
  })

  it('an icon button that only discloses content looks the same expanded or collapsed', () => {
    const chosen = TOP_LEVEL.filter((rule) => /background:\s*var\(--color-surface-accent\)/.test(rule.body)).flatMap((rule) => rule.selectors)
    expect(chosen).not.toContain(".ui-icon-btn[aria-expanded='true']")
    for (const sel of chosen.filter((s) => s.startsWith('.ui-icon-btn') && s.includes('aria-expanded'))) expect(sel).toContain('[aria-haspopup]')
  })

  it('Primary is a primary fill with on-primary text and an inner on-primary ring on hover and press', () => {
    const primary = declarations('.ui-btn--primary')
    expect(primary).toMatch(/background:\s*var\(--color-primary\)/)
    expect(primary).toMatch(/(^|;)\s*color:\s*var\(--color-on-primary\)/)
    for (const selector of ['.ui-btn--primary:hover:not(:disabled):not(:focus-visible)', '.ui-btn--primary:active:not(:disabled):not(:focus-visible)']) {
      const body = declarations(selector)
      expect(body, selector).toMatch(/background:\s*var\(--color-primary\)/)
      expect(body, selector).toMatch(/outline:\s*1px solid var\(--color-on-primary\)/)
    }
  })

  it('the Quiet tier has no rule of its own: it is the Secondary shape', () => {
    expect(CSS).not.toContain('.ui-btn--quiet')
  })

  it('controls take the one 4px corner radius', () => {
    for (const selector of ['.ui-btn', '.ui-icon-btn', '.ui-field', '.ui-seg']) {
      expect(declarations(selector), selector).toMatch(/border-radius:\s*var\(--radius-default\)/)
    }
  })

  it('cover buttons keep their fill on hover and while their menu is open', () => {
    for (const cls of ['.ui-btn--cover', '.ui-btn--cover-plain', '.ui-btn--cover-on']) {
      expect(declarations(`${cls}:hover`), `${cls}:hover`).toMatch(/background:\s*var\(--color-(surface|primary)\)/)
      expect(CSS.indexOf(`${cls}:hover`), `${cls}:hover after .ui-btn:hover`).toBeGreaterThan(CSS.indexOf('.ui-btn:hover'))
    }
    expect(declarations(".ui-btn--cover-plain[aria-expanded='true']")).toMatch(/background:\s*var\(--color-surface\)/)
  })

  it('cover buttons keep their fill when pressed or locked, so the label never sinks into the cover', () => {
    for (const cls of ['.ui-btn--cover', '.ui-btn--cover-plain', '.ui-btn--cover-on']) {
      for (const state of [':active', ':disabled']) {
        const body = declarations(cls + state)
        expect(body, cls + state).toMatch(/background:\s*var\(--color-(surface|primary)\)/)
        expect(body, cls + state).not.toMatch(/dashed/)
      }
      expect(CSS.indexOf(`${cls}:disabled`), `${cls}:disabled after .ui-btn:disabled`).toBeGreaterThan(CSS.indexOf('.ui-btn:disabled'))
    }
    expect(declarations('.ui-btn--cover-on:focus-visible')).toMatch(/outline:\s*2px solid var\(--color-on-cover\)/)
  })

  it('an md chip is 28px tall, the same tier as md buttons and fields', () => {
    expect(declarations('.ui-chip--md')).toMatch(/(^|;)\s*height:\s*28px/)
  })

  it('locked buttons, icon buttons and chips are a surface-sunken fill without a border; locked fields keep the dashed shape', () => {
    for (const selector of ['.ui-btn:disabled', '.ui-icon-btn:disabled', '.ui-chip:disabled', '.ui-chip:has(input:disabled)']) {
      const body = declarations(selector)
      expect(body, selector).toMatch(/background:\s*var\(--color-surface-sunken\)/)
      expect(body, selector).not.toMatch(/dashed/)
    }
    expect(declarations('.ui-btn:disabled')).toMatch(/border:\s*1px solid transparent/)
    expect(declarations('.ui-seg__item:disabled')).not.toMatch(/dashed|border/)
    expect(declarations('.ui-field:disabled')).toMatch(/border-style:\s*dashed/)
  })

  it('no button, icon button, chip or segment rule draws a dashed border', () => {
    const shapes = rulesOf(CSS).filter((rule) => rule.selectors.some((sel) => /\.ui-(btn|icon-btn|chip|seg)/.test(sel)))
    expect(shapes.length).toBeGreaterThan(0)
    for (const rule of shapes) expect(rule.body, rule.selectors.join(', ')).not.toMatch(/dashed/)
  })

  it('a label wrapping a checked hidden radio takes the chosen shape', () => {
    expect(declarations('.ui-chip:has(input:checked)')).toMatch(/background:\s*var\(--color-surface-accent\)/)
    expect(declarations('.ui-seg__item:has(input:checked)')).toMatch(/background:\s*var\(--color-surface\)/)
  })

  it('a segmented control is a surface-sunken groove with a floating chosen cell and no rule between cells', () => {
    const groove = declarations('.ui-seg')
    expect(groove).toMatch(/background:\s*var\(--color-surface-sunken\)/)
    expect(groove).toMatch(/(^|;)\s*border:\s*0/)
    const chosen = declarations(".ui-seg__item[aria-pressed='true']")
    expect(chosen).toMatch(/background:\s*var\(--color-surface\)/)
    expect(chosen).toMatch(/border-color:\s*var\(--color-outline\)/)
    expect(chosen).toMatch(/(^|;)\s*color:\s*var\(--color-primary\)/)
    expect(declarations('.ui-seg__item')).toMatch(/(^|;)\s*color:\s*var\(--color-on-surface\)/)
    expect(declarations('.ui-seg__item:disabled')).toMatch(/color:\s*var\(--color-on-surface-variant\)/)
    expect(CSS).not.toContain('.ui-seg__item + .ui-seg__item')
  })

  it('an enabled unchosen segment cell rises to surface on hover; locked, chosen and nav cells do not', () => {
    const hover = CSS.match(/\.ui-seg:not\(\.ui-seg--nav\) \.ui-seg__item:hover([^{]*)\{([^}]*)\}/)
    expect(hover, 'segment hover rule').not.toBeNull()
    expect(hover![2]).toMatch(/background:\s*var\(--color-surface\)/)
    for (const guard of [':not(:disabled)', ":not([aria-pressed='true'])", ":not([aria-selected='true'])", ':not(:has(input:checked))']) expect(hover![1], guard).toContain(guard)
  })

  it('Primary hover and press never override the keyboard focus ring', () => {
    expect(CSS).toMatch(/\.ui-btn--primary:hover:not\(:disabled\):not\(:focus-visible\)/)
    expect(CSS).toMatch(/\.ui-btn--primary:active:not\(:disabled\):not\(:focus-visible\)/)
  })

  it('a chosen pill and tab take surface-accent with primary text; no control fills with on-surface', () => {
    for (const selector of ['.ui-chip--on', ".ui-tab[aria-selected='true']"]) {
      const body = declarations(selector)
      expect(body, selector).toMatch(/background:\s*var\(--color-surface-accent\)/)
      expect(body, selector).toMatch(/(^|;)\s*color:\s*var\(--color-primary\)/)
    }
    expect(CSS).not.toMatch(/background[^;]*var\(--color-on-surface\)/)
  })

  it('a checked box, radio and switch take primary with an on-primary mark', () => {
    expect(declarations('.ui-check input:checked')).toMatch(/background:\s*var\(--color-primary\)/)
    expect(declarations("[aria-checked='true'] > .ui-switch__track")).toMatch(/background:\s*var\(--color-primary\)/)
    expect(declarations("[aria-checked='true'] > .ui-switch__track::after")).toMatch(/background:\s*var\(--color-on-primary\)/)
    expect(declarations(".ui-check input[type='checkbox']:checked::after")).toMatch(/var\(--color-on-primary\)/)
  })

  it('row actions stay hidden until the row is hovered, selected or current, and keep their column', () => {
    expect(declarations('.ui-row-acts')).toMatch(/visibility:\s*hidden/)
    expect(CSS).toMatch(/:is\(tr, li, \[role='row'\]\):hover \.ui-row-acts[^{]*\{[^}]*visibility:\s*visible/)
    expect(CSS).toContain(":is(tr, li, [role='row'])[aria-selected='true'] .ui-row-acts")
  })

  it('an overlay is a rounded raised sheet with a surface-sunken foot', () => {
    const sheet = declarations('.ui-overlay')
    expect(sheet).toMatch(/border-radius:\s*var\(--radius-default\)/)
    expect(sheet).toMatch(/box-shadow:\s*var\(--shadow-panel\)/)
    expect(declarations('.ui-overlay__foot')).toMatch(/background:\s*var\(--color-surface-sunken\)/)
  })

  it('a locked navigation control is not drawn', () => {
    for (const selector of ['.ui-btn--nav:disabled', '.ui-seg--nav .ui-seg__item:disabled', '.ui-seg--nav .ui-seg__item:disabled:hover']) {
      expect(declarations(selector), selector).toMatch(/display:\s*none/)
    }
    expect(declarations('.ui-seg--nav:not(:has(.ui-seg__item:not(:disabled)))')).toMatch(/display:\s*none/)
  })

  it('a locked switch takes the dashed track and ignores hover', () => {
    expect(declarations('.ui-switch:disabled > .ui-switch__track')).toMatch(/border:\s*1px dashed/)
    expect(declarations('.ui-switch:disabled:hover > .ui-switch__track')).toMatch(/border:\s*1px dashed/)
    expect(declarations('.ui-switch:disabled')).toMatch(/cursor:\s*default/)
  })

  it('a selected tab is a 28px centred box with the surface-accent fill, primary text and strong weight and no underline; focus draws a primary ring after hover', () => {
    const selected = declarations(".ui-tab[aria-selected='true']")
    expect(selected).toMatch(/background:\s*var\(--color-surface-accent\)/)
    expect(selected).toMatch(/(^|;)\s*color:\s*var\(--color-primary\)/)
    expect(selected).toMatch(/font-weight:\s*var\(--weight-ui-md-strong\)/)
    expect(selected).not.toMatch(/border-bottom/)
    const tab = declarations('.ui-tab')
    expect(tab).toMatch(/display:\s*inline-flex/)
    expect(tab).toMatch(/align-items:\s*center/)
    expect(tab).toMatch(/height:\s*28px/)
    expect(tab).toMatch(/padding:\s*0 calc\(var\(--space-unit\) \* 2\)/)
    expect(tab).toMatch(/border-radius:\s*var\(--radius-default\)/)
    expect(tab).not.toMatch(/border-bottom/)
    const focus = declarations('.ui-tab:focus-visible')
    expect(focus).toMatch(/outline:\s*2px solid var\(--color-primary\)/)
    expect(focus).not.toMatch(/border-bottom/)
    expect(CSS.indexOf('.ui-tab:focus-visible')).toBeGreaterThan(CSS.indexOf('.ui-tab:hover'))
    expect(CSS.indexOf('.ui-tab:focus-visible')).toBeGreaterThan(CSS.indexOf(".ui-tab[aria-selected='true']"))
  })

  it('the prompt editor mirror declares the same box and font as textarea.ui-field', () => {
    const overlay = readFileSync(join(__dirname, '../../src/PromptLibraryOverlay.vue'), 'utf8')
    const mirror = overlay.match(/\.pl-ta-mirror\s*\{([^{}]*)\}/)?.[1] ?? ''
    expect(mirror, '.pl-ta-mirror rule').not.toBe('')
    const both = `${declarations('.ui-field')};${declarations('textarea.ui-field')}`
    const value = (body: string, prop: string): string | undefined =>
      [...body.matchAll(new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*([^;]+)`, 'g'))].map((m) => m[1]!.trim().replace(/\s+/g, ' ')).at(-1)
    for (const prop of ['padding', 'border', 'font-family', 'font-size', 'line-height']) {
      const expected = value(both, prop)
      expect(expected, `ui-field ${prop}`).toBeDefined()
      const actual = value(mirror, prop)
      expect(actual, `.pl-ta-mirror ${prop}`).toBe(expected)
    }
    expect(value(both, 'border')).toMatch(/^1px solid/)
  })

  it('a field has no visible border at rest: a transparent 1px border, full control radius, surface-sunken fill', () => {
    const field = declarations('.ui-field')
    expect(field).toMatch(/border:\s*1px solid transparent/)
    expect(field).not.toMatch(/border-bottom/)
    expect(field).toMatch(/border-radius:\s*var\(--radius-default\)/)
    expect(field).not.toMatch(/border-radius:[^;]*0 0/)
    expect(field).toMatch(/background:\s*var\(--color-surface-sunken\)/)
  })

  it('a field on a background or surface-sunken container fills surface through the modifier', () => {
    expect(declarations('.ui-field--on-sunken')).toMatch(/background:\s*var\(--color-surface\)/)
    const read = (f: string): string => readFileSync(join(__dirname, '../../src', f), 'utf8')
    const library = read('modes/LibraryMode.vue')
    expect(library).toMatch(/class="search-input ui-field[^"]*ui-field--on-sunken"/)
    expect((library.match(/^\s+fill-surface$/gm) ?? []).length).toBe(4)
    expect(read('DropdownMenu.vue')).toContain("'ui-field--on-sunken': fillSurface === true")
  })

  it('field states stay visible without a border: hover control-rule, invalid error, primary focus ring', () => {
    expect(declarations('.ui-field:hover')).toMatch(/border-color:\s*var\(--color-control-rule\)/)
    expect(declarations('.ui-field.is-invalid')).toMatch(/border-color:\s*var\(--color-error\)/)
    expect(declarations('.ui-field:focus-visible')).not.toMatch(/outline:\s*none/)
  })

  it('an open menu is a floating block: no border, popover shadow, control radius', () => {
    const menu = declarations('.ui-menu')
    expect(menu).toMatch(/border:\s*0/)
    expect(menu).toMatch(/box-shadow:\s*var\(--shadow-popover\)/)
    expect(menu).toMatch(/border-radius:\s*var\(--radius-default\)/)
  })

  it('a field menu that would run past the right viewport edge aligns to the trigger end', () => {
    const source = readFileSync(join(__dirname, '../../src/DropdownMenu.vue'), 'utf8')
    expect(source).toMatch(/getBoundingClientRect\(\)\.right\s*>\s*document\.documentElement\.clientWidth/)
    expect(source).toMatch(/\.menu--field\.menu--align-end \.menu-panel\s*\{[^}]*left:\s*auto/)
  })

  it('menu carets are the chevron icon, not a text glyph', () => {
    const source = readFileSync(join(__dirname, '../../src/DropdownMenu.vue'), 'utf8')
    expect(source).toContain('name="chevron"')
    expect(source).not.toContain('▾')
  })

  it('an unchosen chip has no border and no fill, and hover fills surface-sunken', () => {
    const chip = declarations('.ui-chip')
    expect(chip).toMatch(/border:\s*1px solid transparent/)
    expect(chip).toMatch(/background:\s*none/)
    expect(declarations('.ui-chip:hover')).toMatch(/background:\s*var\(--color-surface-sunken\)/)
    expect(declarations('.ui-chip:hover')).not.toMatch(/border-color/)
  })

  it('the prompt editor stays transparent over its mirror even when locked, outranking .ui-field:disabled', () => {
    const overlay = readFileSync(join(__dirname, '../../src/PromptLibraryOverlay.vue'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    const transparent = rulesOf(overlay).filter(
      (rule) => rule.selectors.some((sel) => sel.includes('.pl-ta-input')) && /(^|[;\s])color:\s*transparent/.test(rule.body),
    )
    expect(transparent.length, 'no rule makes .pl-ta-input text transparent').toBeGreaterThan(0)
    const lockedClasses = ('.ui-field:disabled'.match(/[.:][\w-]+/g) ?? []).length
    for (const rule of transparent) {
      for (const sel of rule.selectors.filter((s) => s.includes('.pl-ta-input'))) {
        expect((sel.match(/[.:][\w-]+/g) ?? []).length + 1, `${sel} must outrank .ui-field:disabled with the scoped attribute`).toBeGreaterThan(lockedClasses)
        expect(sel, sel).not.toMatch(/:(disabled|hover|focus)/)
      }
    }
    expect(declarations('.ui-field:disabled')).toMatch(/(^|[;\s])color:/)
  })
})
