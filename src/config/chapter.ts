/**
 * Adapter IPC phía webview cho việc đọc Chương **đang mở** — Story 1.16, AC8.
 *
 * Cùng khuôn `./project.ts`: một lời gọi `invoke`, một `try/catch`, không quy tắc
 * nghiệp vụ nào ở đây — quy tắc sống ở Rust (`commands/chapter.rs`).
 *
 * ⚠️ `invoke()` mặc định gửi tham số ở dạng **camelCase**; hàm này không nhận tham số
 * nào nên điều đó không áp dụng ở đây, nhưng vẫn ghi ra để chỗ gọi sau (nếu Epic 2 thêm
 * tham số chọn Chương) không quên.
 */
import { invoke } from '@tauri-apps/api/core'
import type { IpcError } from '../i18n'

/**
 * Hình dạng `OpenChapter` phía Rust — **`snake_case`, đúng như trên dây**.
 *
 * ⚠️ `commands/chapter.rs::OpenChapter` cố ý KHÔNG đặt `#[serde(rename_all = "camelCase")]`
 * — cùng luật với `WorkMeta`/`CreatedWork` ở `./project.ts`.
 */
export type OpenChapter = {
  chapter_id: number
  source_text: string
  /** `"zh"` hoặc `"en"` — trường bất biến của Tác phẩm (AD-18), không đoán từ nội dung. */
  source_lang: string
}

/** Ba trạng thái, cùng khuôn `CreateWorkResult`/`BootstrapResult` — xem doc-comment ở đó. */
export type ReadOpenChapterResult = {
  chapter: OpenChapter | null
  error: IpcError | null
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

/** Tên command trên dây. Khớp `src-tauri/src/commands/chapter.rs` (module `wire`). */
const CMD_READ_OPEN_CHAPTER = 'read_open_chapter'

/**
 * 🔵 **THÊM 2026-08-18 (Story 2.11 · FR26).** Khớp `commands/chapter.rs::wire`.
 */
const CMD_OPEN_ADJACENT_CHAPTER = 'open_adjacent_chapter'

/**
 * Hướng của một lượt chuyển Chương — **hai giá trị, đúng như trên dây**.
 *
 * ⚠️ Khớp `commands/chapter.rs::ChapterDirection`, nơi mỗi biến thể mang một
 * `#[serde(rename = …)]` tường minh. Đổi một chuỗi ở đây mà quên nửa Rust là một lượt IPC
 * trượt lúc chạy mà `vue-tsc` **không** thấy — hai nửa của một hợp đồng dây.
 */
export type ChapterDirection = 'next' | 'prev'

/**
 * Kết cục một lượt chuyển Chương — **ba giá trị, phân biệt được**.
 *
 * 🔴 `'at-first'`/`'at-last'` **không** phải lỗi và **không** phải `null`: chúng là hai câu
 * khác nhau trên màn hình (AC4 đòi *"báo rõ đã ở biên"*), và webview **không** được suy
 * chúng ra từ hướng nó vừa gửi — suy ra là dựng một nguồn sự thật thứ hai.
 */
export type ChapterSwitchOutcome = 'moved' | 'at-first' | 'at-last'

/**
 * Hình dạng `ChapterSwitch` phía Rust — `snake_case` trên dây, không `camelCase`.
 */
export type ChapterSwitch = {
  outcome: ChapterSwitchOutcome
  /** `OpenChapter` mới — **`null` khi và chỉ khi** `outcome !== 'moved'`. */
  chapter: OpenChapter | null
}

/** Ba trạng thái, cùng khuôn [`ReadOpenChapterResult`]. */
export type OpenAdjacentChapterResult = {
  switched: ChapterSwitch | null
  error: IpcError | null
}

/** Tên command trên dây — Story 5.7, AC2/AC3. Khớp `commands/chapter.rs::wire`. */
const CMD_LIST_CHAPTERS = 'list_chapters'
const CMD_OPEN_CHAPTER = 'open_chapter'

/**
 * Hình dạng `ChapterRow` phía Rust — **`snake_case`, đúng như trên dây**, Story 5.7 AC2.
 *
 * ⚠️ KHÔNG `source_text` — Chương lớn nhất có thật là 48.640 ký tự; danh sách chỉ mang dữ
 * kiện cho một hàng lưới, không nội dung.
 */
export type ChapterRow = {
  chapter_id: number
  ord: number
  /** `null` ⇒ Chương chưa đặt tên — webview dựng nhãn từ `ord`. */
  title: string | null
  status: string
  segment_count: number
  /** Live, not omitted, non-blank target (the export-scope definition). */
  translated_count: number
  /** Live, not omitted, `status <> 'confirmed'`. */
  unconfirmed_count: number
  /** Live, not omitted: the denominator of translated / total. `segment_count` still counts omitted. */
  in_translation_count: number
  /** Live sentences still marked unlinked by a bilingual "Nhập luôn" import. */
  unlinked_count: number
  /** ISO-8601 UTC. */
  updated_at: string
  /**
   * **THÊM (Story 6.15, FR128/AD-43)** — bốn cột xuất xứ `chapter.origin_*`. `null` ⇔
   * "không tìm thấy" (chưa ai tìm/nhập) — MỘT nhãn duy nhất cho mọi Chương, kể cả Chương
   * nhập từ tệp/dán tay nơi hệ thống chưa từng tìm (Ice chốt 2026-09-10).
   */
  origin_author: string | null
  origin_site_name: string | null
  origin_url: string | null
  origin_published_at: string | null
}

/** Ba trạng thái, cùng khuôn [`ReadOpenChapterResult`]. */
export type ListChaptersResult = {
  chapters: ChapterRow[] | null
  error: IpcError | null
}

/** Ba trạng thái, cùng khuôn [`ReadOpenChapterResult`]. */
export type OpenChapterResult = {
  chapter: OpenChapter | null
  error: IpcError | null
}

/**
 * Vị từ kiểm kiểu **lúc chạy** cho một hàng `ChapterRow` — `IpcError` phía TS là một lời
 * khai về dữ liệu đã qua dây, không phải bảo đảm của trình biên dịch (`src/AGENTS.md`).
 */
function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string'
}

function isChapterRow(value: unknown): value is ChapterRow {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<ChapterRow>
  return (
    typeof v.chapter_id === 'number' &&
    typeof v.ord === 'number' &&
    (v.title === null || typeof v.title === 'string') &&
    typeof v.status === 'string' &&
    typeof v.segment_count === 'number' &&
    typeof v.translated_count === 'number' &&
    typeof v.unconfirmed_count === 'number' &&
    typeof v.in_translation_count === 'number' &&
    typeof v.unlinked_count === 'number' &&
    typeof v.updated_at === 'string' &&
    isNullableString(v.origin_author) &&
    isNullableString(v.origin_site_name) &&
    isNullableString(v.origin_url) &&
    isNullableString(v.origin_published_at)
  )
}

function isChapterRowArray(value: unknown): value is ChapterRow[] {
  return Array.isArray(value) && value.every(isChapterRow)
}

/**
 * Có cầu IPC của Tauri trong window này không — cùng khuôn `./project.ts::hasIpcBridge`.
 */
function hasIpcBridge(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

/** Lỗi hồi phòng khi Rust trượt bằng một thứ không phải `IpcError`. */
const UNKNOWN_IPC_ERROR: IpcError = {
  code: 'ipc.unknown',
  message_key: 'err.unknown',
  params: {},
  retryable: false,
}

/**
 * Đọc Chương đang mở. Không ném — cùng lý do `callCreateWork` không ném
 * (`./project.ts`): chỗ gọi hiển thị lỗi bằng `tError()`, không bằng `try/catch` ở
 * tầng UI.
 */
export async function readOpenChapter(): Promise<ReadOpenChapterResult> {
  try {
    const chapter = await invoke<OpenChapter>(CMD_READ_OPEN_CHAPTER)
    return { chapter, error: null }
  } catch (err) {
    if (isIpcError(err)) return { chapter: null, error: err }

    // 🔴 CÓ cầu IPC mà vẫn trượt bằng một thứ không phải `IpcError` ⇒ lỗi THẬT (command
    // chưa đăng ký, một panic phía Rust), KHÔNG phải "chạy ngoài Tauri" — cùng bài học
    // đã ghi ở `./project.ts::callCreateWork`.
    if (hasIpcBridge()) {
      console.error(
        `[chapter] \`${CMD_READ_OPEN_CHAPTER}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`,
      )
      return { chapter: null, error: UNKNOWN_IPC_ERROR }
    }

    // Không có cầu IPC — `npm run dev` trong một trình duyệt thường. Không phải một
    // lỗi để hiện lên.
    console.info(`[chapter] không gọi được \`${CMD_READ_OPEN_CHAPTER}\` — chạy ngoài Tauri? ${String(err)}`)
    return { chapter: null, error: null }
  }
}

/**
 * Mở Chương **kề** theo một hướng. Story 2.11 · FR26 · AC1 · AC2 · AC4.
 *
 * Không ném — cùng lý do và cùng khuôn [`readOpenChapter`].
 *
 * ⚠️ `invoke()` gửi tham số dạng **camelCase**; `direction` là một từ đơn nên hai chiều
 * trùng nhau ở đây. Ghi ra vì đây là chỗ dễ sai nhất trên dây, không vì nó đang sai.
 *
 * 🔴 **KHÔNG một quy tắc nghiệp vụ nào ở đây.** *"Chương kề là chương nào"* sống trọn ở
 * `commands/chapter.rs::open_adjacent_chapter` *(so sánh bộ đôi `(ord, id)`)* — chữ ký #3
 * đường (a), Ice ký 2026-08-18. Hàm này chỉ chở một chuỗi hướng đi và một kết quả về.
 */
export async function openAdjacentChapter(
  direction: ChapterDirection,
): Promise<OpenAdjacentChapterResult> {
  try {
    const switched = await invoke<ChapterSwitch>(CMD_OPEN_ADJACENT_CHAPTER, { direction })
    return { switched, error: null }
  } catch (err) {
    if (isIpcError(err)) return { switched: null, error: err }

    if (hasIpcBridge()) {
      console.error(
        `[chapter] \`${CMD_OPEN_ADJACENT_CHAPTER}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`,
      )
      return { switched: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(
      `[chapter] không gọi được \`${CMD_OPEN_ADJACENT_CHAPTER}\` — chạy ngoài Tauri? ${String(err)}`,
    )
    return { switched: null, error: null }
  }
}

/**
 * Liệt kê Chương của Tác phẩm đang mở. Story 5.7, AC2. Không ném — cùng lý do và cùng
 * khuôn [`readOpenChapter`].
 */
export async function listChapters(): Promise<ListChaptersResult> {
  try {
    const raw = await invoke<unknown>(CMD_LIST_CHAPTERS)
    if (!isChapterRowArray(raw)) {
      console.error(`[chapter] \`${CMD_LIST_CHAPTERS}\` trả một hình dạng không phải ChapterRow[]: ${String(raw)}`)
      return { chapters: null, error: UNKNOWN_IPC_ERROR }
    }
    return { chapters: raw, error: null }
  } catch (err) {
    if (isIpcError(err)) return { chapters: null, error: err }

    if (hasIpcBridge()) {
      console.error(`[chapter] \`${CMD_LIST_CHAPTERS}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`)
      return { chapters: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(`[chapter] không gọi được \`${CMD_LIST_CHAPTERS}\` — chạy ngoài Tauri? ${String(err)}`)
    return { chapters: null, error: null }
  }
}

/**
 * Mở một Chương **đích danh**. Story 5.7, AC3. Không ném — cùng lý do và cùng khuôn
 * [`readOpenChapter`].
 *
 * ⚠️ `invoke()` gửi tham số dạng **camelCase**: `chapterId`, không `chapter_id`.
 */
export async function openChapter(chapterId: number): Promise<OpenChapterResult> {
  try {
    const chapter = await invoke<OpenChapter>(CMD_OPEN_CHAPTER, { chapterId })
    return { chapter, error: null }
  } catch (err) {
    if (isIpcError(err)) return { chapter: null, error: err }

    if (hasIpcBridge()) {
      console.error(`[chapter] \`${CMD_OPEN_CHAPTER}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`)
      return { chapter: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(`[chapter] không gọi được \`${CMD_OPEN_CHAPTER}\` — chạy ngoài Tauri? ${String(err)}`)
    return { chapter: null, error: null }
  }
}

// ═════════════════════════════════════════════════════════════════════════════════
// 🔴 STORY 5.8 — BỐN ADAPTER TỔ CHỨC LẠI CHƯƠNG (FR15, AD-32)
// ═════════════════════════════════════════════════════════════════════════════════
// Cùng khuôn ba trạng thái ở trên: một `invoke`, một `try/catch`, không ném. Tham số gửi đi
// dạng camelCase (`chapterId`, `segmentId`, `title`); trường trả về giữ `snake_case`.

/** Tên command trên dây — Story 5.8. Khớp `commands/chapter.rs::wire`. */
const CMD_RENAME_CHAPTER = 'rename_chapter'
const CMD_MOVE_CHAPTER = 'move_chapter'
const CMD_SPLIT_CHAPTER_AT_SEGMENT = 'split_chapter_at_segment'
const CMD_MERGE_CHAPTERS = 'merge_chapters'

/** Ba trạng thái cho [`renameChapter`] — giá trị là `ChapterRow[]` đã dựng lại, không phải
 * `true` trần: Rust trả danh sách MỚI để chỗ gọi không phải đoán (Task 6 của story). */
export type RenameChapterResult = {
  chapters: ChapterRow[] | null
  error: IpcError | null
}

/**
 * **Đổi tên một Chương.** Story 5.8. Không ném — cùng lý do và cùng khuôn [`readOpenChapter`].
 *
 * ⚠️ `invoke()` gửi tham số dạng camelCase: `chapterId`, không `chapter_id`. `title` là một
 * từ đơn nên hai chiều trùng nhau ở đó.
 */
export async function renameChapter(chapterId: number, title: string): Promise<RenameChapterResult> {
  try {
    const raw = await invoke<unknown>(CMD_RENAME_CHAPTER, { chapterId, title })
    if (!isChapterRowArray(raw)) {
      console.error(`[chapter] \`${CMD_RENAME_CHAPTER}\` trả một hình dạng không phải ChapterRow[]: ${String(raw)}`)
      return { chapters: null, error: UNKNOWN_IPC_ERROR }
    }
    return { chapters: raw, error: null }
  } catch (err) {
    if (isIpcError(err)) return { chapters: null, error: err }

    if (hasIpcBridge()) {
      console.error(`[chapter] \`${CMD_RENAME_CHAPTER}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`)
      return { chapters: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(`[chapter] không gọi được \`${CMD_RENAME_CHAPTER}\` — chạy ngoài Tauri? ${String(err)}`)
    return { chapters: null, error: null }
  }
}

/** Ba trạng thái cho [`moveChapter`]/[`splitChapterAtSegment`] —
 * cùng khuôn `SaveChapterPositionResult` (`config/segment.ts`): lệnh chỉ ghi, không trả dữ
 * liệu, nên giá trị thành công là `true | null`. */
export type ChapterOrganiseResult = {
  ok: true | null
  error: IpcError | null
}

/**
 * **Dời một Chương lên/xuống** — hoán vị `ord` với hàng liền kề. Story 5.8. Không ném.
 *
 * ⚠️ `invoke()` gửi tham số dạng camelCase: `chapterId`, `direction`.
 */
export async function moveChapter(chapterId: number, direction: ChapterDirection): Promise<ChapterOrganiseResult> {
  try {
    await invoke<void>(CMD_MOVE_CHAPTER, { chapterId, direction })
    return { ok: true, error: null }
  } catch (err) {
    if (isIpcError(err)) return { ok: null, error: err }

    if (hasIpcBridge()) {
      console.error(`[chapter] \`${CMD_MOVE_CHAPTER}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`)
      return { ok: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(`[chapter] không gọi được \`${CMD_MOVE_CHAPTER}\` — chạy ngoài Tauri? ${String(err)}`)
    return { ok: null, error: null }
  }
}

/** Ba trạng thái cho [`mergeChapters`] — Rust trả danh sách đã dựng lại của cả Tác phẩm. */
export type MergeChaptersResult = {
  chapters: ChapterRow[] | null
  error: IpcError | null
}

/**
 * **Gộp nhiều Chương liền nhau thành một** — một giao dịch phía Rust. Không ném.
 *
 * ⚠️ `invoke()` gửi tham số dạng camelCase: `chapterIds`.
 */
export async function mergeChapters(chapterIds: number[]): Promise<MergeChaptersResult> {
  try {
    const raw = await invoke<unknown>(CMD_MERGE_CHAPTERS, { chapterIds })
    if (!isChapterRowArray(raw)) {
      console.error(`[chapter] \`${CMD_MERGE_CHAPTERS}\` trả một hình dạng không phải ChapterRow[]: ${String(raw)}`)
      return { chapters: null, error: UNKNOWN_IPC_ERROR }
    }
    return { chapters: raw, error: null }
  } catch (err) {
    if (isIpcError(err)) return { chapters: null, error: err }

    if (hasIpcBridge()) {
      console.error(`[chapter] \`${CMD_MERGE_CHAPTERS}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`)
      return { chapters: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(`[chapter] không gọi được \`${CMD_MERGE_CHAPTERS}\` — chạy ngoài Tauri? ${String(err)}`)
    return { chapters: null, error: null }
  }
}

const CMD_DELETE_CHAPTER = 'delete_chapter'
const CMD_DELETE_CHAPTER_PREVIEW = 'delete_chapter_preview'

export type DeleteDisposition = 'hard' | 'soft'

/** Wire shape of `delete_chapter_preview`: the path Rust will take, from the test `delete_chapter` runs. */
export type ChapterDeletePreview = {
  disposition: DeleteDisposition
  removes_work: boolean
}

/** Wire shape of `delete_chapter`. */
export type ChapterDeleted = {
  disposition: DeleteDisposition
  work_removed: boolean
  open_chapter_id: number | null
  chapters: ChapterRow[]
}

export type ChapterDeletePreviewResult = {
  preview: ChapterDeletePreview | null
  error: IpcError | null
}

export type DeleteChapterResult = {
  deleted: ChapterDeleted | null
  error: IpcError | null
}

function isDisposition(value: unknown): value is DeleteDisposition {
  return value === 'hard' || value === 'soft'
}

function isChapterDeletePreview(value: unknown): value is ChapterDeletePreview {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<ChapterDeletePreview>
  return isDisposition(v.disposition) && typeof v.removes_work === 'boolean'
}

function isChapterDeleted(value: unknown): value is ChapterDeleted {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<ChapterDeleted>
  return (
    isDisposition(v.disposition) &&
    typeof v.work_removed === 'boolean' &&
    (v.open_chapter_id === null || typeof v.open_chapter_id === 'number') &&
    isChapterRowArray(v.chapters)
  )
}

/**
 * What `deleteChapter` would do to one Chapter. Read-only; never throws.
 *
 * ⚠️ `invoke()` sends camelCase: `chapterId`.
 */
export async function previewChapterDelete(chapterId: number): Promise<ChapterDeletePreviewResult> {
  try {
    const raw = await invoke<unknown>(CMD_DELETE_CHAPTER_PREVIEW, { chapterId })
    if (!isChapterDeletePreview(raw)) {
      console.error(`[chapter] \`${CMD_DELETE_CHAPTER_PREVIEW}\` trả một hình dạng không phải ChapterDeletePreview: ${String(raw)}`)
      return { preview: null, error: UNKNOWN_IPC_ERROR }
    }
    return { preview: raw, error: null }
  } catch (err) {
    if (isIpcError(err)) return { preview: null, error: err }

    if (hasIpcBridge()) {
      console.error(`[chapter] \`${CMD_DELETE_CHAPTER_PREVIEW}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`)
      return { preview: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(`[chapter] không gọi được \`${CMD_DELETE_CHAPTER_PREVIEW}\` — chạy ngoài Tauri? ${String(err)}`)
    return { preview: null, error: null }
  }
}

/**
 * Deletes one Chapter; Rust decides hard or soft and whether the Work goes with it. Never throws.
 *
 * ⚠️ `invoke()` sends camelCase: `chapterId`.
 */
export async function deleteChapter(chapterId: number): Promise<DeleteChapterResult> {
  try {
    const raw = await invoke<unknown>(CMD_DELETE_CHAPTER, { chapterId })
    if (!isChapterDeleted(raw)) {
      console.error(`[chapter] \`${CMD_DELETE_CHAPTER}\` trả một hình dạng không phải ChapterDeleted: ${String(raw)}`)
      return { deleted: null, error: UNKNOWN_IPC_ERROR }
    }
    return { deleted: raw, error: null }
  } catch (err) {
    if (isIpcError(err)) return { deleted: null, error: err }

    if (hasIpcBridge()) {
      console.error(`[chapter] \`${CMD_DELETE_CHAPTER}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`)
      return { deleted: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(`[chapter] không gọi được \`${CMD_DELETE_CHAPTER}\` — chạy ngoài Tauri? ${String(err)}`)
    return { deleted: null, error: null }
  }
}

/**
 * **Tách Chương đang mở tại một câu.** Story 5.8. Không ném. Điểm tách sống ở Editor — hàm
 * này KHÔNG nhận `chapterId`, chỉ `segmentId` (câu đang có caret); Chương làm việc trên là
 * Chương đang mở phía Rust (`OpenWork::chapter_id`).
 *
 * ⚠️ `invoke()` gửi tham số dạng camelCase: `segmentId`.
 */
export async function splitChapterAtSegment(segmentId: number): Promise<ChapterOrganiseResult> {
  try {
    await invoke<void>(CMD_SPLIT_CHAPTER_AT_SEGMENT, { segmentId })
    return { ok: true, error: null }
  } catch (err) {
    if (isIpcError(err)) return { ok: null, error: err }

    if (hasIpcBridge()) {
      console.error(
        `[chapter] \`${CMD_SPLIT_CHAPTER_AT_SEGMENT}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`,
      )
      return { ok: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(
      `[chapter] không gọi được \`${CMD_SPLIT_CHAPTER_AT_SEGMENT}\` — chạy ngoài Tauri? ${String(err)}`,
    )
    return { ok: null, error: null }
  }
}

// ═════════════════════════════════════════════════════════════════════════════════
// 🔴 STORY 6.15 — SỬA BỐN Ô XUẤT XỨ TỪ DANH SÁCH CHƯƠNG (FR128/AD-43)
// ═════════════════════════════════════════════════════════════════════════════════

/** Tên command trên dây — Story 6.15. Khớp `commands/chapter.rs::wire`. */
const CMD_UPDATE_CHAPTER_ORIGIN = 'update_chapter_origin'

/**
 * Bốn trường xuất xứ NGƯỜI DÙNG gõ — chuỗi tự do, chuỗi rỗng nghĩa là "để trống" (Rust
 * `str::trim()` rồi ghi `NULL` — cùng khuôn `title` của [`renameChapter`]).
 */
export type ChapterOriginEdit = {
  author: string
  siteName: string
  url: string
  publishedAt: string
}

/** Ba trạng thái cho [`updateChapterOrigin`] — cùng khuôn [`RenameChapterResult`]. */
export type UpdateChapterOriginResult = {
  chapters: ChapterRow[] | null
  error: IpcError | null
}

/**
 * **Sửa bốn ô xuất xứ của một Chương đã trên đĩa** — Story 6.15, FR128/AD-43. Không ném —
 * cùng lý do và cùng khuôn [`renameChapter`].
 *
 * ⚠️ `invoke()` gửi tham số dạng camelCase: `chapterId`/`author`/`siteName`/`url`/
 * `publishedAt`/`applyThroughOrd`.
 *
 * `applyThroughOrd`: `null` giữ hành vi cũ (chỉ Chương `chapterId`); một `ord` áp CẢ BỐN
 * trường lên mọi Chương trong đoạn giữa Chương đang sửa và `ord` (Rust tự xác định đầu/cuối
 * đoạn — xem `commands/chapter.rs::update_chapter_origin`).
 */
export async function updateChapterOrigin(
  chapterId: number,
  edit: ChapterOriginEdit,
  applyThroughOrd: number | null = null,
): Promise<UpdateChapterOriginResult> {
  try {
    const raw = await invoke<unknown>(CMD_UPDATE_CHAPTER_ORIGIN, {
      chapterId,
      author: edit.author,
      siteName: edit.siteName,
      url: edit.url,
      publishedAt: edit.publishedAt,
      applyThroughOrd,
    })
    if (!isChapterRowArray(raw)) {
      console.error(
        `[chapter] \`${CMD_UPDATE_CHAPTER_ORIGIN}\` trả một hình dạng không phải ChapterRow[]: ${String(raw)}`,
      )
      return { chapters: null, error: UNKNOWN_IPC_ERROR }
    }
    return { chapters: raw, error: null }
  } catch (err) {
    if (isIpcError(err)) return { chapters: null, error: err }

    if (hasIpcBridge()) {
      console.error(
        `[chapter] \`${CMD_UPDATE_CHAPTER_ORIGIN}\` trượt bằng một lỗi không phải IpcError: ${String(err)}`,
      )
      return { chapters: null, error: UNKNOWN_IPC_ERROR }
    }

    console.info(`[chapter] không gọi được \`${CMD_UPDATE_CHAPTER_ORIGIN}\` — chạy ngoài Tauri? ${String(err)}`)
    return { chapters: null, error: null }
  }
}
