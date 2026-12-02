import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildDocxWithTable } from '../support/miniDocx.mjs'
import { realClick } from '../support/pointer.mjs'
import { dropFiles } from '../support/importForm.mjs'

const WORK = `e2e-block-${Date.now() % 1_000_000}`
const SCREEN = '.bip-screen'
const HEADING = `${SCREEN} .bip-mismatch-heading`

const SOURCE_CELL = [
  '赎罪在飘雪的日子',
  '艾蔻',
  '\uFEFF',
  '【正见网2006年04月】',
  '离开明媚如画的江南，乘车北上。',
  '天还没亮，灯火通明。',
  ['第一行没有句号', '第二行以句号结束。'],
  '第四段到此为止。',
  '……',
  '雨雪飘打在眼睛上。',
]
const TARGET_CELL = [
  'Chuộc tội trong ngày tuyết bay',
  'Ái Khấu',
  '[Chính Kiến 04/2006]',
  'Rời khỏi vùng Giang Nam, lên xe đi bắc.',
  'Trời chưa sáng, đèn đã sáng trưng.',
  'Dòng đầu không có dấu chấm',
  'Dòng hai kết thúc câu.',
  'Đoạn bốn dừng ở đây.',
  'Mưa tuyết táp vào mắt.',
  '(Còn tiếp)',
  'Dịch từ: https://example.org/chuoc-toi',
]
const EXPECTED_PAIRS = [
  ['赎罪在飘雪的日子', 'Chuộc tội trong ngày tuyết bay'],
  ['艾蔻', 'Ái Khấu'],
  ['【正见网2006年04月】', '[Chính Kiến 04/2006]'],
  ['离开明媚如画的江南，乘车北上。', 'Rời khỏi vùng Giang Nam, lên xe đi bắc.'],
  ['天还没亮，灯火通明。', 'Trời chưa sáng, đèn đã sáng trưng.'],
  ['第一行没有句号', 'Dòng đầu không có dấu chấm'],
  ['第二行以句号结束。', 'Dòng hai kết thúc câu.'],
  ['第四段到此为止。', 'Đoạn bốn dừng ở đây.'],
  ['……', ''],
  ['雨雪飘打在眼睛上。', 'Mưa tuyết táp vào mắt.'],
]

const TWIN_DOCX = join(mkdtempSync(join(tmpdir(), 'e2e-block-docx-')), 'song-sinh.docx')
writeFileSync(TWIN_DOCX, buildDocxWithTable([[SOURCE_CELL, TARGET_CELL]]))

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

async function markButton(side, kind, startsWith) {
  const cells = await $$(`${SCREEN} [data-bip-pair] .bip-cell--${side}`)
  for (const cell of cells) {
    const text = await cell.$('.bip-cell-text')
    if ((await text.isExisting()) && (await text.getText()).trim().startsWith(startsWith)) return cell.$(`[data-bip-mark="${kind}"]`)
  }
  throw new Error(`no ${kind} mark on a ${side} paragraph starting with ${startsWith}`)
}

async function pairRowOf(sourceStart) {
  for (const row of await $$(`${SCREEN} [data-bip-pair]`)) {
    const source = await row.$('.bip-cell--source .bip-cell-text')
    if (!(await source.isExisting()) || !(await source.getText()).trim().startsWith(sourceStart)) continue
    const target = await row.$('.bip-cell--target .bip-cell-text')
    return (await target.isExisting()) ? (await target.getText()).trim() : ''
  }
  throw new Error(`no row whose source starts with ${sourceStart}`)
}

describe('Giữ khối đoạn: one-row bilingual .docx with the real file\'s traits', () => {
  it('marks the untranslated paragraph and the two extra lines, then writes one segment per paragraph', async () => {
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
    await dropFiles([TWIN_DOCX])
    await $('.li-panel [data-import-tabpanel="files"]').waitForDisplayed({ timeout: 10_000 })
    await realClick(await $('.li-panel [data-import-preview-open]'))
    await $(SCREEN).waitForDisplayed({ timeout: 30_000 })

    expect(await $('#bip-unit-paragraph').isSelected()).toBe(true)
    await $(HEADING).waitForDisplayed({ timeout: 15_000 })
    expect(await $(HEADING).getText()).toContain('1 / 1')
    expect(await $(`${SCREEN} .bip-act-primary`).isEnabled()).toBe(false)
    expect(await $(`${SCREEN} .bip-mismatch-action`).isExisting()).toBe(false)
    expect(await $(`${SCREEN} .bip-mismatch-proposal`).isExisting()).toBe(false)

    expect(await $(`${SCREEN} .bip-cut-target`).isExisting()).toBe(false)
    expect(await pairRowOf('……')).toBe('Mưa tuyết táp vào mắt.')

    await realClick(await markButton('source', 'untranslated', '……'))
    await realClick(await markButton('target', 'dropped', 'Dịch từ:'))
    await realClick(await markButton('target', 'dropped', '(Còn tiếp)'))
    expect(await pairRowOf('……')).toBe('(để trống)')
    expect(await pairRowOf('雨雪')).toBe('Mưa tuyết táp vào mắt.')
    const primary = await $(`${SCREEN} .bip-act-primary`)
    await browser.waitUntil(async () => primary.isEnabled(), { timeout: 15_000 })
    expect(await $(SCREEN).getText()).toContain('2 đoạn dịch sẽ bị bỏ')
    await realClick(primary)
    await $(SCREEN).waitForExist({ reverse: true, timeout: 30_000 })

    const chapters = await ipc('list_chapters')
    await ipc('open_chapter', { chapterId: chapters[0].chapter_id })
    const { segments } = await ipc('read_open_chapter_segments')
    expect(segments.map((seg) => [seg.source_text, seg.target_text])).toEqual(EXPECTED_PAIRS)
    const invisible = /^[\s\u200B-\u200D\u2060\uFEFF]*$/
    expect(segments.every((seg) => !invisible.test(seg.source_text))).toBe(true)
    expect(segments.every((seg) => !seg.source_text.includes('\n') && !seg.target_text.includes('\n'))).toBe(true)
    expect(segments.slice(0, -1).every((seg) => seg.is_paragraph_end === true)).toBe(true)
    expect(segments[segments.length - 1].is_paragraph_end).toBe(false)
  })
})
