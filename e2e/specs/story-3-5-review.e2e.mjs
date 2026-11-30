/**
 * Story 3.5 review — đường IPC/event và tính độc quyền của modal trên WKWebView thật.
 *
 * Hai lớp test rẻ hơn đã canh thuật toán thuần và state Vue. Tệp này chỉ giữ những vế
 * chúng không thể chứng minh: config ĐÃ GHI thật sự đổi kết quả của lượt quét nền qua
 * hai Work mới, và keymap gắn ở `window` không chạy xuyên qua modal.
 *
 * No ordering claim between the IPC reply and the background event — they travel
 * independent channels, and neither is guaranteed to arrive first.
 */
import { realClick } from '../support/pointer.mjs'

const EVENT = 'aura://glossary-import-scan-completed'
const TERM = 'AuraReview FireDragon'
const MODAL = '.gs-panel'

async function waitForIpcBridge() {
  await browser.waitUntil(
    async () => browser.execute(() => window.__TAURI_INTERNALS__ !== undefined),
    {
      timeout: 30_000,
      interval: 250,
      timeoutMsg: 'không thấy cầu IPC sau 30 giây — bàn đo Story 3.5 chưa dựng được tiền đề',
    },
  )
}

/** Đăng ký TRƯỚC import bằng chính protocol mà `@tauri-apps/api/event::listen` dùng. */
async function registerScanListener() {
  return browser.execute(async (eventName) => {
    const internals = window.__TAURI_INTERNALS__
    window.__story35ScanEvents = []
    const handler = internals.transformCallback((event) => {
      window.__story35ScanEvents.push(event.payload)
    })
    const eventId = await internals.invoke('plugin:event|listen', {
      event: eventName,
      target: { kind: 'Any' },
      handler,
    })
    window.__story35ScanListener = { eventId, handler }
    return eventId
  }, EVENT)
}

async function unregisterScanListener() {
  await browser.execute(async (eventName) => {
    const listener = window.__story35ScanListener
    if (listener === undefined) return
    window.__TAURI_EVENT_PLUGIN_INTERNALS__.unregisterListener(eventName, listener.eventId)
    await window.__TAURI_INTERNALS__.invoke('plugin:event|unlisten', {
      event: eventName,
      eventId: listener.eventId,
    })
    delete window.__story35ScanListener
  }, EVENT)
}

async function persistThreshold(value) {
  await browser.execute(async (threshold) => {
    await window.__TAURI_INTERNALS__.invoke('put_config', {
      kind: 'app_config',
      key: 'glossary_scan_threshold',
      value: String(threshold),
    })
  }, value)
}

/**
 * The command's IPC response and this background scan's event travel independent
 * channels (a direct reply vs. a separate OS thread's `emit`); their arrival order is
 * not guaranteed and must not be asserted.
 */
async function importEnglishWork(name) {
  const text = Array.from(
    { length: 5 },
    (_, i) => `a beast called ${TERM} appeared at hour ${i}.`,
  ).join(' ')
  await browser.execute(async (workName, sourceText) => {
    await window.__TAURI_INTERNALS__.invoke('create_work_from_text', {
      name: workName,
      sourceLang: 'en',
      genre: 'general',
      text: sourceText,
    })
  }, name, text)
}

async function waitForOneScanEvent() {
  await browser.waitUntil(
    async () => browser.execute(() => window.__story35ScanEvents.length >= 1),
    { timeout: 30_000, interval: 50, timeoutMsg: 'worker quét không phát event sau 30 giây' },
  )
  const events = await browser.execute(() => [...window.__story35ScanEvents])
  expect(events).toHaveLength(1)
  return events[0]
}

async function pendingCandidates() {
  return browser.execute(() => window.__TAURI_INTERNALS__.invoke('glossary_pending_candidates'))
}

/** The pressed mode tab by position (Library, Workspace, Reading), so a label change cannot break it. */
async function activeMode() {
  return browser.execute(() => {
    const tabs = [...document.querySelectorAll('.modes .mode-tab')]
    if (tabs.length !== 3) return null
    const pressed = tabs.flatMap((tab, i) => (tab.getAttribute('aria-pressed') === 'true' ? [i] : []))
    return pressed.length === 1 ? ['library', 'workspace', 'reading'][pressed[0]] : null
  })
}

/**
 * Fallback chỉ dùng khi driver pointer đã chạy nhưng cửa sổ macOS không nhận click vì
 * tauri-service không lấy được active-window state. Không gọi `element.click()`; chuỗi
 * DOM giữ đúng thứ tự chuột thật mà `realClick` bảo vệ: down → focus → up → click.
 */
async function dispatchPointerSequence(selector, missingIsOkay = false) {
  return browser.execute((sel, allowMissing) => {
    const element = document.querySelector(sel)
    if (!(element instanceof HTMLElement)) {
      if (allowMissing) return false
      throw new Error(`không tìm thấy ${sel}`)
    }
    element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }))
    element.focus()
    element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }))
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0 }))
    return true
  }, selector, missingIsOkay)
}

async function setInputValue(value) {
  await browser.execute((next) => {
    const input = document.querySelector('.gs-input')
    if (!(input instanceof HTMLInputElement)) throw new Error('không tìm thấy .gs-input')
    input.value = next
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }, value)
}

describe('Story 3.5 review — IPC thật, event nền và modal độc quyền', () => {
  before(async () => {
    await waitForIpcBridge()
  })

  afterEach(async () => {
    await unregisterScanListener()
  })

  it('config persisted 6 rồi 5 điều khiển hai Work mới; sự kiện quét nền đến đúng ngưỡng', async () => {
    await persistThreshold(6)
    await registerScanListener()

    await importEnglishWork('Story 3.5 review threshold 6')
    const eventSix = await waitForOneScanEvent()
    expect(eventSix.outcome).toBe('completed')
    expect((await pendingCandidates()).some((row) => row.source_term === TERM)).toBe(false)

    await unregisterScanListener()
    await persistThreshold(5)
    await registerScanListener()

    await importEnglishWork('Story 3.5 review threshold 5')
    const eventFive = await waitForOneScanEvent()
    expect(eventFive.outcome).toBe('completed')

    const row = (await pendingCandidates()).find((candidate) => candidate.source_term === TERM)
    expect(row).toBeDefined()
    expect(row.occurrence_count).toBe(5)
    expect(row.context_example).toContain(TERM)
  })

  it('khung Cài đặt mở chặn global shortcut; giá trị sai không lưu, giá trị đúng lưu và hiện câu đã lưu', async () => {
    // Ép tiền đề khác Workspace trước khi mở modal. Nếu để nguyên trạng thái thừa kế từ
    // ca import, `Mod+2` có chạy xuyên modal vẫn giữ cùng nhãn và test xanh giả.
    await browser.keys(['Meta', '1'])
    await browser.waitUntil(async () => (await activeMode()) === 'library', {
      timeout: 10_000,
      interval: 50,
      timeoutMsg: 'không ép được mode ban đầu sang Library trước ca modal',
    })
    const opener = await $('[data-settings-open]')
    await opener.waitForDisplayed({ timeout: 30_000 })
    const modeBefore = await activeMode()
    expect(modeBefore).toBe('library')
    expect(modeBefore).not.toBe('workspace')

    await realClick(opener)
    await realClick(await $('[data-tools-item="settings.open"]'))
    const openedByDriver = await browser.execute(() => document.querySelector('.set-panel') !== null)
    if (!openedByDriver) await dispatchPointerSequence('[data-tools-item="settings.open"]')
    await browser.waitUntil(
      async () => browser.execute(() => document.querySelector('.set-panel') !== null),
      { timeout: 10_000, interval: 50, timeoutMsg: 'khung Cài đặt không hiện sau pointer sequence' },
    )
    await realClick(await $('[data-settings-section="glossary"]'))
    await $('.gs-input').waitForDisplayed({ timeout: 10_000 })

    await setInputValue('0')
    const invalid = await browser.execute(() => ({
      saveDisabled: document.querySelector('.gs-save')?.disabled ?? false,
      alertVisible: document.querySelector('.gs-alert') !== null,
    }))
    expect(invalid.saveDisabled).toBe(true)
    expect(invalid.alertVisible).toBe(true)

    await browser.execute(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        code: 'Digit2',
        key: '2',
        metaKey: true,
      }))
    })
    expect(await browser.execute(() => document.querySelector('.set-panel') !== null)).toBe(true)
    expect(await activeMode()).toBe(modeBefore)

    await setInputValue('7')
    expect(await browser.execute(() => !document.querySelector('.gs-save')?.disabled)).toBe(true)
    const save = await $('.gs-save')
    await realClick(save)
    const savedByDriver = await browser.execute(() => document.querySelector('.gs-saved') !== null)
    if (!savedByDriver) await dispatchPointerSequence('.gs-save', true)
    await browser.waitUntil(
      async () => browser.execute(() => document.querySelector('.gs-saved') !== null),
      { timeout: 10_000, interval: 50, timeoutMsg: 'save thành công nhưng mục Glossary không hiện câu đã lưu' },
    )

    const persisted = await browser.execute(async () => {
      const config = await window.__TAURI_INTERNALS__.invoke('bootstrap_config')
      return config.glossary_scan_threshold
    })
    expect(persisted).toBe(7)
  })
})
