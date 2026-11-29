/**
 * Adapter IPC phía webview của tầng segment — lệnh **tách tường minh** (Story 2.1, AC8 · AC14)
 * và lệnh **nạp segment của Chương đang mở** (Story 2.2, AC13).
 *
 * Cùng khuôn `./chapter.ts`: một lời gọi `invoke`, một `try/catch`, không quy tắc nghiệp vụ
 * nào ở đây — quy tắc sống ở Rust (`commands/segment.rs`).
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * 🔴 KHÔNG CÓ HÀM "TÁCH LẠI TOÀN BỘ THƯ VIỆN" Ở ĐÂY, VÀ ĐÓ LÀ AC8 VẾ HAI
 * ─────────────────────────────────────────────────────────────────────────────
 * AC8 nguyên văn: *"không có đường nào tự động tách lại toàn bộ Thư viện"*. Tệp này giao vế
 * đó bằng cách **không tồn tại** một hàm như vậy — một Chương một lượt, và mỗi lượt do người
 * dùng bấm. `tests/segment_boundary.rs` khẳng định điều đó trên cả cây nguồn.
 *
 * Vế một của AC8 (nút **tái tách** một Chương đã có segment, kèm cảnh báo về dữ liệu sẽ về
 * hưu) thuộc **Story 2.8** — nó cần ngữ nghĩa về hưu của AD-5, mà hôm nay chưa có
 * `SegmentVersion` nào để giữ lại. Lệnh dưới đây **từ chối** một Chương đã có segment.
 *
 * ⚠️ `invoke()` gửi tham số ở dạng **camelCase** — `chapter_id` phía Rust đi trên dây dưới
 * tên `chapterId`. Đây là chỗ duy nhất trong kho gõ cái tên đó.
 */
import { invoke } from '@tauri-apps/api/core'
import { noteChapterStarted } from './lifecycle'
import type { IpcError } from '../i18n'

/**
 * Hình dạng `SplitOutcome` phía Rust — **`snake_case`, đúng như trên dây**.
 *
 * ⚠️ `commands/segment.rs::SplitOutcome` cố ý KHÔNG đặt `#[serde(rename_all = "camelCase")]`
 * — cùng luật với `OpenChapter`/`WorkMeta`/`CreatedWork`.
 */
export type SplitOutcome = {
  chapter_id: number
  /** Số câu vừa ghi xuống. **0 là giá trị hợp lệ** — một Chương chỉ có khoảng trắng. */
  segment_count: number
}

/** Ba trạng thái, cùng khuôn `ReadOpenChapterResult` — xem doc-comment ở `./chapter.ts`. */
export type SplitChapterResult = {
  outcome: SplitOutcome | null
  error: IpcError | null
}

/**
 * Kiểm **lúc chạy** hình dạng `SplitOutcome`, cùng
 * mức chặt mà [`isChapterSegments`] đã chấp nhận cho tệp này.
 */
function isSplitOutcome(value: unknown): value is SplitOutcome {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<SplitOutcome>
  return typeof v.chapter_id === 'number' && typeof v.segment_count === 'number'
}

function isIpcError(value: unknown): value is IpcError {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<IpcError>
  return (
    typeof v.code === 'string' &&
    typeof v.message_key === 'string' &&
    typeof v.retryable === 'boolean' &&
    typeof v.params === 'object' &&
    // ⚠️ Hình dạng `IpcError` là một LỜI KHAI về dữ liệu đã qua dây IPC, không một bảo đảm của trình
    //    biên dịch. Rust có thể trả `null` cho `params` sau một lượt đổi lược đồ, và guard này là chỗ
    //    duy nhất biết điều đó.
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- xem chú thích ngay trên
    v.params !== null
  )
}

/**
 * Một hàng `segment` như nó đi trên dây — **`snake_case`**, đúng `commands::segment::ChapterSegment`.
 *
 * ⚠️ `target_text` **chuỗi rỗng** nghĩa là *"chưa dịch"*, không phải một giá trị vắng mặt.
 * Kiểu ở đây là `string`, không `string | null`, và đó là mệnh đề của bước di trú 6
 * (`schema.rs::SEGMENT_TARGET_TEXT_DDL`) chứ không phải một lượt thu hẹp kiểu cho tiện.
 */
export type ChapterSegment = {
  id: number
  ord: number
  source_text: string
  /** Bản dịch. **Chuỗi rỗng = chưa dịch** ⇒ nhánh *không vạch* của năm giá trị vạch lề. */
  target_text: string
  /** Cờ kết đoạn, **đã lưu** lúc nhập. AD-37 cấm suy ra lúc render. */
  is_paragraph_end: boolean
  /** `null` cho mọi segment hôm nay — chưa đường nào cho segment về hưu (Story 2.8). */
  retired_at: string | null
  /**
   * Máy trạng thái AD-31 — **`'draft'` | `'confirmed'`**, và đúng hai (Story 2.5).
   *
   * ⚠️ Kiểu ở đây là `string` **rộng hơn** hai giá trị đó, và đó là có chủ ý: dữ liệu này
   * đi **qua dây**, nên nó là một **lời khai** về thứ Rust vừa gửi, không phải một bảo đảm
   * của trình biên dịch. Một union hai nhánh ở đây sẽ nói dối vào đúng ngày lược đồ mọc
   * thêm một giá trị thứ ba mà webview chưa được dựng lại. Phép thu hẹp làm ở
   * [`isSegmentConfirmed`], nơi nó chạy **lúc chạy**.
   *
   * 🔴 Cưỡng chế giá trị hợp lệ là việc của **tầng Rust** (`commands/segment.rs`), không
   * của chỗ này — AD-1.
   */
  status: string
  /**
   * Câu này đã bị **cắt bỏ khỏi bản dịch** chưa (FR133, Story 2.5c) — bước di trú 8.
   *
   * 🔴 Một **trục độc lập** với [`status`], không phải một giá trị thứ ba của nó (AC2):
   * *"cắt bỏ"* trả lời **thuộc hay không thuộc bản dịch**, `status` trả lời **mức độ hoàn
   * thành**. Một câu đã cắt bỏ **giữ nguyên** cả `status` lẫn `target_text` của nó — nên
   * bỏ cờ là một lượt đổi **một** trường, không một lượt khôi phục.
   *
   * ⚠️ `boolean` chứ không `string`, khác hẳn `status` ngay trên: ở đây danh mục giá trị
   * **đóng ở mức hai** theo đúng kiểu của cột (`INTEGER NOT NULL DEFAULT 0`), và Rust đã
   * làm phép đổi `0/1 → bool` trước khi gửi. Không có giá trị thứ ba để một union nói dối.
   */
  is_omitted: boolean
  /** Imported whole from a mismatched bilingual row and not yet linked; cleared on confirm or retire. */
  unlinked: boolean
  /**
   * Cờ **kết đoạn của BẢN DỊCH** (FR134/AD-46, Story 2.5d) — bước di trú 9.
   *
   * 🔴 **Một cờ THỨ HAI, không một cách đọc khác của [`is_paragraph_end`]:** nhịp của tiếng
   * Việt không buộc phải là nhịp của bản gốc. Lúc một Chương được nhập, hai cờ **bằng
   * nhau** (AC2 — *"bản dịch soi gương bản gốc cho tới khi người dùng đổi"*); từ đó chúng
   * sống độc lập.
   *
   * 🔴 **AC4 — đường mã nào cần cấu trúc đoạn của bản dịch thì ĐỌC TRƯỜNG NÀY.** Không suy
   * từ `is_paragraph_end`, không suy từ nội dung nguồn, và **không** suy từ vị trí các `\n`
   * trong `target_text`. Ba phép suy đó đều chạy được và đều **rẽ khỏi đĩa** đúng vào ngày
   * người dùng đổi cờ đầu tiên — một nguồn sự thật thứ hai, im lặng.
   *
   * ⚠️ Đừng nhầm nó với `\n` **trong** `target_text`: `\n` là **xuống dòng bên trong một
   * câu** (AC1, người dùng gõ ra); cờ này là **ranh giới đoạn sau câu** (dữ liệu đã lưu).
   * Hai khái niệm khác nhau, và AD-46 giữ chúng tách rời có chủ ý.
   */
  is_target_paragraph_end: boolean
  /**
   * Vai của segment — `'alt'` | `'caption'` | `null` (Story 6.13, AD-42, bước di trú 21).
   * `null` là giá trị của tuyệt đại đa số segment (văn xuôi thường) — KHÔNG phải "chưa xác
   * định", mà là "không có vai".
   *
   * ⚠️ Kiểu ở đây là `string | null`, KHÔNG một union hai nhánh — cùng lý do [`status`] ở
   * trên: dữ liệu này đi qua dây, là một LỜI KHAI về thứ Rust vừa gửi, không một bảo đảm của
   * trình biên dịch. Cưỡng chế giá trị hợp lệ là việc của tầng Rust
   * (`core::segment::role::SegmentRole`), không của chỗ này.
   *
   * 🔴 Hiển thị theo vai (vạch lề, hộp thoại riêng cho `alt`/`caption`) là **Story 6.14** —
   * trường này CHỞ ĐƯỢC từ story này, nhưng chưa nơi nào ở webview ĐỌC nó.
   */
  role: string | null
  /**
   * Xuất xứ của [`target_text`] (AD-47), chỉ để hiển thị. `''` khi chưa một lượt ghi
   * không-phải-người-dùng nào đặt nó. Mốc so của FR117 sống ở Rust (AD-50), không đi qua dây.
   */
  translation_origin: string
}

/**
 * Segment này đã được người dùng xác nhận chưa — phép thu hẹp **lúc chạy** cho một trường
 * đi qua dây. Story 2.5, AC10 · AC12.
 *
 * 🔴 Vì sao một hàm chứ không một phép so viết thẳng ở chỗ đọc: `status` là `string`, nên
 * `segment.status === 'confirmed'` rải ra nhiều chỗ là nhiều chỗ phải gõ đúng một chuỗi. Một
 * chỗ sai chính tả cho `false` **im lặng** — vạch không đổi màu, không lỗi nào được ném, và
 * triệu chứng là *"xác nhận không ăn"* mà không ai lần được về dòng nào.
 *
 * ⚠️ Đây **không** phải một quy tắc nghiệp vụ (AD-1 cấm chúng ở TypeScript): nó không quyết
 * định trạng thái nào hợp lệ hay chuyển tiếp nào được phép — nó **đọc** một giá trị Rust đã
 * quyết, đúng vai *"Vue chỉ render vạch"*.
 */
export function isSegmentConfirmed(segment: ChapterSegment): boolean {
  return segment.status === 'confirmed'
}

/**
 * Một ảnh đã phân giải vị trí, cho LƯỚI — khớp `commands::segment::ChapterAsset` phía Rust,
 * `snake_case` trên dây. Story 6.14, FR42/FR43.
 *
 * ⚠️ `after_segment_id` là `id` của MỘT [`ChapterSegment`] trong CHÍNH Chương này — `null` ⇒
 * ảnh đứng ở ĐẦU ô của câu ĐẦU TIÊN. Webview không tự tính vị trí này: Rust đã phân giải neo
 * (`asset.anchor_after_segment_ord`, một VỊ TRÍ — AD-3 cấm dữ liệu gắn theo segment tham chiếu
 * vị trí) thành `id` trước khi ra dây, cùng luật cấm đọc `ord` của `segmentNavigation.ts:138-142`.
 */
export type ChapterAsset = {
  asset_id: number
  /** Tên tệp TƯƠNG ĐỐI trong `assets/` — ghép với [`ChapterSegments.assets_dir`]. */
  file_name: string
  source_url: string | null
  after_segment_id: number | null
  /** `null` ⇒ ảnh trang trí, webview đặt `alt=""` (không bịa chữ). */
  alt_text: string | null
  /** `null` HOẶC chuỗi rỗng (chưa dịch) ⇒ không dựng khối chú thích (không chỗ trống). */
  caption_text: string | null
}

/** Trọn bộ segment của Chương đang mở, kèm `chapter_id` của chính nó. */
export type ChapterSegments = {
  chapter_id: number
  segments: ChapterSegment[]
  /**
   * 🔵 **THÊM Story 5.7 (AC4/AC5)** — `segment.id` nơi caret phải đứng khi Chương vừa nạp,
   * Rust QUYẾT (không suy ra ở webview). `null` chỉ khi Chương không có segment nào —
   * `number | null`, KHÔNG `number | undefined`: một trường VẮNG MẶT trên dây là hình dạng
   * SAI, cùng luật `chapter_done_count` của `config/library.ts::WorkRow`.
   */
  caret_segment_id: number | null
  /** 🔵 **THÊM Story 6.14.** Ảnh của Chương này, đã phân giải vị trí. Rỗng ⇒ Chương 0 ảnh. */
  assets: ChapterAsset[]
  /**
   * 🔵 **THÊM Story 6.14.** Đường dẫn TUYỆT ĐỐI tới `assets/` của Tác phẩm đang mở, MỘT lần
   * cho cả Chương — webview ghép với `file_name` của từng [`ChapterAsset`] rồi đưa qua
   * `convertFileSrc` (tiền lệ DUY NHẤT `src/tokens/fonts.ts:136`).
   */
  assets_dir: string
  /** Segments this load pre-filled from an exact TM match (FR58); session-only marker source. */
  tm_filled_segment_ids: number[]
  tm_prefill: TmPrefillStatus
}

/** A Segment filled from an exact TM pair right after a confirm (FR58). */
export type TmFilledSegment = {
  segment_id: number
  target_text: string
  translation_origin: string
}

function isTmFilledSegment(value: unknown): value is TmFilledSegment {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<TmFilledSegment>
  return (
    typeof v.segment_id === 'number' &&
    typeof v.target_text === 'string' &&
    typeof v.translation_origin === 'string'
  )
}

/** `not_asked` ⇒ no fill was attempted; it is never "ran, 0 hits". */
export type TmPrefillStatus =
  | { kind: 'ran'; hidden_count: number }
  | { kind: 'not_asked' }
  | { kind: 'skipped'; code: string }

function isTmPrefillStatus(value: unknown): value is TmPrefillStatus {
  if (typeof value !== 'object' || value === null) return false
  const v = value as { kind?: unknown; code?: unknown; hidden_count?: unknown }
  if (v.kind === 'ran') return typeof v.hidden_count === 'number' && Number.isInteger(v.hidden_count) && v.hidden_count >= 0
  if (v.kind === 'not_asked') return true
  return v.kind === 'skipped' && typeof v.code === 'string'
}

/**
 * 🔵 **THÊM Story 5.7.** Vị từ kiểm kiểu LÚC CHẠY — không đào sâu từng `ChapterSegment`
 * (cùng mức chặt mà kho đã chấp nhận cho hình dạng này trước story), nhưng kiểm CHẶT
 * `caret_segment_id`: `number | null`, từ chối `undefined` — một trường vắng mặt trên dây là
 * hình dạng SAI, không phải "chưa biết".
 *
 * 🔵 **THÊM Story 6.14** — kiểm thêm `assets`/`assets_dir` cùng mức chặt: mảng có mặt, chuỗi
 * có mặt. Không đào sâu từng `ChapterAsset` — cùng mức chặt đã chấp nhận cho `segments`.
 */
function isChapterSegmentRow(row: unknown): row is ChapterSegment {
  if (typeof row !== 'object' || row === null) return false
  const v = row as Partial<ChapterSegment>
  return (
    typeof v.id === 'number' &&
    typeof v.ord === 'number' &&
    typeof v.source_text === 'string' &&
    typeof v.target_text === 'string' &&
    typeof v.is_paragraph_end === 'boolean' &&
    (typeof v.retired_at === 'string' || v.retired_at === null) &&
    typeof v.status === 'string' &&
    typeof v.is_omitted === 'boolean' &&
    typeof v.unlinked === 'boolean' &&
    typeof v.is_target_paragraph_end === 'boolean' &&
    (typeof v.role === 'string' || v.role === null) &&
    typeof v.translation_origin === 'string'
  )
}

function isChapterSegments(value: unknown): value is ChapterSegments {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<ChapterSegments>
  return (
    typeof v.chapter_id === 'number' &&
    Array.isArray(v.segments) &&
    v.segments.every(isChapterSegmentRow) &&
    (typeof v.caret_segment_id === 'number' || v.caret_segment_id === null) &&
    Array.isArray(v.assets) &&
    typeof v.assets_dir === 'string' &&
    Array.isArray(v.tm_filled_segment_ids) &&
    v.tm_filled_segment_ids.every((id) => typeof id === 'number') &&
    isTmPrefillStatus(v.tm_prefill)
  )
}

/** Ba trạng thái, cùng khuôn `SplitChapterResult`. */
export type ReadChapterSegmentsResult = {
  loaded: ChapterSegments | null
  error: IpcError | null
}

/** Một mục của lô ghi bản dịch — **`snake_case`**, đúng `commands::segment::SegmentTargetEdit`. */
export type SegmentTargetEdit = {
  /**
   * 🔴 Khoá theo `segment.id`, **KHÔNG** theo `ord`. Story 2.8 sắp lại `ord` mà giữ nguyên
   * `id` (AD-3), nên một lô khoá theo `ord` sẽ ghi bản dịch vào câu khác sau lượt sắp lại.
   */
  id: number
  target_text: string
}

/** Kết quả một lượt flush — **`snake_case`**, đúng `commands::segment::SaveOutcome`. */
export type SaveOutcome = {
  chapter_id: number
  /** Số hàng thật sự được `UPDATE`. **0 là hợp lệ** — một lô rỗng. */
  saved: number
  chapter_started: boolean
  /** Ids of the batch whose status is `draft` after the write. */
  draft_ids: number[]
}

/**
 * Kiểm **lúc chạy** hình dạng `SaveOutcome`, cùng
 * mức chặt mà [`isChapterSegments`] đã chấp nhận cho tệp này: trường có mặt, đúng kiểu,
 * không đào sâu hơn.
 */
function isSaveOutcome(value: unknown): value is SaveOutcome {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<SaveOutcome>
  return (
    typeof v.chapter_id === 'number' &&
    typeof v.saved === 'number' &&
    typeof v.chapter_started === 'boolean' &&
    Array.isArray(v.draft_ids) &&
    v.draft_ids.every((id) => typeof id === 'number')
  )
}

/** Ba trạng thái, cùng khuôn `SplitChapterResult`. */
export type SaveSegmentTargetsResult = {
  outcome: SaveOutcome | null
  error: IpcError | null
}

/**
 * 🔵 **THÊM Story 5.7.** Ba trạng thái cho `save_chapter_position` — nhưng vế "giá trị"
 * không mang gì (lệnh Rust trả `()`), nên `saved: true | null` chỉ nói *"đã ghi"* hay
 * *"chưa/không ghi được"*, cùng khuôn hai trạng thái còn lại của kho.
 */
export type SaveChapterPositionResult = {
  saved: true | null
  error: IpcError | null
}

/**
 * Kết quả một lượt xác nhận — **`snake_case`**, đúng `commands::segment::ConfirmOutcome`.
 * Story 2.5.
 */
export type ConfirmOutcome = {
  segment_id: number
  /** Trạng thái **sau** lượt gọi. Luôn `'confirmed'` khi không có lỗi. */
  status: string
  /**
   * Lượt gọi này có **chuyển tiếp** hay không. `false` ⇒ segment đã ở đích từ trước (AC13),
   * và **không** `SegmentVersion` nào được sinh.
   *
   * ⚠️ Không suy ra được từ `status` — hai lượt cùng cho `'confirmed'` khác nhau ở đúng
   * trường này, và Story 2.7 (xuất xứ) cùng Epic 7 (cặp TM) móc vào **chuyển tiếp**.
   */
  version_created: boolean
  /** `true` khi lượt ghi này chuyển Chương `not_started` -> `in_progress`. */
  chapter_started: boolean
  /** Same-source empty Segments of the open Chapter filled from the new pair after the commit. */
  tm_filled: TmFilledSegment[]
  tm_prefill: TmPrefillStatus
}

/**
 * Kiểm **lúc chạy** hình dạng `ConfirmOutcome`,
 * cùng mức chặt mà [`isChapterSegments`] đã chấp nhận cho tệp này.
 */
function isConfirmOutcome(value: unknown): value is ConfirmOutcome {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<ConfirmOutcome>
  return (
    typeof v.segment_id === 'number' &&
    typeof v.status === 'string' &&
    typeof v.version_created === 'boolean' &&
    typeof v.chapter_started === 'boolean' &&
    Array.isArray(v.tm_filled) &&
    v.tm_filled.every(isTmFilledSegment) &&
    isTmPrefillStatus(v.tm_prefill)
  )
}

/** Ba trạng thái, cùng khuôn `SplitChapterResult`. */
export type ConfirmSegmentResult = {
  outcome: ConfirmOutcome | null
  error: IpcError | null
}

/**
 * Kết quả một lượt **cắt bỏ / bỏ cờ** — **`snake_case`**, đúng `commands::segment::OmitOutcome`.
 * Story 2.5c · FR133.
 *
 * ⚠️ Không có trường kiểu `version_created` ở đây, và đó là một mệnh đề chứ không một lượt bỏ
 * sót: cắt bỏ **không phải** một chuyển tiếp AD-31, nên không có sự kiện nào để phân biệt
 * *"vừa cắt"* với *"đã cắt từ trước"*. Trạng thái mới nói đủ.
 */
export type OmitOutcome = {
  segment_id: number
  /** Trạng thái **sau** lượt gọi — không phải trạng thái trước. */
  is_omitted: boolean
}

/**
 * Kiểm **lúc chạy** hình dạng `OmitOutcome`, cùng
 * mức chặt mà [`isChapterSegments`] đã chấp nhận cho tệp này.
 */
function isOmitOutcome(value: unknown): value is OmitOutcome {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<OmitOutcome>
  return typeof v.segment_id === 'number' && typeof v.is_omitted === 'boolean'
}

/** Ba trạng thái, cùng khuôn `ConfirmSegmentResult`. */
export type SetSegmentOmittedResult = {
  outcome: OmitOutcome | null
  error: IpcError | null
}

/**
 * Kết quả một lượt đặt **cờ kết đoạn của bản dịch** — **`snake_case`**, đúng
 * `commands::segment::ParagraphEndOutcome`. Story 2.5d · FR134 · AD-46.
 *
 * ⚠️ Cùng hình dạng và cùng lý do với [`OmitOutcome`]: trạng thái **sau** lượt gọi, không
 * một cờ *"vừa đổi"* — đổi cờ đoạn không phải một chuyển tiếp AD-31.
 */
export type ParagraphEndOutcome = {
  segment_id: number
  /** Trạng thái **sau** lượt gọi. */
  is_target_paragraph_end: boolean
}

/**
 * Kiểm **lúc chạy** hình dạng `ParagraphEndOutcome`,
 * cùng mức chặt mà [`isChapterSegments`] đã chấp nhận cho tệp này.
 */
function isParagraphEndOutcome(value: unknown): value is ParagraphEndOutcome {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<ParagraphEndOutcome>
  return typeof v.segment_id === 'number' && typeof v.is_target_paragraph_end === 'boolean'
}

/** Ba trạng thái, cùng khuôn `SetSegmentOmittedResult`. */
export type SetSegmentParagraphEndResult = {
  outcome: ParagraphEndOutcome | null
  error: IpcError | null
}

export type VersionTranslationOrigin = 'self' | 'other' | 'bilingual_import'

export type HistorySpan = { kind: 'equal' | 'delete' | 'insert'; text: string }

/** `spans` is the diff against the version in use, built in Rust; `translation_origin` is display-only. */
export type SegmentVersion = {
  id: number
  segment_id: number
  target_text: string
  /** Sign time, not `segment.updated_at`. */
  created_at: string
  translation_origin: VersionTranslationOrigin | null
  spans: HistorySpan[]
}

export type SegmentHistory = {
  current_version_id: number | null
  source_text: string
  versions: SegmentVersion[]
}

/** Ba trạng thái, cùng khuôn `ReadChapterSegmentsResult`. */
export type ReadSegmentHistoryResult = {
  history: SegmentHistory | null
  error: IpcError | null
}

/**
 * Kết quả một lượt **khôi phục** — Story 2.6 · AC2.
 *
 * ⚠️ `snake_case`, đúng như trên dây.
 */
export type RestoreOutcome = {
  segment_id: number
  /** Trạng thái **sau** lượt gọi. */
  status: string
  /** Lượt gọi này có **ghi** hay không. */
  restored: boolean
  /**
   * 🔴 **Lượt ghi bị GIỮ LẠI vì nó sắp xoá vĩnh viễn một bản nháp chưa từng được ký.**
   *
   * Khi trường này `true`, **không một byte nào được ghi**. Chỗ gọi hỏi lại người dùng rồi gọi
   * lại với `force = true`. Chữ ký #2(a) của Ice, 2026-08-16.
   */
  needs_confirmation: boolean
  /**
   * Bản nháp sắp bị ghi đè — để **hiện nó ra**, không chỉ nói *"có thứ sẽ mất"*.
   * `null` khi `needs_confirmation` là `false`.
   */
  unsigned_draft: string | null
  chapter_started: boolean
}

/**
 * Kiểm **lúc chạy** hình dạng `RestoreOutcome`,
 * cùng mức chặt mà [`isChapterSegments`] đã chấp nhận cho tệp này.
 */
function isRestoreOutcome(value: unknown): value is RestoreOutcome {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<RestoreOutcome>
  return (
    typeof v.segment_id === 'number' &&
    typeof v.status === 'string' &&
    typeof v.restored === 'boolean' &&
    typeof v.needs_confirmation === 'boolean' &&
    (typeof v.unsigned_draft === 'string' || v.unsigned_draft === null) &&
    typeof v.chapter_started === 'boolean'
  )
}

/** Ba trạng thái, cùng khuôn `ConfirmSegmentResult`. */
export type RestoreSegmentVersionResult = {
  outcome: RestoreOutcome | null
  error: IpcError | null
}

function isHistorySpan(value: unknown): value is HistorySpan {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<HistorySpan>
  return (
    (v.kind === 'equal' || v.kind === 'delete' || v.kind === 'insert') &&
    typeof v.text === 'string'
  )
}

function isSegmentVersionRow(row: unknown): row is SegmentVersion {
  if (typeof row !== 'object' || row === null) return false
  const v = row as Partial<SegmentVersion>
  return (
    typeof v.id === 'number' &&
    typeof v.segment_id === 'number' &&
    typeof v.target_text === 'string' &&
    typeof v.created_at === 'string' &&
    (v.translation_origin === null ||
      v.translation_origin === 'self' ||
      v.translation_origin === 'other' ||
      v.translation_origin === 'bilingual_import') &&
    Array.isArray(v.spans) &&
    v.spans.every(isHistorySpan)
  )
}

function isSegmentHistory(value: unknown): value is SegmentHistory {
  if (typeof value !== 'object' || value === null) return false
  const h = value as Partial<SegmentHistory>
  return (
    (h.current_version_id === null || typeof h.current_version_id === 'number') &&
    typeof h.source_text === 'string' &&
    Array.isArray(h.versions) &&
    h.versions.every(isSegmentVersionRow)
  )
}

/** Tên command trên dây. Khớp `src-tauri/src/commands/segment.rs` (module `wire`). */
const CMD_SPLIT_CHAPTER = 'split_chapter_into_segments'
/** Tên command trên dây — **không tham số nào**, xem doc-comment của hàm thuần phía Rust. */
const CMD_READ_SEGMENTS = 'read_open_chapter_segments'
/** Tên command trên dây — đường **flush** của AD-35, Story 2.3. */
const CMD_SAVE_TARGETS = 'save_segment_targets'
/**
 * 🔵 **THÊM Story 5.7 (AC4/AC6).** Tên command trên dây — vị trí làm việc của một Chương
 * (`chapter_position`). Nhịp ghi RIÊNG (`panels/positionFlush.ts`), KHÔNG mang bảo đảm
 * AD-35: mất một lượt là mất MỘT LỜI NHẮC, không mất công việc.
 */
const CMD_SAVE_CHAPTER_POSITION = 'save_chapter_position'
/** Tên command trên dây — máy trạng thái AD-31, Story 2.5. */
const CMD_CONFIRM_SEGMENT = 'confirm_segment'
/**
 * Tên command trên dây — cờ **cắt bỏ** của FR133, Story 2.5c.
 *
 * ⚠️ **MỘT** tên trên dây cho **HAI** lệnh của `CommandRegistry` (`editor.omit_segment` ·
 * `editor.restore_segment`) — chúng khác nhau ở đúng tham số `omitted`. Lý do đầy đủ ở
 * doc-comment của `wire::set_segment_omitted` phía Rust.
 */
const CMD_SET_SEGMENT_OMITTED = 'set_segment_omitted'
/**
 * Tên command trên dây — cờ **kết đoạn của bản dịch** (FR134/AD-46), Story 2.5d.
 *
 * ⚠️ Cùng khuôn `CMD_SET_SEGMENT_OMITTED` ngay trên: **MỘT** tên trên dây cho **HAI** lệnh
 * của `CommandRegistry` (`editor.end_target_paragraph` · `editor.join_target_paragraph`) —
 * chúng khác nhau ở đúng tham số `endsParagraph`.
 * 🔴 Hai lệnh chứ không một lệnh bập bênh: Quyết định #3 của Story 2.5c đã bác hình dạng
 * bập bênh, và lý do vẫn đứng nguyên ở đây — *"nhãn của một phím bập bênh không nói được nó
 * sắp làm gì"*.
 */
const CMD_SET_SEGMENT_PARAGRAPH_END = 'set_segment_paragraph_end'
/** Tên command trên dây — Story 2.6. `segment_id` đi dưới tên `segmentId`. */
const CMD_READ_SEGMENT_HISTORY = 'read_segment_history'
/**
 * Tên command trên dây — Story 2.6.
 *
 * ⚠️ Đừng nhầm với `editor.restore_segment`: cái tên đó **đã bị chiếm** cho lệnh **bỏ cờ cắt
 * bỏ** của Story 2.5c (FR133), và nó là một `CommandRegistry` id chứ không một tên command
 * trên dây. Hai khái niệm khác nhau ở hai danh mục khác nhau.
 */
const CMD_RESTORE_SEGMENT_VERSION = 'restore_segment_version'

/**
 * Kết quả một lượt **PROMOTE** — khớp NGUYÊN VĂN `commands::segment::PromoteAiTranslationOutcome`
 * phía Rust, **`snake_case`**. Story 4.8 · FR72 · AD-47①/③.
 */
export type PromoteAiTranslationOutcome = {
  segment_id: number
  /** Văn bản vừa ghi — chỗ gọi mirror lại bằng `replaceEditorSegment` (§Code Map spec 4.8:
   * "that mirror is not cosmetic — the confirm baseline is read from the loaded snapshot").
   * Khi `needs_confirmation`, đây là văn bản HIỆN CÓ trên đĩa (không đổi). */
  target_text: string
  /** Xuất xứ SAU lượt gọi. Khi `needs_confirmation`, đây là xuất xứ hiện có (không đổi). */
  translation_origin: string
  /** Status after the call: `'draft'` when new text was written, unchanged when held back. */
  status: 'draft' | 'confirmed'
  /**
   * 🔴 Lượt ghi bị GIỮ LẠI vì nó sắp xoá vĩnh viễn một bản nháp chưa từng được ký — cùng
   * khuôn [`RestoreOutcome.needs_confirmation`]. Khi `true`, không một byte nào được ghi;
   * chỗ gọi hỏi lại người dùng rồi gọi lại với `force = true`.
   */
  needs_confirmation: boolean
  /** Bản nháp sắp bị ghi đè. `Some` khi và chỉ khi `needs_confirmation`. */
  unsigned_draft: string | null
  /** `true` chỉ ở lượt ghi đã chuyển Chương từ Chưa bắt đầu sang Đang dịch. */
  chapter_started: boolean
}

/** Ba trạng thái, cùng khuôn `ConfirmSegmentResult`. */
export type PromoteAiTranslationResult = {
  outcome: PromoteAiTranslationOutcome | null
  error: IpcError | null
}

/**
 * Kiểm **lúc chạy** hình dạng
 * `PromoteAiTranslationOutcome`, cùng mức chặt mà [`isChapterSegments`] đã chấp nhận cho tệp
 * này.
 */
function isPromoteAiTranslationOutcome(value: unknown): value is PromoteAiTranslationOutcome {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<PromoteAiTranslationOutcome>
  return (
    typeof v.segment_id === 'number' &&
    typeof v.target_text === 'string' &&
    typeof v.translation_origin === 'string' &&
    (v.status === 'draft' || v.status === 'confirmed') &&
    typeof v.needs_confirmation === 'boolean' &&
    (typeof v.unsigned_draft === 'string' || v.unsigned_draft === null) &&
    typeof v.chapter_started === 'boolean'
  )
}

/**
 * Tên command trên dây — Story 4.8 · FR72 · AD-47①/③. `segment_id`/`target_text`/`force` đi
 * dưới tên `segmentId`/`targetText`/`force`.
 */
const CMD_PROMOTE_AI_TRANSLATION = 'promote_ai_translation'

/** Tên command trên dây — Story 2.8, FR78 · AD-5. */
const CMD_MERGE_SEGMENTS = 'merge_segments'
/**
 * Tên command trên dây — Story 2.8.
 *
 * ⚠️ Đừng nhầm với `split_chapter_into_segments` ngay trên: cái kia chạy **bộ tách câu** trên
 * nguyên khối `chapter.source_text` **một lần lúc nhập** (AD-4); cái này tách **một segment
 * đã tồn tại** tại một chỗ người dùng chỉ đích danh, và nó cho segment cũ **về hưu** (AD-5).
 * Hai khái niệm khác nhau, và AD-4 cấm cái thứ nhất chạy lại lần thứ hai.
 */
const CMD_SPLIT_SEGMENT = 'split_segment'

/** Có cầu IPC của Tauri trong window này không — cùng khuôn `./chapter.ts::hasIpcBridge`. */
function hasIpcBridge(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

/** Lỗi hồi phòng khi Rust trượt bằng một thứ không phải `IpcError`. */
export const UNKNOWN_IPC_ERROR: IpcError = {
  code: 'ipc.unknown',
  message_key: 'err.unknown',
  params: {},
  retryable: false,
}

/**
 * Tách **một** Chương đã có trên đĩa thành các hàng `segment`.
 *
 * Không ném — cùng lý do `readOpenChapter` không ném: chỗ gọi hiển thị lỗi bằng `tError()`,
 * không bằng `try/catch` ở tầng UI.
 *
 * Rust từ chối khi Chương đã có segment (`segment.already_split`) hoặc `chapterId` không tồn
 * tại (`segment.chapter_not_found`). **Không** ghi đè im lặng — AD-4 đóng băng ranh giới
 * vĩnh viễn, nên một lượt ghi đè là một lượt cho về hưu mà không ai ký.
 */
export async function splitChapterIntoSegments(chapterId: number): Promise<SplitChapterResult> {
  try {
    const outcome = await invoke<unknown>(CMD_SPLIT_CHAPTER, { chapterId })
    if (!isSplitOutcome(outcome)) {
      console.error(
        `[segment] \`${CMD_SPLIT_CHAPTER}\` trả một SplitOutcome SAI HÌNH DẠNG: ${JSON.stringify(outcome)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }
    return { outcome, error: null }
  } catch (err) {
    if (isIpcError(err)) return { outcome: null, error: err }

    // 🔴 CÓ cầu IPC mà vẫn trượt bằng một thứ không phải `IpcError` ⇒ lỗi THẬT (command
    // chưa đăng ký, một panic phía Rust), KHÔNG phải "chạy ngoài Tauri".
    if (hasIpcBridge()) {
      console.error(
        `[segment] \`${CMD_SPLIT_CHAPTER}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }

    // Không có cầu IPC — `npm run dev` trong một trình duyệt thường. Không phải một lỗi
    // để hiện lên.
    console.info(`[segment] không gọi được \`${CMD_SPLIT_CHAPTER}\` — chạy ngoài Tauri? ${String(err)}`)
    return { outcome: null, error: null }
  }
}

/**
 * Nạp trọn bộ segment của Chương **đang mở** — Story 2.2, AC13.
 *
 * Không ném, cùng lý do `splitChapterIntoSegments` không ném.
 *
 * ⚠️ **Không tham số nào đi trên dây.** Lệnh tự phân giải Chương đang mở phía Rust; một
 * `chapter_id` ở đây sẽ bắt webview gọi `read_open_chapter` trước chỉ để lấy một số nguyên,
 * và lượt gọi đó kéo theo **nguyên khối** `source_text` của cả Chương. Biến thể nhận
 * `chapter_id` thuộc **Story 2.11** (chuyển Chương trong Workspace).
 *
 * ⚠️ Danh sách **rỗng** là một kết quả HỢP LỆ, không phải một lỗi: 25 Chương của Epic 1 chưa
 * ai bấm lệnh tách. Chỗ gọi phân biệt *"rỗng"* với *"lỗi"* bằng hai trường của kết quả này,
 * không bằng độ dài mảng.
 */
export async function readOpenChapterSegments(
  options: { prefill?: boolean } = {},
): Promise<ReadChapterSegmentsResult> {
  try {
    const loaded = await invoke<unknown>(CMD_READ_SEGMENTS, { prefill: options.prefill ?? true })
    if (!isChapterSegments(loaded)) {
      console.error(
        `[segment] \`${CMD_READ_SEGMENTS}\` trả một ChapterSegments SAI HÌNH DẠNG: ${JSON.stringify(loaded)}`,
      )
      return { loaded: null, error: UNKNOWN_IPC_ERROR }
    }
    return { loaded, error: null }
  } catch (err) {
    if (isIpcError(err)) return { loaded: null, error: err }

    // 🔴 Cùng ba nhánh và cùng lý do với `splitChapterIntoSegments` — xem chú thích ở đó.
    if (hasIpcBridge()) {
      console.error(
        `[segment] \`${CMD_READ_SEGMENTS}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`,
      )
      return { loaded: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(`[segment] không gọi được \`${CMD_READ_SEGMENTS}\` — chạy ngoài Tauri? ${String(err)}`)
    return { loaded: null, error: null }
  }
}

/**
 * Ghi bản dịch cho **một LÔ** segment của một Chương — đường **flush** của AD-35, Story 2.3.
 *
 * Không ném, cùng lý do `readOpenChapterSegments` không ném: chỗ gọi hiển thị lỗi bằng
 * `tError()`, không bằng `try/catch` ở tầng UI.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * 🔴 MỘT LƯỢT GỌI CHO CẢ LÔ — KHÔNG một lượt `invoke` mỗi câu (AC13)
 * ─────────────────────────────────────────────────────────────────────────────
 * Một nhịp flush 2 giây có thể mang **nhiều** segment đã đổi *(gõ xuyên qua ba câu trong 5
 * giây là chuyện thường)*. N lượt `invoke` cho N **giao dịch** trên writer **duy nhất, nối
 * tiếp** của AD-11, và `Store::write` phía Rust **chặn** — tức N lượt xếp hàng. Story 2.2 đo
 * trên đúng đường đó: riêng chi phí **parse** đáng 57–64 ms cho 9.850 hàng.
 *
 * ⚠️ Rust **từ chối TRỌN lô** nếu một `id` nào không thuộc `chapterId`
 * (`segment.unknown_ids`) — không ghi một phần. Chỗ gọi vì thế được phép coi kết quả là
 * *"tất cả hoặc không gì cả"*, và `editorFlush.onFlushed()` chỉ được gọi khi `outcome`
 * khác `null`.
 *
 * ⚠️ `invoke()` gửi tham số ở dạng **camelCase**: `chapter_id` phía Rust đi trên dây dưới tên
 * `chapterId`. Đây là chỗ duy nhất trong kho gõ cái tên đó cho lệnh này.
 */
export async function saveSegmentTargets(
  chapterId: number,
  edits: readonly SegmentTargetEdit[],
): Promise<SaveSegmentTargetsResult> {
  try {
    const outcome = await invoke<unknown>(CMD_SAVE_TARGETS, { chapterId, edits })
    if (!isSaveOutcome(outcome)) {
      console.error(
        `[segment] \`${CMD_SAVE_TARGETS}\` trả một SaveOutcome SAI HÌNH DẠNG: ${JSON.stringify(outcome)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }
    void noteChapterStarted(outcome)
    return { outcome, error: null }
  } catch (err) {
    if (isIpcError(err)) return { outcome: null, error: err }

    // 🔴 Cùng ba nhánh và cùng lý do với `splitChapterIntoSegments` — xem chú thích ở đó.
    if (hasIpcBridge()) {
      console.error(
        `[segment] \`${CMD_SAVE_TARGETS}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(`[segment] không gọi được \`${CMD_SAVE_TARGETS}\` — chạy ngoài Tauri? ${String(err)}`)
    return { outcome: null, error: null }
  }
}

/**
 * **THÊM Story 5.7 (AC4/AC6).** Ghi vị trí caret của một Chương xuống `chapter_position`.
 * Không ném, cùng lý do và cùng khuôn [`saveSegmentTargets`].
 *
 * 🔴 **Không mang bảo đảm AD-35** — một lỗi ở đây là một chẩn đoán cho tầng gọi
 * (`panels/positionFlush.ts`), KHÔNG một hộp thoại chặn người dùng (§I/O Matrix "Ghi vị
 * trí": *"Lỗi ghi ⇒ chẩn đoán, KHÔNG hộp thoại"*).
 */
export async function saveChapterPosition(
  chapterId: number,
  segmentId: number,
): Promise<SaveChapterPositionResult> {
  try {
    await invoke<void>(CMD_SAVE_CHAPTER_POSITION, { chapterId, segmentId })
    return { saved: true, error: null }
  } catch (err) {
    if (isIpcError(err)) return { saved: null, error: err }

    if (hasIpcBridge()) {
      console.error(
        `[segment] \`${CMD_SAVE_CHAPTER_POSITION}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`,
      )
      return { saved: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(
      `[segment] không gọi được \`${CMD_SAVE_CHAPTER_POSITION}\` — chạy ngoài Tauri? ${String(err)}`,
    )
    return { saved: null, error: null }
  }
}

/**
 * **Xác nhận một segment** — máy trạng thái AD-31, Story 2.5 · FR24.
 *
 * Không ném, cùng lý do `saveSegmentTargets` không ném: chỗ gọi hiển thị lỗi bằng
 * `tError()`, không bằng `try/catch` ở tầng UI.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * 🔴 CHỖ GỌI PHẢI FLUSH **XONG** TRƯỚC KHI GỌI HÀM NÀY — AD-35 vế (c)
 * ─────────────────────────────────────────────────────────────────────────────
 * Lệnh này chỉ đọc thứ **đã ở trên đĩa**; nó không biết gì về văn bản đang gõ trong webview.
 * Gọi nó trước khi lượt flush xong sẽ ký một văn bản **cũ hơn** thứ người dùng đang nhìn —
 * và `SegmentVersion` sinh ra mang đúng văn bản cũ đó, tức FR101 khôi phục về một thứ chưa
 * bao giờ tồn tại trên màn hình.
 *
 * ⚠️ **GIỚI HẠN THẬT, ghi ra thay vì để người sau tự phát hiện:** mệnh đề trên **không**
 * cưỡng chế được ở tầng Rust — xem doc-comment của `wire::confirm_segment`. Lưới duy nhất là
 * `tests/frontend/editorConfirmSegment.test.ts`, và nó canh **chỗ gọi trong
 * `src/commands/index.ts`**, không canh mọi chỗ gọi tương lai.
 * 🔵 *(Code review 2026-08-14: sửa đường dẫn — bản cũ trỏ vào
 * `tests/frontend/commands/confirmSegment.test.ts`, một tệp KHÔNG tồn tại, và nó bịa ra thư
 * mục con `commands/` mà cây test cố ý không dùng.)*
 *
 * ⚠️ `invoke()` gửi tham số ở dạng **camelCase**: `segment_id` phía Rust đi trên dây dưới tên
 * `segmentId`. Đây là chỗ duy nhất trong kho gõ cái tên đó.
 *
 * ⚠️ Bốn lối từ chối đều **phân biệt được** bằng `message_key` (AC14) — `err.segment.*`:
 * `not_found` · `retired` · `nothing_to_confirm`, cộng `err.work.none_open`. Chỗ gọi
 * **không** được đoán lại lý do từ chuỗi.
 */
export async function confirmSegment(
  segmentId: number,
): Promise<ConfirmSegmentResult> {
  try {
    const outcome = await invoke<unknown>(CMD_CONFIRM_SEGMENT, {
      segmentId,
    })
    if (!isConfirmOutcome(outcome)) {
      console.error(
        `[segment] \`${CMD_CONFIRM_SEGMENT}\` trả một ConfirmOutcome SAI HÌNH DẠNG: ${JSON.stringify(outcome)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }
    void noteChapterStarted(outcome)
    return { outcome, error: null }
  } catch (err) {
    if (isIpcError(err)) return { outcome: null, error: err }

    // 🔴 Cùng ba nhánh và cùng lý do với `splitChapterIntoSegments` — xem chú thích ở đó.
    if (hasIpcBridge()) {
      console.error(
        `[segment] \`${CMD_CONFIRM_SEGMENT}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(
      `[segment] không gọi được \`${CMD_CONFIRM_SEGMENT}\` — chạy ngoài Tauri? ${String(err)}`,
    )
    return { outcome: null, error: null }
  }
}

/**
 * **Cắt bỏ một câu khỏi bản dịch, hoặc bỏ cờ đó** — FR133, Story 2.5c · AC1 · AC4.
 *
 * Không ném, cùng lý do `confirmSegment` không ném: chỗ gọi hiển thị lỗi bằng `tError()`,
 * không bằng `try/catch` ở tầng UI.
 *
 * ⚠️ `invoke()` gửi tham số ở dạng **camelCase**: `segment_id` phía Rust đi trên dây dưới tên
 * `segmentId`. `omitted` là một từ đơn nên hai dạng trùng nhau — đừng đọc sự trùng đó thành
 * *"dây không đổi hoa thường"*.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * 🔴 KHÔNG PHẢI FLUSH TRƯỚC, khác hẳn `confirmSegment` ngay trên
 * ─────────────────────────────────────────────────────────────────────────────
 * `confirmSegment` **ký** văn bản đang có trên đĩa, nên gọi nó trước lúc flush xong sẽ ký
 * một bản cũ. Lệnh này không đọc `target_text` một chữ nào — nó đổi **đúng một cột boolean**
 * và **không chạm** `target_text` lẫn `updated_at`. ⇒ Một lượt gõ đang chờ flush vẫn bay
 * bình thường sau đó và ghi đè đúng chỗ của nó.
 *
 * ⚠️ Ba lối từ chối đều **phân biệt được** bằng `message_key`: `err.segment.not_found` ·
 * `err.segment.retired` · `err.work.none_open`. Chỗ gọi **không** được đoán lại lý do
 * từ chuỗi.
 */
export async function setSegmentOmitted(
  segmentId: number,
  omitted: boolean,
): Promise<SetSegmentOmittedResult> {
  try {
    const outcome = await invoke<unknown>(CMD_SET_SEGMENT_OMITTED, { segmentId, omitted })
    if (!isOmitOutcome(outcome)) {
      console.error(
        `[segment] \`${CMD_SET_SEGMENT_OMITTED}\` trả một OmitOutcome SAI HÌNH DẠNG: ${JSON.stringify(outcome)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }
    return { outcome, error: null }
  } catch (err) {
    if (isIpcError(err)) return { outcome: null, error: err }

    // 🔴 Cùng ba nhánh và cùng lý do với `splitChapterIntoSegments` — xem chú thích ở đó.
    if (hasIpcBridge()) {
      console.error(
        `[segment] \`${CMD_SET_SEGMENT_OMITTED}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(
      `[segment] không gọi được \`${CMD_SET_SEGMENT_OMITTED}\` — chạy ngoài Tauri? ${String(err)}`,
    )
    return { outcome: null, error: null }
  }
}

/**
 * Đặt **cờ kết đoạn của bản dịch** cho một câu — Story 2.5d · FR134 · AD-46.
 *
 * 🔴 **KHÔNG BAO GIỜ NÉM.** Một `invoke`, một `try/catch`, trả hình dạng **ba trạng thái** —
 * cùng luật với mọi adapter ở `src/config/*.ts`.
 *
 * ⚠️ `invoke()` gửi tham số dạng **camelCase** (`segmentId`, `endsParagraph`) dù hàm Rust
 * nhận `snake_case`; chiều **trả về** thì giữ `snake_case`. Hai chiều khác nhau, và đây là
 * chỗ dễ sai nhất trên dây.
 *
 * ⚠️ Ba lối từ chối đều **phân biệt được** bằng `message_key`: `err.segment.not_found` ·
 * `err.segment.retired` · `err.work.none_open`. Chỗ gọi **không** được đoán lại lý do
 * từ chuỗi.
 */
export async function setSegmentParagraphEnd(
  segmentId: number,
  endsParagraph: boolean,
): Promise<SetSegmentParagraphEndResult> {
  try {
    const outcome = await invoke<unknown>(CMD_SET_SEGMENT_PARAGRAPH_END, {
      segmentId,
      endsParagraph,
    })
    if (!isParagraphEndOutcome(outcome)) {
      console.error(
        `[segment] \`${CMD_SET_SEGMENT_PARAGRAPH_END}\` trả một ParagraphEndOutcome SAI HÌNH DẠNG: ${JSON.stringify(outcome)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }
    return { outcome, error: null }
  } catch (err) {
    if (isIpcError(err)) return { outcome: null, error: err }

    // 🔴 Cùng ba nhánh và cùng lý do với `setSegmentOmitted` — xem chú thích ở đó.
    if (hasIpcBridge()) {
      console.error(
        `[segment] \`${CMD_SET_SEGMENT_PARAGRAPH_END}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(
      `[segment] không gọi được \`${CMD_SET_SEGMENT_PARAGRAPH_END}\` — chạy ngoài Tauri? ${String(err)}`,
    )
    return { outcome: null, error: null }
  }
}

/**
 * Đọc **lịch sử phiên bản** của một câu, mới nhất trước — Story 2.6 · FR101 · AC1 · AC3 · AC4.
 *
 * 🔴 **KHÔNG BAO GIỜ NÉM.** Một `invoke`, một `try/catch`, trả hình dạng **ba trạng thái** —
 * cùng luật với mọi adapter ở `src/config/*.ts`.
 *
 * ⚠️ `invoke()` gửi tham số dạng **camelCase** (`segmentId`) dù hàm Rust nhận `snake_case`;
 * chiều **trả về** thì giữ `snake_case`. Hai chiều khác nhau, và đây là chỗ dễ sai nhất trên dây.
 *
 * 🔴 **Một mảng RỖNG và một `null` nói hai chuyện khác nhau, đừng gộp:**
 * - `{ history: { …, versions: [] }, error: null }` — segment có thật, **chưa từng được xác nhận**. Đây là
 *   trạng thái rỗng của AC3, và bề mặt phải **nói ra cơ chế** *(lịch sử sinh ra khi xác nhận,
 *   không phải khi gõ)*.
 * - `{ history: null, error: <IpcError> }` — một phép từ chối phân biệt được.
 * - `{ history: null, error: null }` — **không có cầu IPC** (`npm run dev` ngoài Tauri).
 *
 * ⚠️ Segment **đã về hưu** vẫn trả đủ lịch sử (AC4) — đường này **đọc**, và nó cố ý **không**
 * mang hàng rào `err.segment.retired` của ba lệnh ghi.
 */
export async function readSegmentHistory(segmentId: number): Promise<ReadSegmentHistoryResult> {
  try {
    const history = await invoke<SegmentHistory>(CMD_READ_SEGMENT_HISTORY, { segmentId })

    // 🔴 KIEM KIEU LUC CHAY, va no dong mot lop loi DA XAY RA THAT.
    //
    // Ban dau Story 2.5 them `status` vao kieu TypeScript nhung quen them vao struct Rust va
    // vao cau `SELECT`. Rust khong gui truong do ⇒ `segment.status` la `undefined` phia
    // webview ⇒ `isConfirmed` LUON `false` tren san pham that — va 74/74 test frontend van
    // xanh, vi fixture chep tay co san cot. Chi e2e bat duoc.
    //
    // Mot kieu TypeScript la mot LOI KHAI ve du lieu da di qua day, khong mot bao dam cua
    // trinh bien dich. Guard nay la cho duy nhat biet su that.
    //
    // ⚠️ No BIEN mot payload sai thanh mot trang thai PHAN BIET DUOC, khong phai mot dong log
    //    roi di tiep — mot guard chi ghi log la mot guard khong lam gi ca.
    if (!isSegmentHistory(history)) {
      console.error(
        `[segment] \`${CMD_READ_SEGMENT_HISTORY}\` tra ve mot hinh dang KHONG dung hop dong day — mot truong bi thieu hoac sai kieu`,
      )
      return { history: null, error: UNKNOWN_IPC_ERROR }
    }

    return { history, error: null }
  } catch (err) {
    if (isIpcError(err)) return { history: null, error: err }

    // 🔴 Cùng ba nhánh và cùng lý do với `setSegmentOmitted` — xem chú thích ở đó.
    if (hasIpcBridge()) {
      console.error(
        `[segment] \`${CMD_READ_SEGMENT_HISTORY}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`,
      )
      return { history: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(
      `[segment] không gọi được \`${CMD_READ_SEGMENT_HISTORY}\` — chạy ngoài Tauri? ${String(err)}`,
    )
    return { history: null, error: null }
  }
}

/**
 * **Khôi phục** văn bản đích của một câu về một phiên bản cũ — Story 2.6 · FR101 · AC2.
 *
 * 🔴 **KHÔNG BAO GIỜ NÉM.** Cùng khuôn ba trạng thái.
 *
 * ⚠️ Ba tham số đi dạng **camelCase** (`segmentId`, `versionId`, `force`); trường **trả về**
 * giữ `snake_case`.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * 🔴 HAI LƯỢT GỌI, VÀ LƯỢT ĐẦU CÓ THỂ **KHÔNG GHI GÌ**
 * ─────────────────────────────────────────────────────────────────────────────
 * Gọi lần đầu với `force = false`. Nếu kết quả về với `needs_confirmation = true` thì
 * **không một byte nào đã được ghi**, và `unsigned_draft` mang chính bản nháp sắp mất — hiện
 * nó ra, hỏi người dùng, rồi gọi lại với `force = true`.
 *
 * ⚠️ `needs_confirmation` **không** phải một lỗi: nó không đi qua `error`, và chỗ gọi đừng
 * định tuyến nó vào ô báo lỗi.
 *
 * 🔴 **Nghĩa vụ của chỗ gọi: FLUSH mọi ký tự đang chờ TRƯỚC lượt gọi này.** Chốt chống mất
 * bản nháp so trên **đĩa**, và bộ đệm gõ có thể còn giữ ký tự chưa xuống WAL (AD-35: idle 2 s,
 * trần cứng 5 s). Không flush trước ⇒ chốt so với một bản cũ hơn thứ người dùng đang nhìn, và
 * nó sẽ **không hỏi** ở đúng ca cần hỏi nhất.
 */
export async function restoreSegmentVersion(
  segmentId: number,
  versionId: number,
  force: boolean,
): Promise<RestoreSegmentVersionResult> {
  try {
    const outcome = await invoke<unknown>(CMD_RESTORE_SEGMENT_VERSION, {
      segmentId,
      versionId,
      force,
    })
    if (!isRestoreOutcome(outcome)) {
      console.error(
        `[segment] \`${CMD_RESTORE_SEGMENT_VERSION}\` trả một RestoreOutcome SAI HÌNH DẠNG: ${JSON.stringify(outcome)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }
    void noteChapterStarted(outcome)
    return { outcome, error: null }
  } catch (err) {
    if (isIpcError(err)) return { outcome: null, error: err }

    // 🔴 Cùng ba nhánh và cùng lý do với `setSegmentOmitted` — xem chú thích ở đó.
    if (hasIpcBridge()) {
      console.error(
        `[segment] \`${CMD_RESTORE_SEGMENT_VERSION}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(
      `[segment] không gọi được \`${CMD_RESTORE_SEGMENT_VERSION}\` — chạy ngoài Tauri? ${String(err)}`,
    )
    return { outcome: null, error: null }
  }
}

/**
 * **Đưa một kết quả AI vào Editor** — máy trạng thái AD-47①/③, Story 4.8 · FR72.
 *
 * Không ném, cùng lý do `confirmSegment` không ném: chỗ gọi hiển thị lỗi bằng `tError()`,
 * không bằng `try/catch` ở tầng UI.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * 🔴 KHÔNG PHẢI FLUSH TRƯỚC — lượt ghi này KHÔNG đọc bộ đệm gõ dở của Editor
 * ─────────────────────────────────────────────────────────────────────────────
 * Đây là một lượt ghi **non-user** (AD-47①): văn bản ghi xuống là văn bản AI vừa sinh, không
 * phải văn bản người dùng đang gõ. Khác `confirmSegment` (ký văn bản **trên đĩa**, phải flush
 * trước), lệnh này không có gì để chờ.
 *
 * ⚠️ `invoke()` gửi tham số ở dạng **camelCase**: `segment_id`/`target_text`/`force` phía Rust
 * đi trên dây dưới tên `segmentId`/`targetText`/`force`.
 *
 * ⚠️ **Nghĩa vụ của chỗ gọi:** mirror kết quả bằng `replaceEditorSegment` NGAY sau khi lượt này
 * thành công (`needs_confirmation = false`) — đó là nửa còn lại của AD-47①(a), không phải
 * việc của adapter này (cùng khuôn `restoreSegmentVersion`/`segmentHistoryState.ts::restoreVersion`).
 *
 * `sourceHash` (batch results only): Rust recomputes it from the current source and refuses with
 * `segment.source_changed` on a mismatch.
 * `siblingTexts` (one-segment run only): the text of every variant on screen; Rust skips the
 * overwrite question only when the stored text is byte-equal to one of them and still equals the baseline.
 * `force`: call with `false` first. `needs_confirmation = true` means nothing was written yet;
 * `unsigned_draft` carries the draft about to be lost — ask, then call again with `force = true`.
 */
export async function promoteAiTranslation(
  segmentId: number,
  targetText: string,
  force: boolean,
  sourceHash?: string,
  siblingTexts?: readonly string[],
): Promise<PromoteAiTranslationResult> {
  try {
    const outcome = await invoke<unknown>(CMD_PROMOTE_AI_TRANSLATION, {
      segmentId,
      targetText,
      force,
      sourceHash: sourceHash ?? null,
      siblingTexts: siblingTexts ?? null,
    })
    if (!isPromoteAiTranslationOutcome(outcome)) {
      console.error(
        `[segment] \`${CMD_PROMOTE_AI_TRANSLATION}\` trả một PromoteAiTranslationOutcome SAI HÌNH DẠNG: ${JSON.stringify(outcome)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }
    void noteChapterStarted(outcome)
    return { outcome, error: null }
  } catch (err) {
    if (isIpcError(err)) return { outcome: null, error: err }

    // 🔴 Cùng ba nhánh và cùng lý do với `setSegmentOmitted` — xem chú thích ở đó.
    if (hasIpcBridge()) {
      console.error(
        `[segment] \`${CMD_PROMOTE_AI_TRANSLATION}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(
      `[segment] không gọi được \`${CMD_PROMOTE_AI_TRANSLATION}\` — chạy ngoài Tauri? ${String(err)}`,
    )
    return { outcome: null, error: null }
  }
}

export type TmFuzzyTier = 'work' | 'global'
export type TmFuzzySide = 'mine' | 'others'
export type TmDiffKind = 'equal' | 'delete' | 'insert'
export type TmDiffSpan = { kind: TmDiffKind; text: string }

/** Matches `commands::segment::TmFuzzyMatch`, snake_case as on the wire (AD-51 diff included). */
export type TmFuzzyMatch = {
  tier: TmFuzzyTier
  unit_id: number
  percent: number
  source_text: string
  target_text: string
  diff: TmDiffSpan[]
  side: TmFuzzySide
  created_at: string
}

/** Matches `commands::segment::TmExactTarget`: one distinct target of an exact-source match. */
export type TmExactTarget = {
  tier: TmFuzzyTier
  unit_id: number
  target_text: string
  side: TmFuzzySide
  created_at: string
}

/** Matches `commands::segment::TmFuzzyMatches`; `exact` is non-empty only with 2+ distinct targets, then `matches` is empty. */
export type TmFuzzyMatches = {
  segment_id: number
  matches: TmFuzzyMatch[]
  exact: TmExactTarget[]
  /** Pairs left out because "only my pairs" is on; `0` when the switch is off. */
  hidden_count: number
}

export type TmFuzzyMatchesResult = { outcome: TmFuzzyMatches | null; error: IpcError | null }

function isTmDiffSpan(value: unknown): value is TmDiffSpan {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<TmDiffSpan>
  return (v.kind === 'equal' || v.kind === 'delete' || v.kind === 'insert') && typeof v.text === 'string'
}

function isTmFuzzyMatch(value: unknown): value is TmFuzzyMatch {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<TmFuzzyMatch>
  return (
    (v.tier === 'work' || v.tier === 'global') &&
    typeof v.unit_id === 'number' &&
    typeof v.percent === 'number' &&
    typeof v.source_text === 'string' &&
    typeof v.target_text === 'string' &&
    (v.side === 'mine' || v.side === 'others') &&
    typeof v.created_at === 'string' &&
    Array.isArray(v.diff) &&
    v.diff.every(isTmDiffSpan)
  )
}

function isTmExactTarget(value: unknown): value is TmExactTarget {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<TmExactTarget>
  return (
    (v.tier === 'work' || v.tier === 'global') &&
    typeof v.unit_id === 'number' &&
    typeof v.target_text === 'string' &&
    (v.side === 'mine' || v.side === 'others') &&
    typeof v.created_at === 'string'
  )
}

function isTmFuzzyMatches(value: unknown): value is TmFuzzyMatches {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<TmFuzzyMatches>
  return (
    typeof v.segment_id === 'number' &&
    Array.isArray(v.matches) &&
    v.matches.every(isTmFuzzyMatch) &&
    Array.isArray(v.exact) &&
    v.exact.every(isTmExactTarget) &&
    typeof v.hidden_count === 'number' &&
    Number.isInteger(v.hidden_count) &&
    v.hidden_count >= 0
  )
}

const CMD_TM_FUZZY_MATCHES = 'tm_fuzzy_matches'
const CMD_ACCEPT_TM_FUZZY = 'accept_tm_fuzzy'
const CMD_ACCEPT_TM_EXACT = 'accept_tm_exact'

function failureOf(err: unknown, command: string): IpcError | null {
  if (isIpcError(err)) return err
  if (hasIpcBridge()) {
    console.error(`[segment] \`${command}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`)
    return UNKNOWN_IPC_ERROR
  }
  console.info(`[segment] không gọi được \`${command}\` — chạy ngoài Tauri? ${String(err)}`)
  return null
}

/**
 * Fuzzy TM matches for one segment (Story 7.5). Never throws. `error === null` with
 * `outcome === null` means no IPC bridge.
 */
export async function tmFuzzyMatches(segmentId: number): Promise<TmFuzzyMatchesResult> {
  try {
    const outcome = await invoke<unknown>(CMD_TM_FUZZY_MATCHES, { segmentId })
    if (!isTmFuzzyMatches(outcome)) {
      console.error(
        `[segment] \`${CMD_TM_FUZZY_MATCHES}\` trả một TmFuzzyMatches SAI HÌNH DẠNG: ${JSON.stringify(outcome)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }
    return { outcome, error: null }
  } catch (err) {
    return { outcome: null, error: failureOf(err, CMD_TM_FUZZY_MATCHES) }
  }
}

/**
 * Accept one fuzzy pair, identified by tier and `tm_unit.id`. `expectedTarget` is the text the
 * strip showed; Rust refuses with `tm.pair_not_found` and writes nothing when the pair changed.
 * Same outcome and `force` / `needs_confirmation` contract as [`promoteAiTranslation`].
 */
export async function acceptTmFuzzy(
  segmentId: number,
  tier: TmFuzzyTier,
  unitId: number,
  expectedTarget: string,
  force: boolean,
): Promise<PromoteAiTranslationResult> {
  try {
    const outcome = await invoke<unknown>(CMD_ACCEPT_TM_FUZZY, { segmentId, tier, unitId, expectedTarget, force })
    if (!isPromoteAiTranslationOutcome(outcome)) {
      console.error(
        `[segment] \`${CMD_ACCEPT_TM_FUZZY}\` trả một PromoteAiTranslationOutcome SAI HÌNH DẠNG: ${JSON.stringify(outcome)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }
    void noteChapterStarted(outcome)
    return { outcome, error: null }
  } catch (err) {
    return { outcome: null, error: failureOf(err, CMD_ACCEPT_TM_FUZZY) }
  }
}

/**
 * Accept one exact-source target from the list, identified by tier and `tm_unit.id`. Writes the
 * pair's own origin. Same outcome and `force` / `needs_confirmation` contract as [`acceptTmFuzzy`].
 */
export async function acceptTmExact(
  segmentId: number,
  tier: TmFuzzyTier,
  unitId: number,
  expectedTarget: string,
  force: boolean,
): Promise<PromoteAiTranslationResult> {
  try {
    const outcome = await invoke<unknown>(CMD_ACCEPT_TM_EXACT, { segmentId, tier, unitId, expectedTarget, force })
    if (!isPromoteAiTranslationOutcome(outcome)) {
      console.error(
        `[segment] \`${CMD_ACCEPT_TM_EXACT}\` trả một PromoteAiTranslationOutcome SAI HÌNH DẠNG: ${JSON.stringify(outcome)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }
    void noteChapterStarted(outcome)
    return { outcome, error: null }
  } catch (err) {
    return { outcome: null, error: failureOf(err, CMD_ACCEPT_TM_EXACT) }
  }
}

/** Matches `commands::segment::TmConcordanceHit`, snake_case as on the wire. */
export type TmConcordanceHit = {
  tier: TmFuzzyTier
  unit_id: number
  source_text: string
  target_text: string
  side: TmFuzzySide
  created_at: string
  /** Code-point `[start, end)` ranges of the query inside `source_text`, ascending, non-overlapping. */
  source_spans: readonly (readonly [number, number])[]
}

/** Matches `commands::segment::TmConcordance`; `hits.length < total` when capped. */
export type TmConcordance = {
  query: string
  tm_empty: boolean
  total: number
  hits: TmConcordanceHit[]
}

export type TmConcordanceResult = { outcome: TmConcordance | null; error: IpcError | null }

function isTmConcordanceHit(value: unknown): value is TmConcordanceHit {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<TmConcordanceHit>
  return (
    (v.tier === 'work' || v.tier === 'global') &&
    typeof v.unit_id === 'number' &&
    typeof v.source_text === 'string' &&
    typeof v.target_text === 'string' &&
    (v.side === 'mine' || v.side === 'others') &&
    typeof v.created_at === 'string'
  )
}

function isTmConcordance(value: unknown): value is TmConcordance {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<TmConcordance>
  return (
    typeof v.query === 'string' &&
    typeof v.tm_empty === 'boolean' &&
    typeof v.total === 'number' &&
    Array.isArray(v.hits) &&
    v.hits.every(isTmConcordanceHit)
  )
}

const CMD_TM_CONCORDANCE = 'tm_concordance'

/** Never throws; `error === null` with `outcome === null` means no IPC bridge. */
export async function tmConcordance(query: string): Promise<TmConcordanceResult> {
  try {
    const outcome = await invoke<unknown>(CMD_TM_CONCORDANCE, { query })
    if (!isTmConcordance(outcome)) {
      console.error(
        `[segment] \`${CMD_TM_CONCORDANCE}\` trả một TmConcordance SAI HÌNH DẠNG: ${JSON.stringify(outcome)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }
    return { outcome, error: null }
  } catch (err) {
    return { outcome: null, error: failureOf(err, CMD_TM_CONCORDANCE) }
  }
}

/**
 * Hình dạng `RegroupOutcome` phía Rust — **`snake_case`, đúng như trên dây**. Story 2.8.
 *
 * 🔴 **`new_segments` mang hàng ĐẦY ĐỦ, và đó là chữ ký #4(a) của Ice** *(2026-08-17)*, không
 * một lượt trả về hào phóng. AD-47 ① đòi mỗi lượt ghi không-phải-người-dùng đặt lại **mốc so
 * sánh** của segment về đúng văn bản vừa ghi — và mốc **không sống trên đĩa**: Quyết định
 * #2(b) của Story 2.7 đặt nó ở webview, trong mảng `segments` (`editorPanelState.ts:34`).
 * Segment mới mang một `id` **chưa từng có** trong mảng đó ⇒ cách duy nhất đặt được mốc mà
 * không dựng một nguồn sự thật thứ hai là chèn nguyên hàng vào mảng.
 *
 * 🔴 **`retired` mang HÀNG ĐẦY ĐỦ, không một danh sách `id`.** Chữ ký #6(b) giữ hàng về hưu
 * **ở lại trong lưới** với vạch `ornament`, và vị từ vẽ vạch đó là `retiredAt !== null`
 * (`editorSegments.ts:162`). Với một danh sách `id` trần, chỗ này chỉ còn cách **bịa** một
 * mốc thời gian để vạch hiện lên — một giá trị dựng ở frontend cho một cột của đĩa, đúng thứ
 * AD-1 cấm.
 *
 * ⚠️ Và nó cũng không suy được theo chiều kia: *"những id không có trong `new_segments`"*
 * đúng cho gộp và **sai cho tách** *(một id cũ, hai id mới)*.
 */
export type RegroupOutcome = {
  /** Những segment vừa **về hưu** (AD-5), hàng đầy đủ. Gộp: hai. Tách: một. */
  retired: ChapterSegment[]
  /** Những hàng vừa **tạo mới**, đã ở hình dạng dây. Gộp: một. Tách: hai. */
  new_segments: ChapterSegment[]
}

/**
 * Kiểm **lúc chạy** hình dạng `RegroupOutcome`,
 * cùng mức chặt [`isSegmentHistory`]: mỗi hàng của cả hai mảng đi qua
 * [`isChapterSegmentRow`], không chỉ `Array.isArray` trần.
 */
function isRegroupOutcome(value: unknown): value is RegroupOutcome {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<RegroupOutcome>
  return (
    Array.isArray(v.retired) &&
    v.retired.every(isChapterSegmentRow) &&
    Array.isArray(v.new_segments) &&
    v.new_segments.every(isChapterSegmentRow)
  )
}

/** Ba trạng thái, cùng khuôn mọi adapter của tệp này. */
export type RegroupResult = {
  outcome: RegroupOutcome | null
  error: IpcError | null
}

/**
 * **Gộp một segment với segment liền trên nó** — Story 2.8, AC1.
 *
 * ⚠️ `segmentId` là **camelCase trên dây** dù Rust nhận `segment_id`; trường **trả về** thì
 * giữ `snake_case`. Hai chiều khác nhau, và tệp này là chỗ duy nhất gõ cả hai cái tên.
 *
 * ⚠️ **Nghĩa vụ của nơi gọi:** flush mọi ký tự đang chờ **trước** lượt gọi này. Bản dịch đi
 * vào hàng mới đọc từ **đĩa**, và `editorEditedText` có thể còn giữ ký tự chưa xuống WAL
 * (AD-35). Cùng nghĩa vụ mà `restoreSegmentVersion` đã mang.
 *
 * `mergeSegments` kiểm hình dạng lúc chạy qua [`isRegroupOutcome`] — mỗi hàng của cả `retired`
 * lẫn `new_segments` đi qua [`isChapterSegmentRow`], cùng mức chặt [`isSegmentHistory`]:
 * trường có mặt, đúng kiểu. Không đào sâu hơn *(giá trị hợp lệ theo NGHĨA nghiệp vụ vẫn là
 * việc của Rust, AD-1)*.
 */
export async function mergeSegments(segmentId: number): Promise<RegroupResult> {
  try {
    const outcome = await invoke<unknown>(CMD_MERGE_SEGMENTS, { segmentId })
    if (!isRegroupOutcome(outcome)) {
      console.error(
        `[segment] \`${CMD_MERGE_SEGMENTS}\` trả một RegroupOutcome SAI HÌNH DẠNG: ${JSON.stringify(outcome)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }
    return { outcome, error: null }
  } catch (err) {
    if (isIpcError(err)) return { outcome: null, error: err }

    // 🔴 Cùng ba nhánh và cùng lý do với `setSegmentOmitted` — xem chú thích ở đó.
    if (hasIpcBridge()) {
      console.error(
        `[segment] \`${CMD_MERGE_SEGMENTS}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(
      `[segment] không gọi được \`${CMD_MERGE_SEGMENTS}\` — chạy ngoài Tauri? ${String(err)}`,
    )
    return { outcome: null, error: null }
  }
}

/**
 * **Tách một segment tại `cuts`** — Story 2.8, AC2 · AC7.
 *
 * Mỗi phần tử của `cuts` đếm **ký tự Unicode** của `source_text`, không byte. `n` chỗ cắt cho
 * `n + 1` mảnh trong **một** lượt ghi. Tầng Rust chịu được một số bất kỳ và từ chối tường
 * minh khi một chỗ cắt để lại một mảnh rỗng *(kể cả ca hai chỗ cắt trùng nhau)*.
 *
 * 🔵 **2026-08-17 — `cut: number` thành `cuts: number[]`**, chữ ký của Ice cho AC7 vế *"nhiều
 * mảnh"* sau code review.
 * 🔴 Đây là một lượt **đổi hình dạng dây**: test Rust và vitest dựng fixture chép tay luôn có
 * sẵn trường, nên **e2e là lưới duy nhất** cho vế này.
 *
 * ⚠️ Tên tham số trên dây là **`cuts`** (camelCase — `invoke` gửi camelCase dù hàm Rust nhận
 * `snake_case`); trường của `RegroupOutcome` **trả về** thì giữ `snake_case`.
 *
 * ⚠️ Cùng nghĩa vụ flush và cùng guard lúc chạy như [`mergeSegments`].
 */
export async function splitSegment(
  segmentId: number,
  cuts: readonly number[],
): Promise<RegroupResult> {
  try {
    const outcome = await invoke<unknown>(CMD_SPLIT_SEGMENT, { segmentId, cuts })
    if (!isRegroupOutcome(outcome)) {
      console.error(
        `[segment] \`${CMD_SPLIT_SEGMENT}\` trả một RegroupOutcome SAI HÌNH DẠNG: ${JSON.stringify(outcome)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }
    return { outcome, error: null }
  } catch (err) {
    if (isIpcError(err)) return { outcome: null, error: err }

    // 🔴 Cùng ba nhánh và cùng lý do với `setSegmentOmitted` — xem chú thích ở đó.
    if (hasIpcBridge()) {
      console.error(
        `[segment] \`${CMD_SPLIT_SEGMENT}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`,
      )
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(
      `[segment] không gọi được \`${CMD_SPLIT_SEGMENT}\` — chạy ngoài Tauri? ${String(err)}`,
    )
    return { outcome: null, error: null }
  }
}
