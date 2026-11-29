/**
 * Adapter IPC phía webview cho lượt **dịch một segment với kết quả chảy dần** — Story 4.8
 * (FR72/FR74, AD-22). Cùng khuôn `./aiprompt.ts`: một lời gọi `invoke`, một `try/catch`, kiểm
 * hình dạng LÚC CHẠY, không quy tắc nghiệp vụ nào ở đây — quy tắc sống ở Rust
 * (`commands/aitranslate.rs`).
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * 🔴 PHẦN DUY NHẤT CỦA KHUÔN ADAPTER CHƯA CÓ TIỀN LỆ TRONG KHO — DỰNG `Channel`
 * ─────────────────────────────────────────────────────────────────────────────
 * `tauri::ipc::Channel<T>` (§Code Map spec 4.8) không giống mọi tham số khác của `invoke()`:
 * nó không phải dữ liệu JSON trần, nó là một đối tượng mang `onmessage` mà chính `invoke()`
 * biết tuần tự hoá (`[SERIALIZE_TO_IPC_FN]`). `runAiTranslateSegment` dựng NGAY một
 * `new Channel<unknown>()` rồi truyền nó làm tham số `channel` — mỗi mảnh `{ variant, text }` Rust gửi qua
 * `channel.send(piece)` (`commands/aitranslate.rs::run_translate_call`) chạy thẳng `onPiece`,
 * không một lượt `emit`/`listen` nào ở giữa (§Always spec 4.8: "grep tìm 0 emit/listen trên
 * đường này").
 *
 * ⚠️ `invoke()` gửi tham số ở dạng **camelCase** — `segment_id`/`prompt_set_name` phía Rust đi
 * trên dây thành `segmentId`/`promptSetName`, cùng luật `./aiprompt.ts`.
 *
 * ⚠️ Lệnh dịch trả về `Result<AiTranslateOutcomeWire, IpcError>` phía Rust — `generating`
 * **không có mặt** trong hình dạng này (§Code Map spec 4.8: nó là trạng thái webview tự giữ
 * TRONG LÚC lời gọi này chưa trả lời, xem `aiTranslateState.ts`), và `error` đi qua nhánh
 * `catch` của `invoke()`, không qua một biến thể nào ở đây.
 */
import { Channel, invoke } from '@tauri-apps/api/core'
import type { IpcError } from '../i18n'

/**
 * Số liệu sử dụng + ước tính chi phí — Story 4.11. Khớp NGUYÊN VĂN `AiTranslateUsageWire`
 * phía Rust (`commands/aitranslate.rs`). `cost_usd: null` ⇔ `model_id` không có hàng trong
 * bảng giá bundled (`core::ai::pricing`) — mô hình cục bộ, hoặc một id bảng giá chưa được dạy;
 * đây LÀ quy tắc "mô hình cục bộ" (§Always spec 4.11), không một trường quên điền.
 */
export type AiTranslateUsageWire = {
  prompt_tokens: number
  completion_tokens: number
  total_tokens: number
  cost_usd: number | null
}

export function isAiTranslateUsageWire(value: unknown): value is AiTranslateUsageWire {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<AiTranslateUsageWire>
  return (
    typeof v.prompt_tokens === 'number' &&
    typeof v.completion_tokens === 'number' &&
    typeof v.total_tokens === 'number' &&
    (v.cost_usd === null || typeof v.cost_usd === 'number')
  )
}

export type AiTranslateVariantWire = {
  index: number
  text: string
  maybe_truncated: boolean
  has_han: boolean
}

export type AiTranslatePieceWire = { variant: number; text: string }

/**
 * Kết quả CUỐI của một lượt dịch — khớp NGUYÊN VĂN `AiTranslateOutcomeWire` phía Rust
 * (`#[serde(tag = "state", rename_all = "snake_case")]`). BA biến thể, đúng ba biến thể Rust
 * khai — `'generating'`/`'error'` không có mặt ở kiểu này, xem doc-comment đầu tệp.
 *
 * ⚠️ **SỬA (Story 4.11)** — `'done'` giờ mang `usage: AiTranslateUsageWire | null`: `null` ⇔
 * nhà cung cấp không trả về một khung `usage` nào cho lượt gọi này (I/O Matrix spec 4.11
 * "Provider sends no usage") — KHÔNG cùng nghĩa với `cost_usd: null` bên trong một `usage` CÓ
 * mặt (đó là "usage tới nhưng mô hình không có giá"). Hai lớp `null` khác nhau, cố ý.
 *
 * `variants` is empty only for a batch operation; a one-segment run never ends `done` with none.
 */
export type AiTranslateOutcomeWire =
  | { state: 'not_configured' }
  | { state: 'done'; usage: AiTranslateUsageWire | null; variants: AiTranslateVariantWire[] }
  | { state: 'cancelled'; variants: AiTranslateVariantWire[] }

export const AI_TRANSLATE_VARIANT_COUNT = 3

function isAiTranslateVariantWire(value: unknown): value is AiTranslateVariantWire {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<AiTranslateVariantWire>
  return (
    typeof v.index === 'number' &&
    Number.isInteger(v.index) &&
    v.index >= 1 &&
    v.index <= AI_TRANSLATE_VARIANT_COUNT &&
    typeof v.text === 'string' &&
    typeof v.maybe_truncated === 'boolean' &&
    typeof v.has_han === 'boolean'
  )
}

function isAiTranslateVariantList(value: unknown): value is AiTranslateVariantWire[] {
  return Array.isArray(value) && value.every(isAiTranslateVariantWire)
}

export function isAiTranslatePieceWire(value: unknown): value is AiTranslatePieceWire {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<AiTranslatePieceWire>
  return (
    typeof v.variant === 'number' &&
    Number.isInteger(v.variant) &&
    v.variant >= 1 &&
    v.variant <= AI_TRANSLATE_VARIANT_COUNT &&
    typeof v.text === 'string'
  )
}

export function isIpcError(value: unknown): value is IpcError {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<IpcError>
  return (
    typeof v.code === 'string' &&
    typeof v.message_key === 'string' &&
    typeof v.retryable === 'boolean' &&
    typeof v.params === 'object' &&
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- xem chú thích `./pinned.ts`
    v.params !== null
  )
}

export function hasIpcBridge(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

export const UNKNOWN_IPC_ERROR: IpcError = {
  code: 'ipc.unknown',
  message_key: 'err.unknown',
  params: {},
  retryable: false,
}

export function isAiTranslateOutcomeWire(value: unknown): value is AiTranslateOutcomeWire {
  if (typeof value !== 'object' || value === null) return false
  const v = value as { state?: unknown; usage?: unknown; variants?: unknown }
  if (v.state === 'not_configured') return true
  if (v.state === 'cancelled') return isAiTranslateVariantList(v.variants)
  if (v.state === 'done') {
    return (v.usage === null || isAiTranslateUsageWire(v.usage)) && isAiTranslateVariantList(v.variants)
  }
  return false
}

const CMD_TRANSLATE = 'ai_translate_segment'
const CMD_TRANSLATE_BATCH = 'ai_translate_batch'
const CMD_TRANSLATE_RESEND = 'ai_translate_resend'
const CMD_TRANSLATE_RESEND_CALL = 'ai_translate_resend_call'
const CMD_CANCEL = 'ai_translate_cancel'

function pieceChannel(onPiece: (piece: AiTranslatePieceWire) => void): Channel<unknown> {
  const channel = new Channel<unknown>()
  channel.onmessage = (raw) => {
    if (!isAiTranslatePieceWire(raw)) {
      console.error('[aitranslate] mot khung Channel khong dung AiTranslatePieceWire')
      return
    }
    onPiece(raw)
  }
  return channel
}

/**
 * Chạy MỘT lượt dịch cho `segmentId` bằng bộ prompt hiệu lực `promptSetName`, gọi `onPiece`
 * cho MỖI mảnh văn bản chảy tới qua `Channel` — không đợi lượt gọi trả lời mới thấy chữ đầu
 * tiên. **Không bao giờ ném.** `value: null` khi lượt gọi trượt bằng một thứ không phải
 * `IpcError` hoặc khi không có cầu Tauri — chỗ gọi PHẢI kiểm `error` trước khi dùng `value`,
 * cùng khuôn `aiPromptAssemble`.
 *
 * ⚠️ `onPiece` có thể được gọi **không lần nào** (huỷ ngay lập tức, hoặc lượt gọi trượt trước
 * khung đầu tiên) — chỗ gọi không được giả định ít nhất một lần gọi.
 */
export async function runAiTranslateSegment(
  segmentId: number,
  promptSetName: string | null,
  onPiece: (piece: AiTranslatePieceWire) => void,
): Promise<{ value: AiTranslateOutcomeWire | null; error: IpcError | null }> {
  const channel = pieceChannel(onPiece)

  try {
    const wire = await invoke<unknown>(CMD_TRANSLATE, { segmentId, promptSetName, channel })
    if (!isAiTranslateOutcomeWire(wire)) {
      console.error(
        `[aitranslate] \`${CMD_TRANSLATE}\` tra ve mot hinh dang khong dung AiTranslateOutcomeWire`,
      )
      return { value: null, error: UNKNOWN_IPC_ERROR }
    }
    return { value: wire, error: null }
  } catch (err) {
    if (isIpcError(err)) return { value: null, error: err }
    if (hasIpcBridge()) {
      console.error(`[aitranslate] \`${CMD_TRANSLATE}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`)
      return { value: null, error: UNKNOWN_IPC_ERROR }
    }
    console.info(`[aitranslate] không gọi được \`${CMD_TRANSLATE}\` — chạy ngoài Tauri? ${String(err)}`)
    return { value: null, error: null }
  }
}

/** Resends the prompt Rust holds; only `channel` crosses the wire, never prompt text or a segment id. */
export async function runAiTranslateResendCall(
  onPiece: (piece: AiTranslatePieceWire) => void,
): Promise<{ value: AiTranslateOutcomeWire | null; error: IpcError | null }> {
  const channel = pieceChannel(onPiece)

  try {
    const wire = await invoke<unknown>(CMD_TRANSLATE_RESEND, { channel })
    if (!isAiTranslateOutcomeWire(wire)) {
      console.error(
        `[aitranslate] \`${CMD_TRANSLATE_RESEND}\` tra ve mot hinh dang khong dung AiTranslateOutcomeWire`,
      )
      return { value: null, error: UNKNOWN_IPC_ERROR }
    }
    return { value: wire, error: null }
  } catch (err) {
    if (isIpcError(err)) return { value: null, error: err }
    if (hasIpcBridge()) {
      console.error(`[aitranslate] \`${CMD_TRANSLATE_RESEND}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`)
      return { value: null, error: UNKNOWN_IPC_ERROR }
    }
    console.info(`[aitranslate] không gọi được \`${CMD_TRANSLATE_RESEND}\` — chạy ngoài Tauri? ${String(err)}`)
    return { value: null, error: null }
  }
}

export type AiPlannedCallWire = { call_index: number; segment_ids: number[] }

export type AiTranslateDiscardReason =
  | 'duplicate_index'
  | 'unclosed'
  | 'empty'
  | 'missing'
  | 'no_finish'
  | 'interrupted'
  | 'retired'

const DISCARD_REASONS: readonly string[] = [
  'duplicate_index',
  'unclosed',
  'empty',
  'missing',
  'no_finish',
  'interrupted',
  'retired',
]

/** Matches `AiTranslateBatchEventWire` in `commands/aitranslate.rs` (AD-60 section 5). */
export type AiTranslateBatchEventWire =
  | { kind: 'planned'; calls: AiPlannedCallWire[] }
  | { kind: 'call_started'; call_index: number }
  | { kind: 'token'; call_index: number; segment_id: number; text: string }
  | {
      kind: 'received'
      call_index: number
      segment_id: number
      text: string
      has_han: boolean
      source_hash: string
    }
  | { kind: 'discarded'; call_index: number; segment_id: number; reason: AiTranslateDiscardReason }
  | {
      kind: 'call_done'
      call_index: number
      finish_reason: string | null
      usage: AiTranslateUsageWire | null
    }

export type AiTranslateScopeWire = { kind: 'selection'; segment_ids: number[] } | { kind: 'chapter' }

function isPlannedCallWire(value: unknown): value is AiPlannedCallWire {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<AiPlannedCallWire>
  return (
    typeof v.call_index === 'number' &&
    Array.isArray(v.segment_ids) &&
    v.segment_ids.every((id) => typeof id === 'number')
  )
}

function isAiTranslateBatchEventWire(value: unknown): value is AiTranslateBatchEventWire {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  if (v.kind === 'planned') return Array.isArray(v.calls) && v.calls.every(isPlannedCallWire)
  if (typeof v.call_index !== 'number') return false
  if (v.kind === 'call_started') return true
  if (v.kind === 'call_done') {
    return (
      (v.finish_reason === null || typeof v.finish_reason === 'string') &&
      (v.usage === null || isAiTranslateUsageWire(v.usage))
    )
  }
  if (typeof v.segment_id !== 'number') return false
  if (v.kind === 'token') return typeof v.text === 'string'
  if (v.kind === 'received') {
    return typeof v.text === 'string' && typeof v.has_han === 'boolean' && typeof v.source_hash === 'string'
  }
  return v.kind === 'discarded' && typeof v.reason === 'string' && DISCARD_REASONS.includes(v.reason)
}

function batchChannel(command: string, onEvent: (event: AiTranslateBatchEventWire) => void): Channel<unknown> {
  const channel = new Channel<unknown>()
  channel.onmessage = (raw) => {
    if (!isAiTranslateBatchEventWire(raw)) {
      console.error(`[aitranslate] \`${command}\` gui mot khung Channel khong dung AiTranslateBatchEventWire`)
      return
    }
    onEvent(raw)
  }
  return channel
}

async function finishBatchCommand(
  command: string,
  call: () => Promise<unknown>,
): Promise<{ value: AiTranslateOutcomeWire | null; error: IpcError | null }> {
  try {
    const wire = await call()
    if (!isAiTranslateOutcomeWire(wire)) {
      console.error(`[aitranslate] \`${command}\` tra ve mot hinh dang khong dung AiTranslateOutcomeWire`)
      return { value: null, error: UNKNOWN_IPC_ERROR }
    }
    return { value: wire, error: null }
  } catch (err) {
    if (isIpcError(err)) return { value: null, error: err }
    if (hasIpcBridge()) {
      console.error(`[aitranslate] \`${command}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`)
      return { value: null, error: UNKNOWN_IPC_ERROR }
    }
    console.info(`[aitranslate] không gọi được \`${command}\` — chạy ngoài Tauri? ${String(err)}`)
    return { value: null, error: null }
  }
}

/**
 * Runs one batch operation; Rust plans the calls. A malformed frame is skipped with a
 * diagnostic, never thrown. Never throws.
 */
export function runAiTranslateBatchCall(
  scope: AiTranslateScopeWire,
  promptSetName: string | null,
  onEvent: (event: AiTranslateBatchEventWire) => void,
): Promise<{ value: AiTranslateOutcomeWire | null; error: IpcError | null }> {
  const channel = batchChannel('ai_translate_batch', onEvent)
  return finishBatchCommand('ai_translate_batch', () =>
    invoke<unknown>(CMD_TRANSLATE_BATCH, { scope, promptSetName, channel }),
  )
}

/** Replays the recorded prompt of one call; events are those of a one-call operation. */
export function resendAiCall(
  operationId: number,
  callIndex: number,
  onEvent: (event: AiTranslateBatchEventWire) => void,
): Promise<{ value: AiTranslateOutcomeWire | null; error: IpcError | null }> {
  const channel = batchChannel('ai_translate_resend_call', onEvent)
  return finishBatchCommand('ai_translate_resend_call', () =>
    invoke<unknown>(CMD_TRANSLATE_RESEND_CALL, { operationId, callIndex, channel }),
  )
}

/**
 * Huỷ lượt dịch đang chạy — bơm bộ đếm thế hệ phía Rust lên một (`AiTranslateGeneration::next`),
 * làm thế hệ đang bay (nếu có) không còn là thế hệ hiện hành. Lệnh KHÔNG mang `Result` phía
 * Rust (`commands/aitranslate.rs::wire::ai_translate_cancel` trả `()`), nên không có nhánh
 * `IpcError` nào để phân biệt — **không bao giờ ném**, chỉ ghi chẩn đoán khi trượt.
 *
 * ⚠️ Không tham số nào đi trên dây: lệnh huỷ đúng lượt đang bay của TIẾN TRÌNH, không một
 * `segmentId` cụ thể — chỉ một lượt dịch chạy tại một thời điểm, dù đó là MỘT segment
 * (`aiTranslateState.ts`) hay một LÔ (`aiTranslateBatchState.ts`, Story 4.9). 🔵 SỬA
 * (Story 4.9, Phase 3) — hàm này dùng CHUNG cho cả hai module state; chỗ gọi thật sự
 * (`main.ts`'s handler của `ai.translate.cancel`) đọc trạng thái CỦA CẢ HAI rồi chỉ gửi lệnh
 * huỷ khi ít nhất một trong hai đang `generating` — xem doc-comment tại đó.
 */
export async function cancelAiTranslateCall(): Promise<void> {
  try {
    await invoke<void>(CMD_CANCEL)
  } catch (err) {
    console.error(`[aitranslate] \`${CMD_CANCEL}\` trượt: ${String(err)}`)
  }
}
