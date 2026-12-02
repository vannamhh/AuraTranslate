import { fileURLToPath } from 'node:url'
import { realClick } from '../support/pointer.mjs'
import { dropFiles } from '../support/importForm.mjs'

const REAL_DOCX = fileURLToPath(new URL('../../docs/Bản sao của Chuộc tội, trong những ngày tuyết bay (Phần 1).docx', import.meta.url))
const WORK = `e2e-block-${Date.now() % 1_000_000}`
const SCREEN = '.bip-screen'
const HEADING = `${SCREEN} .bip-mismatch-heading`

async function ipc(command, args = {}) {
  const json = await browser.execute(
    async (name, payload) => {
      try {
        return JSON.stringify({ ok: true, value: await window.__TAURI_INTERNALS__.invoke(name, payload) })
      } catch (err) {
        return JSON.stringify({ ok: false, error: String(err && err.code ? err.code : err) })
      }
    },
    command,
    args,
  )
  const out = JSON.parse(json)
  if (!out.ok) throw new Error(`${command} failed: ${out.error}`)
  return out.value
}

describe('Giữ khối đoạn: real bilingual .docx', () => {
  it('pairs the single row and writes one segment per paragraph', async () => {
    await browser.waitUntil(async () => browser.execute(() => window.__TAURI_INTERNALS__ !== undefined), {
      timeout: 30_000,
      interval: 250,
    })

    await $('[data-library-import-open]').waitForDisplayed({ timeout: 30_000 })
    await realClick(await $('[data-library-import-open]'))
    const form = await $('.li-panel .import-form')
    await form.waitForDisplayed({ timeout: 10_000 })
    await (await form.$('.field input[type="text"]')).setValue(WORK)
    await realClick(await (await form.$('[data-import-source-lang] input[type="radio"][value="zh"]')).$('..'))
    await dropFiles([REAL_DOCX])
    await $('.li-panel [data-import-tabpanel="files"]').waitForDisplayed({ timeout: 10_000 })
    await realClick(await $('.li-panel [data-import-preview-open]'))
    await $(SCREEN).waitForDisplayed({ timeout: 30_000 })

    expect(await $('#bip-unit-paragraph').isSelected()).toBe(true)
    await $(HEADING).waitForDisplayed({ timeout: 15_000 })
    expect(await $(HEADING).getText()).toContain('1 / 1')
    expect(await $(`${SCREEN} .bip-act-primary`).isEnabled()).toBe(false)

    await realClick(await $(`${SCREEN} .bip-mismatch-action`))
    const primary = await $(`${SCREEN} .bip-act-primary`)
    await browser.waitUntil(async () => primary.isEnabled(), { timeout: 15_000 })
    await realClick(primary)
    await $(SCREEN).waitForExist({ reverse: true, timeout: 30_000 })

    const chapters = await ipc('list_chapters')
    await ipc('open_chapter', { chapterId: chapters[0].chapter_id })
    const { segments } = await ipc('read_open_chapter_segments')
    expect(segments).toHaveLength(39)
    const invisible = /^[\s\u200B-\u200D\u2060\uFEFF]*$/
    expect(segments.every((seg) => !invisible.test(seg.source_text) && !invisible.test(seg.target_text))).toBe(true)
    expect(segments.every((seg) => !seg.source_text.includes('\n') && !seg.target_text.includes('\n'))).toBe(true)
    expect(segments.slice(0, -1).every((seg) => seg.is_paragraph_end === true)).toBe(true)
    expect(segments[segments.length - 1].is_paragraph_end).toBe(false)
    const body = segments.find((seg) => seg.source_text.startsWith('离开明媚如画的江南'))
    expect(body?.target_text.startsWith('Rời khỏi vùng Giang Nam')).toBe(true)
  })
})
