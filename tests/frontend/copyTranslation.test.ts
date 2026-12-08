import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import type { CommandDeps } from '../../src/commands'

const mockInvoke = vi.fn()
vi.mock('@tauri-apps/api/core', () => ({ invoke: (...args: unknown[]) => mockInvoke(...args) }))

const flushMock = vi.fn()
const workspaceChapterId = ref<number | null>(7)
vi.mock('../../src/panels/editorPanelState', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    editorChapterId: workspaceChapterId,
    flushEditorBeforeDiscreteWrite: (...args: unknown[]) => flushMock(...args),
  }
})

function reply(over: Partial<Record<string, number | string>> = {}) {
  return { text: 'Một\nHai', chapters: 1, translated: 2, unconfirmed: 0, untranslated: 0, images_without_link: 0, ...over }
}

function chapterRow(id: number) {
  return {
    chapter_id: id,
    ord: id,
    title: null,
    status: 'done',
    segment_count: 1,
    translated_count: 1,
    unconfirmed_count: 0,
    in_translation_count: 0,
    unlinked_count: 0,
    updated_at: '2026-11-02T00:00:00.000Z',
    origin_author: null,
    origin_site_name: null,
    origin_url: null,
    origin_published_at: null,
  }
}

function runWith(chapterId: number | null) {
  return {
    chapters: chapterId === null ? [] : [
      {
        chapter_id: chapterId,
        chapter_ord: chapterId,
        chapter_title: null,
        blocks: [{ kind: 'paragraph', segments: [{ id: 71, source_text: 'a', target_text: 'b', is_confirmed: true, is_marked: false }] }],
        segment_count: 1,
        translation_origin_counts: { self_count: 1, other_count: 0, bilingual_import_count: 0 },
        images: [],
      },
    ],
    frontier: { kind: 'end-of-work', chapter: null },
    assets_dir: '',
  }
}

const counts = {
  chapter_count: 2,
  segment_count: 4,
  unconfirmed_count: 0,
  unconfirmed_translated_count: 0,
  untranslated_count: 0,
  image_count: 0,
  missing_link_images: [],
}

let clipboard: string | null = null
let rejectWrite = false
let writeCalls = 0

function installClipboard() {
  class FakeClipboardItem {
    constructor(readonly items: Record<string, Promise<string>>) {}
  }
  Object.defineProperty(globalThis, 'ClipboardItem', { value: FakeClipboardItem, configurable: true, writable: true })
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      write: async (items: FakeClipboardItem[]) => {
        writeCalls += 1
        const text = await items[0].items['text/plain']
        if (rejectWrite) throw new Error('NotAllowedError')
        clipboard = text
      },
    },
  })
}

let copyReply: unknown = reply()

function isRejection(value: unknown): boolean {
  return typeof value === 'object' && value !== null && 'message_key' in value
}

async function boot(options: { runChapterId?: number | null } = {}) {
  vi.resetModules()
  mockInvoke.mockImplementation((cmd: string) => {
    if (cmd === 'read_reading_run') return Promise.resolve(runWith(options.runChapterId === undefined ? 7 : options.runChapterId))
    if (cmd === 'list_chapters') return Promise.resolve([chapterRow(3), chapterRow(7)])
    if (cmd === 'list_reading_marks') return Promise.resolve([])
    if (cmd === 'export_scope_summary') return Promise.resolve(counts)
    if (cmd === 'export_copy_text') {
      return isRejection(copyReply) ? Promise.reject(copyReply) : Promise.resolve(copyReply)
    }
    return Promise.resolve(null)
  })
  const commands = await import('../../src/commands')
  const { exportCommandDeps } = await import('../../src/exportCommandDeps')
  const { copyChapterCommandDeps } = await import('../../src/copyChapterCommandDeps')
  const deps: Partial<CommandDeps> = { ...exportCommandDeps(), ...copyChapterCommandDeps() }
  commands.installCommands(deps as CommandDeps)
  const state = await import('../../src/copyTranslationState')
  const mode = await import('../../src/modes/modeState')
  return { commands, state, mode }
}

async function mountReading() {
  const reading = await import('../../src/modes/readingState')
  const { default: ReadingMode } = await import('../../src/modes/ReadingMode.vue')
  const wrapper = mount(ReadingMode, { attachTo: document.body })
  await reading.ensureReadingLoaded()
  await new Promise((resolve) => setTimeout(resolve, 0))
  await wrapper.vm.$nextTick()
  return wrapper
}

function copyCalls(): unknown[][] {
  return mockInvoke.mock.calls.filter(([cmd]) => cmd === 'export_copy_text')
}

beforeEach(() => {
  mockInvoke.mockReset()
  flushMock.mockReset()
  flushMock.mockResolvedValue('clean')
  document.body.innerHTML = ''
  clipboard = 'cũ'
  rejectWrite = false
  writeCalls = 0
  copyReply = reply()
  workspaceChapterId.value = 7
  installClipboard()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Reading: the Sao chép Chương button', () => {
  it('copies the Chapter being read with the one-press options and says which Chapter', async () => {
    const { state, mode } = await boot()
    mode.setMode('reading')
    const wrapper = await mountReading()
    const button = wrapper.get('[data-reading-copy]')
    expect(button.attributes('disabled')).toBeUndefined()

    await button.trigger('mousedown')
    expect(document.activeElement).toBe(button.element)
    await button.trigger('click')

    await vi.waitFor(() => expect(state.copyBarNotice.value).not.toBeNull())
    expect(mockInvoke).toHaveBeenCalledWith('export_copy_text', {
      scope: { kind: 'chapters', chapter_ids: [7] },
      curlyQuotes: true,
      attribution: false,
    })
    expect(clipboard).toBe('Một\nHai')
    expect(state.copyBarNotice.value).toEqual({ text: 'Đã chép Chương 7 vào clipboard', isError: false })
    wrapper.unmount()
  })

  it('is disabled while there is no Chapter to read', async () => {
    const { mode } = await boot({ runChapterId: null })
    mode.setMode('reading')
    const wrapper = await mountReading()
    expect(wrapper.get('[data-reading-copy]').attributes('disabled')).toBeDefined()
    wrapper.unmount()
  })
})

describe('the notice', () => {
  it('lists only the non-zero tail counts, in order, and does not ask before copying unconfirmed sentences', async () => {
    const { commands, state, mode } = await boot()
    mode.setMode('reading')
    const wrapper = await mountReading()
    copyReply = reply({ unconfirmed: 3, untranslated: 0, images_without_link: 1 })
    commands.dispatch('export.copy_chapter')
    await vi.waitFor(() => expect(state.copyBarNotice.value).not.toBeNull())
    expect(state.copyBarNotice.value?.text).toBe('Đã chép Chương 7 vào clipboard · 3 câu chưa xác nhận · 1 ảnh không có link')
    expect(clipboard).toBe('Một\nHai')
    wrapper.unmount()
  })

  it('names the Chapter count when the scope has several Chapters', async () => {
    const { commands, state, mode } = await boot()
    mode.setMode('workspace')
    workspaceChapterId.value = null
    const exportState = await import('../../src/exportState')
    await exportState.openExport()
    await vi.waitFor(() => expect(exportState.exportCountsStatus.value).toBe('loaded'))
    copyReply = reply({ chapters: 3, untranslated: 2 })
    commands.dispatch('export.copy_scope')
    await vi.waitFor(() => expect(state.copyExportNotice.value).not.toBeNull())
    expect(state.copyExportNotice.value?.text).toBe('Đã chép 3 Chương vào clipboard · 2 câu chưa dịch không được chép')
    expect(state.copyBarNotice.value).toBeNull()
  })

  it('dismisses itself', async () => {
    const { commands, state, mode } = await boot()
    mode.setMode('reading')
    const wrapper = await mountReading()
    vi.useFakeTimers()
    commands.dispatch('export.copy_chapter')
    await vi.advanceTimersByTimeAsync(10)
    expect(state.copyBarNotice.value).not.toBeNull()
    await vi.advanceTimersByTimeAsync(state.COPY_NOTICE_MS + 10)
    expect(state.copyBarNotice.value).toBeNull()
    wrapper.unmount()
  })
})

describe('failures leave the clipboard alone and never say Đã chép', () => {
  async function pressInReading() {
    const { commands, state, mode } = await boot()
    mode.setMode('reading')
    const wrapper = await mountReading()
    commands.dispatch('export.copy_chapter')
    await vi.waitFor(() => expect(state.copyBarNotice.value).not.toBeNull())
    wrapper.unmount()
    return state.copyBarNotice.value
  }

  it('nothing translated: states the reason, not as an error, from the reply and not from the write failing', async () => {
    copyReply = reply({ text: '[Ảnh: a] http://x', translated: 0, untranslated: 4 })
    const notice = await pressInReading()
    expect(notice).toEqual({ text: 'Chương 7 chưa có câu nào đã dịch, không có gì để chép.', isError: false })
    expect(clipboard).toBe('cũ')
  })

  it('clipboard refuses: error tone', async () => {
    rejectWrite = true
    const notice = await pressInReading()
    expect(notice).toEqual({ text: 'Không chép được — clipboard từ chối.', isError: true })
    expect(clipboard).toBe('cũ')
  })

  it('IPC fails: the error text from the command, clipboard untouched', async () => {
    copyReply = { code: 'ipc.failed', message_key: 'err.export.scope_empty', params: {}, retryable: false }
    const notice = await pressInReading()
    expect(notice?.isError).toBe(true)
    expect(notice?.text).not.toContain('Đã chép')
    expect(clipboard).toBe('cũ')
  })

  it('a missing clipboard is reported as refused without asking Rust', async () => {
    Object.defineProperty(globalThis, 'ClipboardItem', { value: undefined, configurable: true, writable: true })
    const { commands, state, mode } = await boot()
    mode.setMode('reading')
    const wrapper = await mountReading()
    commands.dispatch('export.copy_chapter')
    await vi.waitFor(() => expect(state.copyBarNotice.value).not.toBeNull())
    expect(state.copyBarNotice.value?.text).toBe('Không chép được — clipboard từ chối.')
    expect(copyCalls()).toHaveLength(0)
    wrapper.unmount()
  })
})

describe('Workspace: the command flushes the Editor inside the clipboard Promise', () => {
  it('flushes before Rust reads, and the write is issued before the flush settles', async () => {
    const { commands, state, mode } = await boot()
    mode.setMode('workspace')
    const order: string[] = []
    let release: (value: string) => void = () => undefined
    flushMock.mockImplementation(
      () =>
        new Promise<string>((resolve) => {
          order.push('flush-start')
          release = resolve
        }),
    )
    mockInvoke.mockImplementation((cmd: string) => {
      if (cmd === 'export_copy_text') {
        order.push('rust')
        return Promise.resolve(reply())
      }
      return Promise.resolve(null)
    })
    const writesBeforeFlush: number[] = []
    commands.dispatch('export.copy_chapter')
    writesBeforeFlush.push(writeCalls)
    expect(writesBeforeFlush).toEqual([1])
    release('clean')
    await vi.waitFor(() => expect(state.copyBarNotice.value).not.toBeNull())
    expect(order).toEqual(['flush-start', 'rust'])
    expect(clipboard).toBe('Một\nHai')
  })

  it('flush that does not come back clean: clipboard kept, Rust not called, error notice', async () => {
    const { commands, state, mode } = await boot()
    mode.setMode('workspace')
    flushMock.mockResolvedValue('still-dirty')
    commands.dispatch('export.copy_chapter')
    await vi.waitFor(() => expect(state.copyBarNotice.value).not.toBeNull())
    expect(state.copyBarNotice.value).toEqual({ text: 'Không chép được — câu đang gõ chưa lưu được.', isError: true })
    expect(copyCalls()).toHaveLength(0)
    expect(clipboard).toBe('cũ')
  })

  it('does nothing in the Library', async () => {
    const { commands, state, mode } = await boot()
    mode.setMode('library')
    commands.dispatch('export.copy_chapter')
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(writeCalls).toBe(0)
    expect(state.copyBarNotice.value).toBeNull()
  })
})

describe('the export screen button', () => {
  async function mountOverlay() {
    const boots = await boot()
    boots.mode.setMode('reading')
    const exportState = await import('../../src/exportState')
    const { default: Overlay } = await import('../../src/ExportOverlay.vue')
    const wrapper = mount(Overlay, { attachTo: document.body })
    await exportState.openExport()
    await vi.waitFor(() => expect(exportState.exportCountsStatus.value).toBe('loaded'))
    await wrapper.vm.$nextTick()
    return { ...boots, exportState, wrapper }
  }

  it('sits between Huỷ and the run button, carries the plain-text title and sends the chosen options', async () => {
    const { wrapper, exportState, state } = await mountOverlay()
    exportState.setExportAttribution(true)
    exportState.setExportCurlyQuotes(false)
    const button = wrapper.get('[data-export-copy]')
    expect(button.text()).toBe('Sao chép 2 Chương')
    expect(button.attributes('title')).toBe('Chép chữ thuần, không theo định dạng đang chọn')
    expect(button.classes()).not.toContain('ui-btn--primary')
    const order = [...wrapper.findAll('.ex-footer button')].map((b) => Object.keys(b.attributes()).find((a) => a.startsWith('data-export-')))
    expect(order).toEqual(['data-export-cancel', 'data-export-copy', 'data-export-run'])

    copyReply = reply({ chapters: 2 })
    await button.trigger('click')
    await vi.waitFor(() => expect(wrapper.find('[data-export-copy-notice]').exists()).toBe(true))
    expect(mockInvoke).toHaveBeenCalledWith('export_copy_text', { scope: { kind: 'work' }, curlyQuotes: false, attribution: true })
    expect(wrapper.get('[data-export-copy-notice]').text()).toBe('Đã chép 2 Chương vào clipboard')
    expect(exportState.exportOverlayIsOpen.value).toBe(true)
    expect(state.copyBarNotice.value).toBeNull()
    wrapper.unmount()
  })

  it('names the Chapter when the scope is one Chapter, and keeps the scope wording when it is empty', async () => {
    const { wrapper, exportState } = await mountOverlay()
    await exportState.setExportScopeKind('chapter')
    await vi.waitFor(() => expect(exportState.exportCountsStatus.value).toBe('loaded'))
    const ord = exportState.exportFirstScopeChapter()?.ord
    expect(ord).toBeDefined()
    copyReply = reply({ chapters: 1 })
    await wrapper.get('[data-export-copy]').trigger('click')
    await vi.waitFor(() => expect(wrapper.find('[data-export-copy-notice]').exists()).toBe(true))
    expect(wrapper.get('[data-export-copy-notice]').text()).toBe(`Đã chép Chương ${ord} vào clipboard`)
    copyReply = reply({ chapters: 1, translated: 0 })
    await wrapper.get('[data-export-copy]').trigger('click')
    await vi.waitFor(() =>
      expect(wrapper.get('[data-export-copy-notice]').text()).toBe('Phạm vi chưa có câu nào đã dịch, không có gì để chép.'),
    )
    wrapper.unmount()
  })

  it('drops the copy notice when an export starts', async () => {
    const { wrapper, exportState } = await mountOverlay()
    await wrapper.get('[data-export-copy]').trigger('click')
    await vi.waitFor(() => expect(wrapper.find('[data-export-copy-notice]').exists()).toBe(true))
    void exportState.runExport()
    await vi.waitFor(() => expect(wrapper.find('[data-export-copy-notice]').exists()).toBe(false))
    wrapper.unmount()
  })

  it('says the scope has nothing translated, in the footer', async () => {
    const { wrapper } = await mountOverlay()
    copyReply = reply({ translated: 0 })
    await wrapper.get('[data-export-copy]').trigger('click')
    await vi.waitFor(() => expect(wrapper.find('[data-export-copy-notice]').exists()).toBe(true))
    expect(wrapper.get('[data-export-copy-notice]').text()).toBe('Phạm vi chưa có câu nào đã dịch, không có gì để chép.')
    expect(clipboard).toBe('cũ')
    wrapper.unmount()
  })

  it('shows a refused write as an alert', async () => {
    const { wrapper } = await mountOverlay()
    rejectWrite = true
    await wrapper.get('[data-export-copy]').trigger('click')
    await vi.waitFor(() => expect(wrapper.find('[data-export-copy-notice]').exists()).toBe(true))
    const notice = wrapper.get('[data-export-copy-notice]')
    expect(notice.attributes('role')).toBe('alert')
    expect(notice.classes()).toContain('ex-error')
    wrapper.unmount()
  })
})
