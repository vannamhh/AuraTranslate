/**
 * Capture spec for `scripts/capture-website-screenshots.mjs`. Run only through that script.
 */
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, isAbsolute } from 'node:path'
import { realClick } from '../support/pointer.mjs'
import { openWorkspaceWithWork } from '../support/workspace.mjs'
import { resetPanelState } from '../support/panelReset.mjs'
import { waitForGridRows } from '../support/gridWait.mjs'
import { aimWork, openAimedWork, reloadWorks } from '../support/libraryGrid.mjs'

const OUT = process.env.AURATRANSLATE_CAPTURE_OUT
const CONTENT = process.env.AURATRANSLATE_CAPTURE_CONTENT
const DATA_DIR = process.env.AURATRANSLATE_E2E_DATA_DIR
const LIBRARY_ROOT = process.env.AURATRANSLATE_E2E_LIBRARY_ROOT
const CONFIRMED = 5

const TERMS = [
  { sourceTerm: '林安', translation: 'Lâm An', category: 'person', note: 'Nhân vật chính' },
  { sourceTerm: '旧码头', translation: 'bến cũ', category: 'place', note: 'Nơi mở đầu câu chuyện' },
  { sourceTerm: '船夫', translation: 'người lái thuyền', category: 'other', note: '' },
]

function isInside(parent, child) {
  const rel = relative(realpathSync(parent), realpathSync(child))
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)
}

function assertTempDirs() {
  if (!OUT || !CONTENT || !DATA_DIR || !LIBRARY_ROOT) {
    throw new Error('Run through scripts/capture-website-screenshots.mjs: capture or temp-dir env is missing.')
  }
  for (const [label, dir] of [['data dir', DATA_DIR], ['library root', LIBRARY_ROOT]]) {
    if (!existsSync(dir) || !isInside(tmpdir(), dir)) {
      throw new Error(`${label} ${dir} is not inside the OS temp dir ${tmpdir()}; refusing to write.`)
    }
  }
}

function findWorkStore(workName) {
  const entries = readdirSync(LIBRARY_ROOT, { recursive: true, withFileTypes: true })
  return entries.some((e) => e.name.endsWith('.atproj') && e.name.includes(workName.slice(0, 12)))
}

async function invoke(command, args = {}) {
  const out = JSON.parse(
    await browser.execute(
      async (c, a) => {
        try {
          return JSON.stringify({ ok: true, value: await window.__TAURI_INTERNALS__.invoke(c, a) })
        } catch (err) {
          return JSON.stringify({ ok: false, error: String(err && err.code ? err.code : err) })
        }
      },
      command,
      args,
    ),
  )
  if (!out.ok) throw new Error(`${command} failed: ${out.error}`)
  return out.value
}

async function shot(name) {
  await browser.pause(600)
  await browser.saveScreenshot(join(OUT, name))
  console.log(`[capture] wrote ${name}`)
}

async function openTool(itemId, panelSelector) {
  await realClick(await $('.tools-trigger'))
  const item = await $(`[data-tools-item="${itemId}"]`)
  await item.waitForDisplayed({ timeout: 10_000 })
  await realClick(item)
  await $(panelSelector).waitForDisplayed({ timeout: 15_000 })
}

describe('website screenshots', () => {
  it('captures the five screens from one demo Work in temp data', async () => {
    assertTempDirs()
    const content = JSON.parse(readFileSync(CONTENT, 'utf8'))
    expect(content.source.length).toBe(8)
    expect(content.target.length).toBe(8)

    await openWorkspaceWithWork(content.name, content.source.join(''))
    await waitForGridRows(8)

    if (!existsSync(join(DATA_DIR, 'global.db'))) throw new Error('global.db is not in the temp data dir')
    if (!findWorkStore(content.name)) throw new Error('the demo Work is not inside the temp Library root')
    const size = await browser.execute(() => [window.innerWidth, window.innerHeight])
    console.log(`[capture] window ${size[0]}x${size[1]}`)

    const loaded = await invoke('read_open_chapter_segments', { prefill: false })
    expect(loaded.segments.length).toBe(8)
    await invoke('save_segment_targets', {
      chapterId: loaded.chapter_id,
      edits: loaded.segments.map((s, i) => ({ id: s.id, target_text: content.target[i] })),
    })
    for (const s of loaded.segments.slice(0, CONFIRMED)) await invoke('confirm_segment', { segmentId: s.id })
    for (const t of TERMS) await invoke('glossary_add_term', { tier: 'work', ...t })

    // Reload the grid so it shows the stored targets, marks and statuses.
    await resetPanelState()
    await waitForGridRows(8)
    await browser.waitUntil(
      async () => browser.execute((t) => document.querySelector('[data-col="tgt"]')?.textContent?.includes(t) === true, content.target[0].slice(0, 12)),
      { timeout: 20_000, timeoutMsg: 'grid did not show the stored translation' },
    )
    await shot('workspace.png')

    await openTool('glossary.manage.open', '.gm-panel')
    await shot('glossary.png')
    await browser.keys(['Escape'])
    await $('.gm-panel').waitForDisplayed({ reverse: true, timeout: 10_000 })

    await openTool('tm.manage.open', '.tm-panel')
    await shot('translation-memory.png')
    await browser.keys(['Escape'])
    await $('.tm-panel').waitForDisplayed({ reverse: true, timeout: 10_000 })

    await browser.keys(['Meta', '3'])
    await $('.column').waitForDisplayed({ timeout: 20_000 })
    await shot('reading.png')

    await browser.keys(['Meta', '1'])
    await reloadWorks()
    await aimWork(content.name)
    await openAimedWork()
    const row = '[data-library-chapters-list] [data-library-chapter-row]'
    await $(row).waitForExist({ timeout: 20_000 })
    await realClick(await $(row))
    await realClick(await $(`${row} [data-library-row-edit]`))
    await $('[data-export-open]:not([disabled])').waitForExist({ timeout: 10_000 })
    await realClick(await $('[data-export-open]'))
    await $('.ex-panel').waitForDisplayed({ timeout: 10_000 })
    await $('[data-export-word-preview]').waitForExist({ timeout: 15_000 })
    await shot('export.png')
    await browser.keys(['Escape'])
  })
})
