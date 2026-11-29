/**
 * Panel `Đề xuất AI` — dịch một segment với kết quả **chảy dần**, Story 4.8 (FR72/FR74,
 * AD-22, AD-47①/③). Phase 4b's own file — the two Rust-side test files (`ai_translate_contract.rs`,
 * `ipc_contract.rs`) are owned by a different agent running concurrently; this file only canh
 * phía webview.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * 🔴 CÙNG KHUÔN `aiPromptInspector.test.ts::freshPanel()` — mount THẬT, dispatch qua registry
 * THẬT, mock ĐÚNG BIÊN adapter (`config/aitranslate`), không mock cả `aiTranslateState.ts`
 * ─────────────────────────────────────────────────────────────────────────────
 * `AGENTS.md` (root): "412 lines of ribbon tests never mounted the component" là một khuyết
 * tật ĐÃ XẢY RA trong dự án này. Mọi ca dưới đây `mount(AiTranslationPanel)` thật rồi
 * `dispatch('ai.translate.…')` qua ĐÚNG `CommandRegistry` thật (`installCommands`), với
 * `deps.runAiTranslate`/`cancelAiTranslate`/`promoteAiTranslate` trỏ THẲNG vào hàm SẢN PHẨM
 * của `aiTranslateState.ts` — đúng khuôn `main.ts::boot()`'s wiring (xem doc-comment
 * `freshPanel()` dưới đây cho lý do không `import` thẳng `main.ts`: nó tự chạy `void boot()`
 * ở top-level module, không có điểm vào tách rời để test).
 *
 * `config/aitranslate.ts` là biên IPC bị `vi.mock` (KHÔNG gọi `@tauri-apps/api/core` thật) —
 * mock trả về một `Promise` mà test tự điều khiển thời điểm trả lời VÀ tự giữ tham chiếu
 * `onToken` mà `aiTranslateState.ts::runAiTranslate` truyền vào, để mô phỏng CHÍNH XÁC những gì
 * một `Channel` thật làm: gọi `onToken` nhiều lần TRƯỚC khi lời gọi `invoke` trả lời — đây là
 * "fake Channel" mà §Code Map spec 4.8 → Tests that move đòi.
 *
 * `panels/editorPanelState.ts` bị `vi.doMock` thành một `ref()` THẬT mà test tự điều khiển
 * (`editorCaretSegmentId`) cộng một spy thay `promoteAiTranslationToEditor` — component chỉ
 * cần đúng hai export đó (không kéo theo cả Panel Editor thật, cùng lý do
 * `glossaryConfirmStripTemplate.test.ts` đã ghi).
 *
 * `config/promptset`/`config/aiprompt` KHÔNG bị mock: cả hai đi qua `hasIpcBridge()` và không
 * bao giờ ném khi không có cầu Tauri (`window.__TAURI_INTERNALS__` vắng mặt trong `happy-dom`),
 * nên `AiTranslationPanel.vue`'s `onMounted` (`loadPromptSets()` + `refreshAiPromptRecord()`)
 * mount an toàn mà không cần giả lập tầng đó — cùng đo đã ghi ở `freshPanel()` của
 * `aiPromptInspector.test.ts`.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * 🔴 VÌ SAO CẢ NĂM TRẠNG THÁI, KHÔNG CHỈ "HAPPY PATH"
 * ─────────────────────────────────────────────────────────────────────────────
 * `AGENTS.md` (root): "a case that passes in two states guards neither". Năm ca trạng thái
 * dưới đây (`not_configured` NGHỈ · `not_configured` sau một lượt dịch · `generating` ·
 * `done` · `cancelled` · `error`) đều mount panel, dispatch dịch thật, rồi đọc TEMPLATE thật
 * (`data-ai-translate-state`, `.ai-translate-text`, `.ai-translate-alert`) — không chỉ gọi hàm
 * thuần của `aiTranslateState.ts` rồi đọc giá trị trả về.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { flushPromises } from './support/flushMicrotasks'
import { computed, ref, watch } from 'vue'
import type { Component, Ref } from 'vue'
import type { AiTranslateOutcomeWire } from '../../src/config/aitranslate'
import type { CommandDeps } from '../../src/commands'
import type { IpcError } from '../../src/i18n'

const runMock = vi.fn()
const cancelMock = vi.fn()
const promoteMock = vi.fn()

vi.mock('../../src/config/aitranslate', () => ({
  runAiTranslateSegment: (...args: unknown[]) => runMock(...args),
  cancelAiTranslateCall: (...args: unknown[]) => cancelMock(...args),
}))

vi.mock('../../src/config/convention', () => ({
  scanConventionSuggestions: () => Promise.resolve({ scan: null, error: null }),
  scanConventionSegments: () => Promise.resolve({ scan: null, error: null }),
}))

type RunResult = { value: AiTranslateOutcomeWire | null; error: IpcError | null }

/** Kiểu callback `onToken` mà `runAiTranslateSegment` (thật lẫn mock) nhận ở tham số thứ ba. */
type OnToken = (piece: { variant: number; text: string }) => void

/**
 * 🔴 SỬA 2026-09-22 (Story 4.10, Phase 3) — trước bản sửa này hằng số này tên
 * `SOME_ERROR`, mang `err.ai_translate.provider_call_failed` (khoá GỘP đã bị Task 3/4 spec
 * 4.10 xoá khỏi `MessageKey`; Phase 1 chỉ xoá biến thể, KHÔNG xoá dòng `vi.json` tương ứng —
 * xem `## Phase notes` §"Phase 1" của spec). Đối chứng đo được (`npx vitest run` TRƯỚC khi xoá
 * hai dòng orphan khỏi `vi.json`, giữ NGUYÊN fixture): CẢ HAI tệp `aiTranslate.test.ts`/
 * `aiTranslateBatch.test.ts` vẫn XANH sau khi xoá — vì dòng 325 gốc so `alert.text()` với
 * `i18n.tError(SOME_ERROR)`, GỌI LẠI đúng hàm `tError` một lần nữa trên CÙNG payload thay vì so
 * với một chuỗi LITERAL: khi khoá biến mất, `t()` trả về CHÍNH khoá đó làm chuỗi (`resolve.ts`
 * "khoá thiếu ⇒ trả đúng khoá nguyên văn"), và cả hai vế của `toBe` cùng trả về CHUỖI ĐÓ — ca
 * không hề canh xem `vi.json` có đúng câu hay không, chỉ canh xem hai lời gọi `tError` giống
 * nhau, điều LUÔN đúng bất kể khoá tồn tại hay không. Sửa ở ĐÂY: đổi sang khoá HỌ thật
 * (`stream_ended_without_done`, đúng ngữ cảnh "stream lỗi giữa chừng" mà ca dưới dựng), VÀ đổi
 * vế so sánh sang một chuỗi tiếng Việt LITERAL chép từ `vi.json` — một khoá sai hoặc một câu
 * `vi.json` đổi đều làm ca này ĐỎ, đúng thứ một ca `tError` phải canh.
 */
const STREAM_ENDED_ERROR: IpcError = {
  code: 'ai_translate.stream_ended_without_done',
  message_key: 'err.ai_translate.stream_ended_without_done',
  params: {},
  retryable: true,
}

const RESULT_MISSING_ERROR: IpcError = {
  code: 'ai_translate.result_missing',
  message_key: 'err.ai_translate.result_missing',
  params: {},
  retryable: false,
}

/** Cùng lý do trên: một lỗi KHÔNG retryable thật (Quyết định 2 spec 4.10), dùng cho cụm "nút
 * Thử lại chỉ hiện khi retryable" — không tái dùng `STREAM_ENDED_ERROR` vì hai ca đó phải khác
 * nhau đúng ở CỜ `retryable`, không phải ở bất cứ điều gì khác. */
const PROVIDER_REFUSED_ERROR: IpcError = {
  code: 'ai_translate.provider_refused',
  message_key: 'err.ai_translate.provider_refused',
  params: { status: '418' },
  retryable: false,
}

/**
 * Dựng một lượt `runAiTranslateSegment` KHÔNG trả lời ngay — trả lại cả `Promise` con và một
 * hàm `token(text)` gọi thẳng `onToken` mà `aiTranslateState.ts::runAiTranslate` đã đăng ký,
 * cộng một hàm `settle(result)` giả lập Rust trả lời sau cùng. Đây là "fake Channel" của Phase
 * 4b — mô phỏng đúng thứ tự thật: nhiều `onToken` trước, ĐÚNG MỘT lần `settle` sau.
 */
function pendingRun(): { token: (text: string) => void; settle: (result: RunResult) => void } {
  let capturedOnToken: OnToken = () => {
    throw new Error('onToken chưa được gán — runMock chưa gọi tới')
  }
  let resolve: (result: RunResult) => void = () => {
    throw new Error('resolve chưa được gán — runMock chưa gọi tới')
  }
  runMock.mockImplementation((_segmentId: number, _promptSetName: string | null, onToken: OnToken) => {
    capturedOnToken = onToken
    return new Promise<RunResult>((res) => {
      resolve = res
    })
  })
  let streamed = ''
  return {
    token: (text: string) => {
      streamed += text
      capturedOnToken({ variant: 1, text })
    },
    settle: (result: RunResult) => {
      const outcome = result.value
      if (
        outcome !== null &&
        outcome.state !== 'not_configured' &&
        outcome.variants.length === 0 &&
        streamed !== ''
      ) {
        const final = [{ index: 1, text: streamed, maybe_truncated: false, has_han: false }]
        resolve({ ...result, value: { ...outcome, variants: final } })
        return
      }
      resolve(result)
    },
  }
}

/**
 * Cùng khuôn `aiPromptInspector.test.ts::freshPanel()`: `vi.resetModules()` rồi `import` lại
 * mọi thứ, để mỗi ca có một `aiTranslateState.ts` NGUYÊN VẸN (không rò trạng thái giữa các ca).
 *
 * Sáu handler AI được nối vào `commands.installCommands` từ CHÍNH module `main.ts` dùng
 * (`src/aiTranslateHandlers.ts`), không một bản chép.
 */
async function freshPanel() {
  vi.resetModules()
  runMock.mockReset()
  cancelMock.mockReset()
  promoteMock.mockReset()

  const caretSegmentId: Ref<number | null> = ref(null)
  const lastCaretSegmentId: Ref<number | null> = ref(caretSegmentId.value)
  watch(caretSegmentId, (id) => { if (id !== null) lastCaretSegmentId.value = id }, { flush: 'sync' })
  vi.doMock('../../src/panels/editorPanelState', () => ({
    onEditorFlushed: () => () => undefined,
    editorCaretSegmentId: caretSegmentId,
    editorActiveSegmentId: computed(() => caretSegmentId.value ?? lastCaretSegmentId.value),
    promoteAiTranslationToEditor: (...args: unknown[]) => promoteMock(...args),
    // 🔴 `AiTranslationPanel.vue` đọc thêm hai export này (lỗi PROMOTE qua `tError()`, câu
    // hỏi chống mất bản nháp). Factory này thay THẲNG cả module — thiếu một export ở đây là
    // `undefined.value` lúc component mount, không phải một cảnh báo im lặng.
    editorPendingPromote: ref(null),
    editorPendingPromoteBatch: ref(null),
    editorPromoteBatchReport: ref(null),
    editorSegments: ref([]),
    editorEditedShape: ref(new Map()),
    editorPromoteAiTranslationError: ref(null),
  }))

  const commands = await import('../../src/commands')
  const state = await import('../../src/aiTranslateState')
  const i18n = await import('../../src/i18n')
  const AiTranslationPanel = (await import('../../src/panels/AiTranslationPanel.vue')).default

  const { aiTranslateHandlers } = await import('../../src/aiTranslateHandlers')
  commands.installCommands({ ...aiTranslateHandlers } as CommandDeps)

  return { commands, state, i18n, AiTranslationPanel, caretSegmentId }
}

function mountPanel(AiTranslationPanel: Component) {
  return mount(AiTranslationPanel, { props: { params: { params: {} } }, attachTo: document.body })
}

// Cùng khuôn `aiPromptInspector.test.ts` — trả giá dịch một lần của `AiTranslationPanel.vue` ở
// `beforeAll` (`hookTimeout`), không ở ca đầu tiên (`testTimeout`).
beforeAll(async () => {
  await freshPanel()
})

beforeEach(() => {
  document.body.innerHTML = ''
})

afterEach(() => {
  vi.restoreAllMocks()
})

// ═══════════════════════════════════════════════════════════════════════════════════
// Giá trị NGHỈ trước lượt dịch đầu tiên — §Code Map spec 4.8 Phase 3, "second judgment call"
// ═══════════════════════════════════════════════════════════════════════════════════

describe('AiTranslationPanel.vue — giá trị nghỉ trước lượt dịch đầu tiên', () => {
  it('state === "not_configured" nhưng CHƯA từng dịch ⇒ KHÔNG hiện lời mời cấu hình (đóng bằng omission ở template, không một giá trị thứ sáu)', async () => {
    const { state, AiTranslationPanel } = await freshPanel()

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()

    expect(state.aiTranslateStateValue.value).toBe('not_configured')
    expect(state.aiTranslateRunSegmentId.value).toBeNull()
    expect(wrapper.find('[data-ai-translate-state="not_configured"]').exists()).toBe(false)
    expect(runMock).not.toHaveBeenCalled()

    wrapper.unmount()
  })
})

describe('AiTranslationPanel.vue — câu hiện tại của luồng AI khi tiêu điểm đã sang panel', () => {
  it('chưa chạm câu nào ⇒ nút Dịch khoá, gợi ý đặt con trỏ vào ô dịch hiện', async () => {
    const { i18n, AiTranslationPanel } = await freshPanel()

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()

    expect(wrapper.get('[data-ai-translate-run]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-ai-no-segment-hint]').text()).toBe(i18n.t('panel.ai_translation.translate_no_segment_hint'))

    wrapper.unmount()
  })

  it('🔴 con trỏ ở câu 3 rồi về null (bấm vào panel) ⇒ nút Dịch không khoá, không gợi ý, bấm chuột dịch câu 3', async () => {
    const { AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 3
    caretSegmentId.value = null
    runMock.mockResolvedValue({ value: { state: 'done', variants: [], usage: null }, error: null })

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()

    expect(wrapper.get('[data-ai-translate-run]').attributes('disabled')).toBeUndefined()
    expect(wrapper.find('[data-ai-no-segment-hint]').exists()).toBe(false)

    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()

    expect(runMock).toHaveBeenCalledTimes(1)
    expect(runMock).toHaveBeenCalledWith(3, null, expect.any(Function))

    wrapper.unmount()
  })

  it('🔴 dispatch ai.translate.run với con trỏ null và câu cuối = 3 ⇒ dịch câu 3', async () => {
    const { commands, AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 3
    caretSegmentId.value = null
    runMock.mockResolvedValue({ value: { state: 'done', variants: [], usage: null }, error: null })

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    commands.dispatch('ai.translate.run')
    await flushPromises()

    expect(runMock).toHaveBeenCalledWith(3, null, expect.any(Function))

    wrapper.unmount()
  })
})

// ═══════════════════════════════════════════════════════════════════════════════════
// Năm trạng thái, mỗi trạng thái qua ĐÚNG "fake Channel" + template thật
// ═══════════════════════════════════════════════════════════════════════════════════

describe('AiTranslationPanel.vue — dispatch("ai.translate.run") qua "fake Channel", năm trạng thái', () => {
  it('not_configured (sau một lượt dịch thật): 0 lời mời-là-lỗi, panel mời cấu hình, KHÔNG một `.ai-translate-alert`', async () => {
    const { state, i18n, AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 5
    runMock.mockResolvedValue({ value: { state: 'not_configured' }, error: null })

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(state.aiTranslateStateValue.value).toBe('not_configured')
    expect(wrapper.get('[data-ai-translate-state="not_configured"]').text()).toBe(
      i18n.t('panel.ai_translation.status'),
    )
    expect(wrapper.find('.ai-translate-alert').exists()).toBe(false)

    wrapper.unmount()
  })

  it('generating: token chảy tới cộng dồn ĐÚNG THỨ TỰ ngay trên panel, nút Dịch khoá, nút Huỷ mở', async () => {
    const { state, i18n, AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 42
    const fake = pendingRun()

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('[data-ai-translate-run]').attributes('disabled')).toBeUndefined()

    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()

    expect(runMock).toHaveBeenCalledTimes(1)
    expect(runMock).toHaveBeenCalledWith(42, null, expect.any(Function))
    expect(state.aiTranslateStateValue.value).toBe('generating')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('[data-ai-translate-state="generating"]').text()).toBe(
      i18n.t('panel.ai_translation.state_generating'),
    )
    expect(wrapper.find('[data-ai-translate-run]').exists()).toBe(false)
    expect(wrapper.get('[data-ai-translate-cancel]').text()).toBe(i18n.t('command.ai.translate.cancel'))
    expect(wrapper.get('[data-ai-translate-cancel]').attributes('disabled')).toBeUndefined()

    fake.token('Xin ')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('[data-ai-translate-text]').text()).toBe('Xin')
    fake.token('chào')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('[data-ai-translate-text]').text()).toBe('Xin chào')

    wrapper.unmount()
  })

  it('done với maybe_truncated: cờ hiện, kết quả vẫn đưa sang được; lượt sau xoá cờ', async () => {
    const { state, AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 42
    const fake = pendingRun()

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()
    fake.token('Nửa câu')
    fake.settle({
      value: { state: 'done', usage: null, variants: [{ index: 1, text: 'Nửa câu', maybe_truncated: true, has_han: false }] },
      error: null,
    })
    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(state.aiTranslateVariants.value[0]?.maybeTruncated).toBe(true)
    expect(wrapper.find('[data-ai-translate-maybe-truncated]').exists()).toBe(true)
    expect(wrapper.get('[data-ai-translate-promote]').attributes('disabled')).toBeUndefined()

    const second = pendingRun()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()
    expect(state.aiTranslateVariants.value).toEqual([])
    second.settle({ value: { state: 'done', variants: [], usage: null }, error: null })
    await flushPromises()
    expect(wrapper.find('[data-ai-translate-maybe-truncated]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('done: state chảy generating → done, văn bản cuối cùng đứng nguyên, nút Dịch mở lại và Đưa-sang-bản-dịch mở', async () => {
    const { state, AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 42
    const fake = pendingRun()

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()

    fake.token('Ket qua ')
    fake.token('day du.')
    await wrapper.vm.$nextTick()

    fake.settle({ value: { state: 'done', variants: [], usage: null }, error: null })
    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(state.aiTranslateStateValue.value).toBe('done')
    expect(wrapper.find('[data-ai-translate-state="generating"]').exists()).toBe(false)
    expect(wrapper.get('[data-ai-translate-text]').text()).toBe('Ket qua day du.')
    expect(wrapper.get('[data-ai-translate-run]').attributes('disabled')).toBeUndefined()
    expect(wrapper.get('[data-ai-translate-promote]').attributes('disabled')).toBeUndefined()

    wrapper.unmount()
  })

  // ═══════════════════════════════════════════════════════════════════════════════════
  // Story 4.11 — số token và ước tính chi phí, ba hàng I/O Matrix canh được ở seam ĐƠN.
  // Cùng khuôn `STREAM_ENDED_ERROR`: so với một chuỗi tiếng Việt LITERAL chép từ `vi.json`,
  // không gọi lại `i18n.t()` trên cùng payload (một khoá sai/mất sẽ đỏ ĐÚNG lý do).
  // ═══════════════════════════════════════════════════════════════════════════════════

  it('done + usage với giá: dòng usage hiện "<tổng token> token · ước tính ~<giá> USD"', async () => {
    const { AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 42
    const fake = pendingRun()

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()
    fake.token('Ket qua.')
    fake.settle({
      value: {
        state: 'done', variants: [],
        usage: { prompt_tokens: 100, completion_tokens: 312, total_tokens: 412, cost_usd: 0.004 },
      },
      error: null,
    })
    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(wrapper.get('[data-ai-translate-usage]').text()).toBe('412 token · ước tính ~0,0040 USD')

    wrapper.unmount()
  })

  it('tắt công tắc token ⇒ dòng usage của lượt đơn biến mất dù lượt dịch đã có số liệu; bật lại thì hiện', async () => {
    const { AiTranslationPanel, caretSegmentId } = await freshPanel()
    const visibility = await import('../../src/aiUsageVisibleState')
    caretSegmentId.value = 42
    const fake = pendingRun()

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()
    fake.token('Ket qua.')
    fake.settle({
      value: { state: 'done', variants: [], usage: { prompt_tokens: 1, completion_tokens: 2, total_tokens: 3, cost_usd: null } },
      error: null,
    })
    await flushPromises()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[data-ai-translate-usage]').exists()).toBe(true)

    await visibility.setAiUsageVisible(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[data-ai-translate-usage]').exists()).toBe(false)
    expect(wrapper.find('.ai-translate-text').text()).toContain('Ket qua.')

    await visibility.setAiUsageVisible(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[data-ai-translate-usage]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('done + usage KHÔNG có giá (mô hình chưa có hàng trong bảng giá): chỉ hiện số token, không một số tiền nào, và không phải một trạng thái lỗi', async () => {
    const { AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 42
    const fake = pendingRun()

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()
    fake.token('Ket qua.')
    fake.settle({
      value: {
        state: 'done', variants: [],
        usage: { prompt_tokens: 4, completion_tokens: 6, total_tokens: 10, cost_usd: null },
      },
      error: null,
    })
    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(wrapper.get('[data-ai-translate-usage]').text()).toBe(
      '10 token — mô hình này chưa có giá trong bảng giá, không hiện số tiền',
    )
    expect(wrapper.find('.ai-translate-alert').exists()).toBe(false)

    wrapper.unmount()
  })

  it('done nhưng provider KHÔNG trả về usage nào: dòng nói rõ không có số liệu, không `0`, không USD', async () => {
    const { AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 42
    const fake = pendingRun()

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()
    fake.token('Ket qua.')
    fake.settle({ value: { state: 'done', variants: [], usage: null }, error: null })
    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(wrapper.get('[data-ai-translate-usage]').text()).toBe('Nhà cung cấp không trả về số liệu token cho lượt này')

    wrapper.unmount()
  })

  it('cancelled: KHÔNG một dòng usage nào — I/O Matrix "Cancelled mid-flight" (no fabricated number)', async () => {
    const { AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 42
    const fake = pendingRun()

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()
    fake.token('Mot phan.')
    fake.settle({ value: { state: 'cancelled', variants: [] }, error: null })
    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[data-ai-translate-usage]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('error: KHÔNG một dòng usage nào — I/O Matrix "Provider error" (bất kỳ trong sáu họ nguyên nhân)', async () => {
    const { state, AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 42
    const fake = pendingRun()

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()
    fake.token('Mot phan.')
    fake.settle({ value: null, error: STREAM_ENDED_ERROR })
    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(state.aiTranslateStateValue.value).toBe('error')
    expect(wrapper.find('[data-ai-translate-usage]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('cancelled: dispatch("ai.translate.cancel") gọi cancelAiTranslateCall, và CHỈ khi Rust xác nhận (lượt await trả `Cancelled`) state mới đổi — token đã nhận đứng nguyên', async () => {
    const { state, i18n, AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 9
    const fake = pendingRun()

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()

    fake.token('Da nhan mot phan')
    await wrapper.vm.$nextTick()

    await wrapper.get('[data-ai-translate-cancel]').trigger('click')
    expect(cancelMock).toHaveBeenCalledTimes(1)
    // Doc-comment `cancelAiTranslate` (`aiTranslateState.ts`): KHÔNG tự đặt 'cancelled' ở đây
    // — vẫn 'generating' cho tới khi Rust xác nhận.
    expect(state.aiTranslateStateValue.value).toBe('generating')

    fake.settle({ value: { state: 'cancelled', variants: [] }, error: null })
    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(state.aiTranslateStateValue.value).toBe('cancelled')
    expect(wrapper.get('[data-ai-translate-state="cancelled"]').text()).toBe(
      i18n.t('panel.ai_translation.state_cancelled'),
    )
    expect(wrapper.get('[data-ai-translate-text]').text()).toBe('Da nhan mot phan')

    wrapper.unmount()
  })

  it('error: stream lỗi giữa chừng ⇒ `.ai-translate-alert` hiện đúng bản dịch của lỗi, token đã nhận trước đó KHÔNG bị xoá', async () => {
    const { state, AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 3
    const fake = pendingRun()

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()

    fake.token('Mot phan ket qua')
    await wrapper.vm.$nextTick()

    fake.settle({ value: null, error: STREAM_ENDED_ERROR })
    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(state.aiTranslateStateValue.value).toBe('error')
    const alert = wrapper.get('.ai-translate-alert')
    expect(alert.attributes('role')).toBe('alert')
    // 🔴 CHUỖI LITERAL, KHÔNG gọi lại `i18n.tError(...)` — xem doc-comment `STREAM_ENDED_ERROR`
    // đầu tệp: so hai lời gọi `tError` giống nhau là một phép đối chứng RỖNG, xanh cả khi khoá
    // đã biến mất khỏi `vi.json`. Chép NGUYÊN VĂN từ `src/i18n/vi.json`
    // (`err.ai_translate.stream_ended_without_done`) — câu này đổi ở đó thì ca này phải đỏ.
    expect(alert.text()).toBe(
      'Kết nối tới nhà cung cấp AI đã đóng giữa chừng, trước khi luồng kết thúc. Những đoạn đã nhận trước đó vẫn còn trên màn hình.',
    )
    expect(wrapper.get('[data-ai-translate-text]').text()).toBe('Mot phan ket qua')

    wrapper.unmount()
  })

  it('error: result_missing ⇒ chữ đã hiện bị xoá hết và thẻ kết quả không còn chữ nào, khác lỗi mạng giữ chữ', async () => {
    const { state, AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 3
    const fake = pendingRun()

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()

    fake.token('Chu cua khoi bi bo')
    await wrapper.vm.$nextTick()
    expect(state.aiTranslateVariants.value[0]?.text).toBe('Chu cua khoi bi bo')

    fake.settle({ value: null, error: RESULT_MISSING_ERROR })
    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(state.aiTranslateStateValue.value).toBe('error')
    expect(state.aiTranslateVariants.value).toEqual([])
    expect(wrapper.find('[data-ai-translate-text]').exists() ? wrapper.get('[data-ai-translate-text]').text() : '').toBe('')
    expect(wrapper.get('.ai-translate-alert').text()).toBe(
      'Thiếu kết quả AI: mô hình có trả lời nhưng không có khối dịch dùng được — chưa có bản dịch.',
    )

    wrapper.unmount()
  })

  // 🔴 THÊM (rà soát) — `err.ai_translate.provider_refused` là khoá MỚI DUY NHẤT còn khai tham
  // số bắt buộc (`["status"]`, `ipc_contract.rs:325`); không ca nào ở trên đối chứng chuỗi ĐÃ
  // NỘI SUY của nó — một lượt nội suy hỏng (`resolve.ts`'s "tham số thiếu ⇒ giữ nguyên
  // placeholder") sẽ để lại `{status}` nguyên văn trên màn hình mà không ca nào bắt được.
  it('error: provider từ chối (non-2xx) ⇒ `.ai-translate-alert` hiện ĐÚNG câu đã nội suy `{status}`, không phải placeholder nguyên văn', async () => {
    const { state, AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 3
    const fake = pendingRun()

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()

    fake.settle({ value: null, error: PROVIDER_REFUSED_ERROR })
    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(state.aiTranslateStateValue.value).toBe('error')
    const alert = wrapper.get('.ai-translate-alert')
    // 🔴 CHUỖI LITERAL với `418` ĐÃ THAY vào chỗ `{status}` — cùng khuôn ca "stream lỗi giữa
    // chừng" ngay trên, KHÔNG gọi lại `i18n.tError(...)`. Chép NGUYÊN VĂN từ `src/i18n/vi.json`
    // (`err.ai_translate.provider_refused`) rồi thay tay `{status}` -> `418`.
    expect(alert.text()).toBe(
      'Nhà cung cấp AI từ chối yêu cầu này (mã 418).',
    )

    wrapper.unmount()
  })
})

// ═══════════════════════════════════════════════════════════════════════════════════
// Story 4.10, Phase 3 — Task 10: nút "Thử lại" chỉ hiện khi `retryable`, và gọi lại ĐÚNG câu
// đã lỗi (không phải caret) — cùng khuôn năm-trạng-thái ngay trên: mount THẬT, dispatch qua
// registry THẬT, đọc DOM thật, không chỉ gọi hàm thuần rồi đọc giá trị trả về.
// ═══════════════════════════════════════════════════════════════════════════════════

describe('AiTranslationPanel.vue — nút "Thử lại" lượt ĐƠN (Story 4.10, §Always: "retryable grants only the right to SHOW a button")', () => {
  it('lỗi retryable ⇒ `[data-ai-translate-retry]` hiện, click gọi lại ĐÚNG segmentId đã lỗi dù caret đã dời sang câu khác', async () => {
    const { commands, state, AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 3
    const fake = pendingRun()

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()
    expect(runMock).toHaveBeenCalledTimes(1)
    expect(runMock).toHaveBeenCalledWith(3, null, expect.any(Function))

    fake.settle({ value: null, error: STREAM_ENDED_ERROR })
    await flushPromises()
    await wrapper.vm.$nextTick()
    expect(state.aiTranslateStateValue.value).toBe('error')
    expect(wrapper.get('[data-ai-translate-retry]').text()).toBe('Thử lại')

    // 🔴 Caret dời sang MỘT CÂU KHÁC trong lúc lỗi vẫn còn hiện -- mệnh đề trung tâm của ca này:
    // retry phải gọi lại câu 3 (nơi lỗi thuộc về), KHÔNG gọi câu 99 (nơi caret đang đứng bây
    // giờ), cùng lý lẽ `promoteAiTranslate` đã dùng `aiTranslateRunSegmentId` thay vì caret.
    caretSegmentId.value = 99
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[data-ai-translate-retry]').exists()).toBe(false)
    commands.dispatch('ai.translate.retry')
    await flushPromises()
    expect(runMock).toHaveBeenCalledTimes(1)

    caretSegmentId.value = 3
    await wrapper.vm.$nextTick()
    const fake2 = pendingRun()
    await wrapper.get('[data-ai-translate-retry]').trigger('click')
    await flushPromises()

    expect(runMock).toHaveBeenCalledTimes(2)
    expect(runMock).toHaveBeenLastCalledWith(3, null, expect.any(Function))
    expect(state.aiTranslateStateValue.value).toBe('generating')

    fake2.settle({ value: { state: 'done', variants: [], usage: null }, error: null })
    await flushPromises()

    wrapper.unmount()
  })

  it('lỗi KHÔNG retryable ⇒ không có `[data-ai-translate-retry]` nào trong DOM, và dispatch trực tiếp (chord) không gọi lại provider', async () => {
    const { commands, state, AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 5
    const fake = pendingRun()

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()

    fake.settle({ value: null, error: PROVIDER_REFUSED_ERROR })
    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(state.aiTranslateStateValue.value).toBe('error')
    expect(wrapper.find('[data-ai-translate-retry]').exists()).toBe(false)

    // Lớp phòng thủ THỨ HAI (§Always spec 4.10: "retryable grants only the right to SHOW a
    // button ... nothing else may [grant it]") -- dispatch THẲNG, bỏ qua nút đã ẩn (đúng cách
    // một chord có thể làm), vẫn phải bị từ chối.
    runMock.mockClear()
    commands.dispatch('ai.translate.retry')
    await flushPromises()

    expect(runMock).not.toHaveBeenCalled()
    expect(state.aiTranslateStateValue.value).toBe('error')

    wrapper.unmount()
  })
})

// ═══════════════════════════════════════════════════════════════════════════════════
// I/O Matrix "Caret moves during generation" — kết quả CŨ đánh dấu, không tự lặng câm
// ═══════════════════════════════════════════════════════════════════════════════════

describe('AiTranslationPanel.vue — panel chỉ nói về câu con trỏ đang đứng', () => {
  async function doneOnSegment(segmentId: number, text = 'Ban dich cau 1') {
    const ctx = await freshPanel()
    ctx.caretSegmentId.value = segmentId
    const fake = pendingRun()
    const wrapper = mountPanel(ctx.AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()
    fake.token(text)
    return { ...ctx, fake, wrapper }
  }

  it('Sang câu khác: đã dịch xong câu 1, con trỏ sang câu 2 ⇒ không bản dịch, không usage, không dòng đỏ; quay lại ⇒ hiện lại', async () => {
    const { fake, wrapper, caretSegmentId } = await doneOnSegment(1)
    fake.settle({ value: { state: 'done', variants: [], usage: null }, error: null })
    await flushPromises()
    await wrapper.vm.$nextTick()
    expect(wrapper.get('[data-ai-translate-text]').text()).toBe('Ban dich cau 1')

    caretSegmentId.value = 2
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[data-ai-translate-text]').exists()).toBe(false)
    expect(wrapper.find('[data-ai-translate-usage]').exists()).toBe(false)
    expect(wrapper.find('[data-ai-translate-stale-notice]').exists()).toBe(false)
    expect(wrapper.find('.ai-translate-stale').exists()).toBe(false)
    expect(wrapper.get('[data-ai-translate-run]').attributes('disabled')).toBeUndefined()

    caretSegmentId.value = 1
    await wrapper.vm.$nextTick()
    expect(wrapper.get('[data-ai-translate-text]').text()).toBe('Ban dich cau 1')

    wrapper.unmount()
  })

  it('Đang dịch câu khác: dòng trung tính nêu số câu, Huỷ bấm được, không hiện chữ đang stream', async () => {
    const { i18n, wrapper, caretSegmentId } = await doneOnSegment(1, 'dang chay')
    caretSegmentId.value = 2
    await wrapper.vm.$nextTick()

    expect(wrapper.get('[data-ai-translate-state="generating-other"]').text()).toBe(
      i18n.t('panel.ai_translation.state_generating_other', { segment_id: '1' }),
    )
    expect(wrapper.find('[data-ai-translate-state="generating"]').exists()).toBe(false)
    expect(wrapper.find('[data-ai-translate-text]').exists()).toBe(false)
    expect(wrapper.get('[data-ai-translate-cancel]').attributes('disabled')).toBeUndefined()

    wrapper.unmount()
  })

  it('Lỗi của câu khác: dịch câu 1 lỗi, con trỏ sang câu 2 ⇒ không hiện lỗi, không nút Thử lại', async () => {
    const { fake, wrapper, caretSegmentId } = await doneOnSegment(1)
    fake.settle({ value: null, error: STREAM_ENDED_ERROR })
    await flushPromises()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[data-ai-translate-state="error"]').exists()).toBe(true)

    caretSegmentId.value = 2
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[data-ai-translate-state="error"]').exists()).toBe(false)
    expect(wrapper.find('[data-ai-translate-retry]').exists()).toBe(false)

    wrapper.unmount()
  })
})

// ═══════════════════════════════════════════════════════════════════════════════════
// Promote — hai lớp lưới "kêu, không ném" (I/O Matrix "Promote while generating" / "Promote the result")
// ═══════════════════════════════════════════════════════════════════════════════════

describe('dispatch("ai.translate.promote") — hai lớp phòng thủ, và landing đúng câu lượt dịch bắt đầu', () => {
  it('generating ⇒ nút bị `disabled` (lớp một) VÀ dispatch trực tiếp cũng bị từ chối, không ghi (lớp hai, mô phỏng ⌘⇧↵ bỏ qua nút khoá)', async () => {
    const { commands, state, AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 11
    // Không bao giờ trả lời — state đứng ở 'generating' suốt ca này.
    runMock.mockImplementation(() => new Promise<RunResult>(() => {}))

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()
    expect(state.aiTranslateStateValue.value).toBe('generating')

    expect(wrapper.get('[data-ai-translate-promote]').attributes('disabled')).toBeDefined()

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    commands.dispatch('ai.translate.promote')

    expect(promoteMock).not.toHaveBeenCalled()
    expect(warnSpy).toHaveBeenCalled()

    wrapper.unmount()
  })

  it('done VỚI văn bản rỗng (0 token nào tới) ⇒ nút vẫn `disabled`, không đủ theo I/O Matrix "panel text non-empty"', async () => {
    const { state, AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 21
    runMock.mockResolvedValue({ value: { state: 'done', variants: [], usage: null }, error: null })

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(state.aiTranslateStateValue.value).toBe('done')
    expect(wrapper.get('[data-ai-translate-promote]').attributes('disabled')).toBeDefined()
    expect(promoteMock).not.toHaveBeenCalled()

    wrapper.unmount()
  })

  it('done, caret sang câu khác ⇒ nút Đưa sang bản dịch khoá; quay lại câu cũ ⇒ mở và ghi vào ĐÚNG câu lượt dịch bắt đầu', async () => {
    const { AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 21
    const fake = pendingRun()

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()

    fake.token('Ket qua AI')
    fake.settle({ value: { state: 'done', variants: [], usage: null }, error: null })
    await flushPromises()
    await wrapper.vm.$nextTick()

    caretSegmentId.value = 99
    await wrapper.vm.$nextTick()
    expect(wrapper.get('[data-ai-translate-promote]').attributes('disabled')).toBeDefined()

    caretSegmentId.value = 21
    await wrapper.vm.$nextTick()
    const promoteButton = wrapper.get('[data-ai-translate-promote]')
    expect(promoteButton.attributes('disabled')).toBeUndefined()
    await promoteButton.trigger('click')

    expect(promoteMock).toHaveBeenCalledTimes(1)
    expect(promoteMock).toHaveBeenCalledWith(21, 'Ket qua AI', false, undefined, ['Ket qua AI'])

    wrapper.unmount()
  })

  it('done, caret sang câu khác ⇒ dispatch trực tiếp (chord) cũng không ghi; quay lại câu cũ ⇒ ghi vào câu đó', async () => {
    const { commands, AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 21
    const fake = pendingRun()

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()
    fake.token('Ket qua AI')
    fake.settle({ value: { state: 'done', variants: [], usage: null }, error: null })
    await flushPromises()

    caretSegmentId.value = 99
    await wrapper.vm.$nextTick()
    commands.dispatch('ai.translate.promote')
    await flushPromises()
    expect(promoteMock).not.toHaveBeenCalled()

    caretSegmentId.value = 21
    await wrapper.vm.$nextTick()
    commands.dispatch('ai.translate.promote')
    await flushPromises()
    expect(promoteMock).toHaveBeenCalledWith(21, 'Ket qua AI', false, undefined, ['Ket qua AI'])

    wrapper.unmount()
  })

  it('cancelled với văn bản không rỗng ⇒ cũng đủ điều kiện promote (I/O Matrix "state done hoặc cancelled")', async () => {
    const { AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 30
    const fake = pendingRun()

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()

    fake.token('Truoc khi huy')
    fake.settle({ value: { state: 'cancelled', variants: [] }, error: null })
    await flushPromises()
    await wrapper.vm.$nextTick()

    const promoteButton = wrapper.get('[data-ai-translate-promote]')
    expect(promoteButton.attributes('disabled')).toBeUndefined()
    await promoteButton.trigger('click')

    expect(promoteMock).toHaveBeenCalledTimes(1)
    expect(promoteMock).toHaveBeenCalledWith(30, 'Truoc khi huy', false, undefined, ['Truoc khi huy'])

    wrapper.unmount()
  })
})

// ═══════════════════════════════════════════════════════════════════════════════════
// AC "mỗi lệnh dịch/huỷ/đưa-sang là một command đăng ký theo id, VÀ mỗi lệnh hoạt động khi
// được gán lại qua màn hình phím tắt" — vế REBIND, đo THẬT, không suy từ cấu trúc mã
// ═══════════════════════════════════════════════════════════════════════════════════
//
// 🔴 `ai.translate.run`/`.cancel` đăng ký `keys: undefined` (Decision 7, §Implementation
// Notes Phase 3) — KHÔNG có hợp âm mặc định, nên đường bàn phím duy nhất có thể canh ở đây
// là một lượt REBIND của người dùng (`applyBindings`, cùng cửa
// `ShortcutsOverlay.vue`/`shortcutsState.ts` dùng — Story 1.21 AC2/AC12), không phải một
// `KeyboardEvent` khớp phím mặc định. Ba `describe`/`it` phía trên (dispatch qua `@click`)
// canh CỔNG "đăng ký theo id" nhưng bỏ qua hẳn quãng đường bàn phím — cùng khuôn
// `aiPromptInspector.test.ts` §"AC3 — rebind qua tầng phím tắt" (dòng ~650-720, Story 4.7).
//
// ⚠️ `ai.translate.promote` ĐO ĐƯỢC khác hai lệnh kia: nó mang `keys: ['Mod+Shift+Enter']`
// sẵn (UX-DR35, `keys.ts:92-95`), không `undefined`. Nhưng câu AC nói "hoạt động khi được
// gán lại", không chỉ "khi bấm đúng phím mặc định" — nên ca của nó dưới đây vẫn gán nó sang
// một hợp âm KHÁC (`Shift+M`, không phải `Mod+Shift+Enter`) rồi bấm hợp âm MỚI đó, để phép
// đo thật sự đi qua `applyBindings`/rebuild-keymap thay vì trùng khớp tình cờ với mặc định.
//
// Cả ba hợp âm dưới đây (`Shift+K`/`Shift+L`/`Shift+M`) không `Mod` — tránh nhánh
// macOS/Windows của `detectIsMac()` rẽ khác nhau, cùng lý do `aiPromptInspector.test.ts`
// không cần biết đang chạy trên nền nào — và đo trước khi dùng: `grep "keys: \['"`
// (`src/commands/index.ts`) không có hợp âm `Shift+K`/`Shift+L`/`Shift+M` nào đã đăng ký ở
// bộ command sản phẩm thật, nên `applyBindings` dưới đây không đụng thao tác nào khác.
describe('AC "mỗi lệnh ... hoạt động khi được rebind qua màn hình phím tắt" — đo bằng một lượt rebind thật', () => {
  it('🔴 rebind ai.translate.run sang Shift+K rồi bấm ⇒ gọi runAiTranslateSegment đúng như click nút Dịch', async () => {
    const { commands, state, AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 42
    const fake = pendingRun()

    const outcome = commands.applyBindings({ 'ai.translate.run': ['Shift+K'] })
    expect(outcome.ok).toBe(true) // hợp âm không xung đột với thao tác nào khác của registry thật

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    expect(runMock).not.toHaveBeenCalled()

    const host = document.createElement('div')
    document.body.appendChild(host)
    const detach = commands.attachKeyboard(host)
    try {
      host.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'K', code: 'KeyK', shiftKey: true, bubbles: true, cancelable: true }),
      )
      await flushPromises()
    } finally {
      detach()
      host.remove()
    }

    // Cùng hai khẳng định mà ca "generating" (dispatch-theo-id, `@click`) đã canh ở trên —
    // đường bàn phím phải tới đúng CÙNG đích, không một đường tắt khác.
    expect(runMock).toHaveBeenCalledTimes(1)
    expect(runMock).toHaveBeenCalledWith(42, null, expect.any(Function))
    expect(state.aiTranslateStateValue.value).toBe('generating')

    fake.settle({ value: { state: 'done', variants: [], usage: null }, error: null })
    await flushPromises()
    wrapper.unmount()
  })

  it('🔴 rebind ai.translate.cancel sang Shift+L rồi bấm giữa lúc generating ⇒ gọi cancelAiTranslateCall đúng như click nút Huỷ', async () => {
    const { commands, state, AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 9
    const fake = pendingRun()

    const outcome = commands.applyBindings({ 'ai.translate.cancel': ['Shift+L'] })
    expect(outcome.ok).toBe(true)

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()
    fake.token('Da nhan mot phan')
    await wrapper.vm.$nextTick()
    expect(state.aiTranslateStateValue.value).toBe('generating')

    const host = document.createElement('div')
    document.body.appendChild(host)
    const detach = commands.attachKeyboard(host)
    try {
      host.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'L', code: 'KeyL', shiftKey: true, bubbles: true, cancelable: true }),
      )
    } finally {
      detach()
      host.remove()
    }

    expect(cancelMock).toHaveBeenCalledTimes(1)
    // Doc-comment `cancelAiTranslate` (`aiTranslateState.ts`), cùng đối chứng ca dispatch-theo-id
    // ở trên: KHÔNG tự đặt 'cancelled' ở đây — vẫn 'generating' cho tới khi Rust xác nhận.
    expect(state.aiTranslateStateValue.value).toBe('generating')

    fake.settle({ value: { state: 'cancelled', variants: [] }, error: null })
    await flushPromises()
    await wrapper.vm.$nextTick()
    expect(state.aiTranslateStateValue.value).toBe('cancelled')
    expect(wrapper.get('[data-ai-translate-text]').text()).toBe('Da nhan mot phan')

    wrapper.unmount()
  })

  it('🔴 rebind ai.translate.promote sang Shift+M (KHÁC hợp âm mặc định Mod+Shift+Enter) rồi bấm ⇒ gọi promoteAiTranslationToEditor đúng như click nút Đưa-sang-bản-dịch, landing đúng câu lượt dịch bắt đầu', async () => {
    const { commands, AiTranslationPanel, caretSegmentId } = await freshPanel()
    caretSegmentId.value = 21
    const fake = pendingRun()

    const outcome = commands.applyBindings({ 'ai.translate.promote': ['Shift+M'] })
    expect(outcome.ok).toBe(true)

    const wrapper = mountPanel(AiTranslationPanel)
    await wrapper.vm.$nextTick()
    await wrapper.get('[data-ai-translate-run]').trigger('click')
    await flushPromises()
    fake.token('Ket qua AI')
    fake.settle({ value: { state: 'done', variants: [], usage: null }, error: null })
    await flushPromises()
    await wrapper.vm.$nextTick()

    caretSegmentId.value = 99
    await wrapper.vm.$nextTick()
    caretSegmentId.value = 21
    await wrapper.vm.$nextTick()

    const host = document.createElement('div')
    document.body.appendChild(host)
    const detach = commands.attachKeyboard(host)
    try {
      host.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'M', code: 'KeyM', shiftKey: true, bubbles: true, cancelable: true }),
      )
    } finally {
      detach()
      host.remove()
    }

    expect(promoteMock).toHaveBeenCalledTimes(1)
    expect(promoteMock).toHaveBeenCalledWith(21, 'Ket qua AI', false, undefined, ['Ket qua AI'])

    wrapper.unmount()
  })

  it('🔴 finding-shape: effectiveUnbound() phản ánh ĐÚNG lượt rebind — ai.translate.run rời danh sách "chưa gán" sau applyBindings, hai lệnh còn lại đứng nguyên', async () => {
    const { commands } = await freshPanel()

    const beforeIds = commands.effectiveUnbound().map((s: { id: string }) => s.id)
    expect(beforeIds).toContain('ai.translate.run')
    expect(beforeIds).toContain('ai.translate.cancel')
    // ⚠️ Đo được: `ai.translate.promote` mang `keys: ['Mod+Shift+Enter']` mặc định (khác
    // `.run`/`.cancel`), nên nó KHÔNG ở trong danh sách "chưa gán phím" ngay cả trước lượt
    // rebind này — `effectiveUnbound()` chỉ liệt các thao tác 0 hợp âm hiệu lực.
    expect(beforeIds).not.toContain('ai.translate.promote')

    commands.applyBindings({ 'ai.translate.run': ['Shift+K'] })

    const afterIds = commands.effectiveUnbound().map((s: { id: string }) => s.id)
    expect(afterIds).not.toContain('ai.translate.run')
    // Lệnh CÒN LẠI chưa rebind vẫn phải đứng nguyên — đối chứng không phải mọi thứ đột nhiên
    // "có phím" sau MỘT lượt `applyBindings`.
    expect(afterIds).toContain('ai.translate.cancel')
  })
})

/**
 * `resetAiTranslate()` phải HUỶ một lượt dịch đang bay, không chỉ dọn state phía webview —
 * bản sửa theo vòng rà 2026-09-21 (phát hiện #1, AD-22).
 *
 * 🔴 Trước bản sửa, `resetAiTranslate()` chỉ bơm `sequence` — thứ làm token/kết quả TRỄ rơi vào
 * im lặng Ở PHÍA WEBVIEW — và dọn bốn ô nhớ; nó KHÔNG gọi `cancelAiTranslateCall`. Đổi Chương
 * (`modes/libraryChapters.ts`) hay đóng một lượt nhập (`modes/libraryImport.ts`) giữa lúc đang
 * `'generating'` vì thế BỎ RƠI lượt gọi: Rust vẫn kéo token từ nhà cung cấp, và với BYOK đó là
 * tiền người dùng trả cho một kết quả không ai còn thấy hay đưa sang bản dịch được nữa.
 */
describe('resetAiTranslate huỷ lượt dịch đang bay (vòng rà 2026-09-21)', () => {
  it('reset giữa lúc generating ⇒ cancelAiTranslateCall đúng MỘT lần, state về not_configured', async () => {
    const { state } = await freshPanel()
    pendingRun()

    void state.runAiTranslate(null, 42)
    await flushPromises()
    expect(state.aiTranslateStateValue.value).toBe('generating')

    cancelMock.mockClear()
    state.resetAiTranslate()

    expect(cancelMock).toHaveBeenCalledTimes(1)
    expect(state.aiTranslateStateValue.value).toBe('not_configured')
  })

  it('reset khi KHÔNG có lượt nào đang bay ⇒ không gửi gì — đối chứng âm, kẻo ca trên xanh vì reset luôn huỷ', async () => {
    const { state } = await freshPanel()
    cancelMock.mockClear()

    state.resetAiTranslate()

    expect(cancelMock).not.toHaveBeenCalled()
  })

  it('huỷ khi KHÔNG generating ⇒ không gọi IPC huỷ', async () => {
    const { state } = await freshPanel()
    cancelMock.mockClear()

    state.cancelAiTranslate()

    expect(cancelMock).not.toHaveBeenCalled()
  })
})
