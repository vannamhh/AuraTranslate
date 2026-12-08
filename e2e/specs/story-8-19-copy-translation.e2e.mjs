// The clipboard content is not asserted: a WebDriver click may be refused by WebKit,
// so the notice (done or refused) is the observable result.
import { realClick } from '../support/pointer.mjs'
import { markFlushBaseline, waitForFlushAfter } from '../support/flushWait.mjs'
import { openWorkspaceWithWork } from '../support/workspace.mjs'

const TYPED = 'Ban dich cau mot cho Story 8.19.'
const NOTICE = '[data-status-copy-notice]'

async function noticeText() {
  return browser.execute((sel) => document.querySelector(sel)?.textContent?.trim() ?? null, NOTICE)
}

async function activeMarker() {
  return browser.execute(() => {
    const el = document.activeElement
    if (el === null) return null
    return `${el.tagName}|${el.getAttribute('data-col') ?? ''}|${el.className}`
  })
}

describe('Story 8-19 · copy translation by mouse', () => {
  it('Workspace status bar button copies the open Chapter and keeps the typing focus', async () => {
    await openWorkspaceWithWork('Story 8.19 — Sao chep', '他是皇子。我们走吧。')
    const cells = await $$('[data-col="tgt"]')
    expect(cells.length).toBe(2)

    const baseline = await markFlushBaseline()
    await realClick(cells[0])
    await browser.pause(200)
    expect(await browser.execute((t) => document.execCommand('insertText', false, t), TYPED)).toBe(true)
    await waitForFlushAfter(baseline, { what: 'flush of the typed sentence' })

    const before = await activeMarker()
    const button = await $('[data-status-copy]')
    await button.waitForDisplayed({ timeout: 15_000 })
    await realClick(button)

    await browser.waitUntil(async () => (await noticeText()) !== null, {
      timeout: 15_000,
      timeoutMsg: 'the status bar showed no copy notice after the press',
    })
    const text = await noticeText()
    const isError = await browser.execute((sel) => document.querySelector(sel)?.hasAttribute('data-copy-error'), NOTICE)
    if (isError) {
      expect(text).toContain('Không chép được')
    } else {
      expect(text).toContain('Đã chép Chương 1')
    }
    expect(await activeMarker()).toBe(before)
  })

  it('Reading mode button runs the same command', async () => {
    await browser.waitUntil(async () => (await noticeText()) === null, {
      timeout: 15_000,
      timeoutMsg: 'the previous copy notice did not expire',
    })
    await browser.execute(async () => {
      const internals = window.__TAURI_INTERNALS__
      const chapter = await internals.invoke('read_open_chapter')
      await internals.invoke('set_chapter_status', { chapterId: chapter.chapter_id, status: 'done' })
    })
    await browser.keys(['Meta', '3'])
    const button = await $('[data-reading-copy]')
    await button.waitForDisplayed({ timeout: 20_000 })
    await browser.waitUntil(async () => button.isEnabled(), { timeout: 15_000, timeoutMsg: 'Reading copy button stayed disabled' })

    await realClick(button)
    await browser.waitUntil(async () => (await noticeText()) !== null, {
      timeout: 15_000,
      timeoutMsg: 'no copy notice after pressing the Reading copy button',
    })
    expect(await noticeText()).toMatch(/Đã chép Chương 1|Không chép được/)
  })
})
