import { invoke } from '@tauri-apps/api/core'
import type { IpcError } from '../i18n'

export type ExportScope = { kind: 'work' } | { kind: 'chapters'; chapter_ids: number[] }

export type ExportTextFormat = 'markdown' | 'plain'

export type ExportImageMode = 'link' | 'file'

export type ExportOptions = {
  number_segments: boolean
  glossary_appendix: boolean
  mark_unconfirmed: boolean
  curly_quotes: boolean
}

export type ExportPreviewFormat = 'docx_two_column' | 'docx_one_block' | 'markdown' | 'plain'

export type ExportPreviewRow = { source: string | null; target: string }

export type ExportPreview = {
  chapter_id: number
  chapter_ord: number
  chapter_title: string | null
  file_name: string
  attribution: string[]
  appendix: string[]
  appendix_term_count: number
  not_reimportable: boolean
  rows: ExportPreviewRow[]
}

export type ExportPreviewResult = { preview: ExportPreview | null; error: IpcError | null }

export type MissingLinkImage = {
  chapter_id: number
  chapter_ord: number
  chapter_title: string | null
  image_index: number
  alt_text: string | null
}

export type ExportScopeCounts = {
  chapter_count: number
  segment_count: number
  unconfirmed_count: number
  unconfirmed_translated_count: number
  untranslated_count: number
  image_count: number
  missing_link_images: MissingLinkImage[]
}

export type ExportScopeSummaryResult = { counts: ExportScopeCounts | null; error: IpcError | null }

export type ExportedFile = {
  path: string
  chapter_count: number
  segment_count: number
  image_count: number
  images_skipped_missing_link: number
  images_dir: string | null
}

export type ExportRunResult = { file: ExportedFile | null; error: IpcError | null }

export type ExportDestinationResult =
  | { outcome: 'picked'; path: string }
  | { outcome: 'cancelled' }
  | { outcome: 'ipc_unavailable' }
  | { outcome: 'error'; error: IpcError }

const CMD_EXPORT_SCOPE_SUMMARY = 'export_scope_summary'
const CMD_EXPORT_CHOOSE_FILE = 'export_choose_file'
const CMD_EXPORT_DOCX_TWO_COLUMN = 'export_docx_two_column'
const CMD_EXPORT_DOCX_ONE_BLOCK = 'export_docx_one_block'
const CMD_EXPORT_TEXT = 'export_text'
const CMD_EXPORT_PREVIEW = 'export_preview'
const CMD_EXPORT_COPY_TEXT = 'export_copy_text'

const UNKNOWN_IPC_ERROR: IpcError = {
  code: 'ipc.unknown',
  message_key: 'err.unknown',
  params: {},
  retryable: false,
}

function isIpcError(value: unknown): value is IpcError {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<IpcError>
  return (
    typeof v.code === 'string' &&
    typeof v.message_key === 'string' &&
    typeof v.retryable === 'boolean' &&
    typeof v.params === 'object' &&
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- wire data may carry null params
    v.params !== null
  )
}

function hasIpcBridge(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

function failureOf(err: unknown, command: string): IpcError | null {
  if (isIpcError(err)) return err
  if (hasIpcBridge()) {
    console.error(`[export] \`${command}\` failed with a non-IpcError value: ${String(err)}`)
    return UNKNOWN_IPC_ERROR
  }
  console.info(`[export] cannot call \`${command}\` — running outside Tauri? ${String(err)}`)
  return null
}

function isMissingLinkImage(value: unknown): value is MissingLinkImage {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<MissingLinkImage>
  return (
    typeof v.chapter_id === 'number' &&
    typeof v.chapter_ord === 'number' &&
    typeof v.image_index === 'number' &&
    (v.chapter_title === null || typeof v.chapter_title === 'string') &&
    (v.alt_text === null || typeof v.alt_text === 'string')
  )
}

function isCounts(value: unknown): value is ExportScopeCounts {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<ExportScopeCounts>
  return (
    typeof v.chapter_count === 'number' &&
    typeof v.segment_count === 'number' &&
    typeof v.unconfirmed_count === 'number' &&
    typeof v.unconfirmed_translated_count === 'number' &&
    typeof v.untranslated_count === 'number' &&
    typeof v.image_count === 'number' &&
    Array.isArray(v.missing_link_images) &&
    v.missing_link_images.every(isMissingLinkImage)
  )
}

export async function exportScopeSummary(scope: ExportScope): Promise<ExportScopeSummaryResult> {
  try {
    const raw = await invoke<unknown>(CMD_EXPORT_SCOPE_SUMMARY, { scope })
    if (!isCounts(raw)) {
      console.error(`[export] \`${CMD_EXPORT_SCOPE_SUMMARY}\` returned an unexpected shape: ${String(raw)}`)
      return { counts: null, error: UNKNOWN_IPC_ERROR }
    }
    return { counts: raw, error: null }
  } catch (err) {
    return { counts: null, error: failureOf(err, CMD_EXPORT_SCOPE_SUMMARY) }
  }
}

export async function exportChooseFile(scope: ExportScope, format: ExportPreviewFormat): Promise<ExportDestinationResult> {
  try {
    const raw = await invoke<unknown>(CMD_EXPORT_CHOOSE_FILE, { scope, format })
    if (raw === null) return { outcome: 'cancelled' }
    if (typeof raw !== 'string' || raw.length === 0) {
      console.error(`[export] \`${CMD_EXPORT_CHOOSE_FILE}\` returned a non-string path: ${String(raw)}`)
      return { outcome: 'error', error: UNKNOWN_IPC_ERROR }
    }
    return { outcome: 'picked', path: raw }
  } catch (err) {
    const error = failureOf(err, CMD_EXPORT_CHOOSE_FILE)
    return error === null ? { outcome: 'ipc_unavailable' } : { outcome: 'error', error }
  }
}

function isExportedFile(value: unknown): value is ExportedFile {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<ExportedFile>
  return (
    typeof v.path === 'string' &&
    typeof v.chapter_count === 'number' &&
    typeof v.segment_count === 'number' &&
    typeof v.image_count === 'number' &&
    typeof v.images_skipped_missing_link === 'number' &&
    (v.images_dir === null || typeof v.images_dir === 'string')
  )
}

export async function exportDocxTwoColumn(
  scope: ExportScope,
  imageMode: ExportImageMode,
  destination: string,
  attribution: boolean,
  options: ExportOptions,
): Promise<ExportRunResult> {
  try {
    const raw = await invoke<unknown>(CMD_EXPORT_DOCX_TWO_COLUMN, { scope, imageMode, options, destination, attribution })
    if (!isExportedFile(raw)) {
      console.error(`[export] \`${CMD_EXPORT_DOCX_TWO_COLUMN}\` returned an unexpected shape: ${String(raw)}`)
      return { file: null, error: UNKNOWN_IPC_ERROR }
    }
    return { file: raw, error: null }
  } catch (err) {
    return { file: null, error: failureOf(err, CMD_EXPORT_DOCX_TWO_COLUMN) }
  }
}

export async function exportDocxOneBlock(
  scope: ExportScope,
  imageMode: ExportImageMode,
  destination: string,
  attribution: boolean,
  options: ExportOptions,
): Promise<ExportRunResult> {
  try {
    const raw = await invoke<unknown>(CMD_EXPORT_DOCX_ONE_BLOCK, { scope, imageMode, options, destination, attribution })
    if (!isExportedFile(raw)) {
      console.error(`[export] \`${CMD_EXPORT_DOCX_ONE_BLOCK}\` returned an unexpected shape: ${String(raw)}`)
      return { file: null, error: UNKNOWN_IPC_ERROR }
    }
    return { file: raw, error: null }
  } catch (err) {
    return { file: null, error: failureOf(err, CMD_EXPORT_DOCX_ONE_BLOCK) }
  }
}

export async function exportText(
  scope: ExportScope,
  imageMode: ExportImageMode,
  format: ExportTextFormat,
  destination: string,
  attribution: boolean,
  options: ExportOptions,
): Promise<ExportRunResult> {
  try {
    const raw = await invoke<unknown>(CMD_EXPORT_TEXT, { scope, imageMode, format, options, destination, attribution })
    if (!isExportedFile(raw)) {
      console.error(`[export] \`${CMD_EXPORT_TEXT}\` returned an unexpected shape: ${String(raw)}`)
      return { file: null, error: UNKNOWN_IPC_ERROR }
    }
    return { file: raw, error: null }
  } catch (err) {
    return { file: null, error: failureOf(err, CMD_EXPORT_TEXT) }
  }
}

export interface ExportCopyText {
  text: string
  chapters: number
  translated: number
  unconfirmed: number
  untranslated: number
  images_without_link: number
}

function isExportCopyText(value: unknown): value is ExportCopyText {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<ExportCopyText>
  return (
    typeof v.text === 'string' &&
    typeof v.chapters === 'number' &&
    typeof v.translated === 'number' &&
    typeof v.unconfirmed === 'number' &&
    typeof v.untranslated === 'number' &&
    typeof v.images_without_link === 'number'
  )
}

export type ExportCopyTextResult = { copy: ExportCopyText | null; error: IpcError | null }

export async function exportCopyText(
  scope: ExportScope,
  curlyQuotes: boolean,
  attribution: boolean,
): Promise<ExportCopyTextResult> {
  try {
    const raw = await invoke<unknown>(CMD_EXPORT_COPY_TEXT, { scope, curlyQuotes, attribution })
    if (!isExportCopyText(raw)) {
      console.error(`[export] \`${CMD_EXPORT_COPY_TEXT}\` returned an unexpected shape: ${String(raw)}`)
      return { copy: null, error: UNKNOWN_IPC_ERROR }
    }
    return { copy: raw, error: null }
  } catch (err) {
    return { copy: null, error: failureOf(err, CMD_EXPORT_COPY_TEXT) }
  }
}

function isPreviewRow(value: unknown): value is ExportPreviewRow {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<ExportPreviewRow>
  return (v.source === null || typeof v.source === 'string') && typeof v.target === 'string'
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function isPreview(value: unknown): value is ExportPreview {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<ExportPreview>
  return (
    typeof v.chapter_id === 'number' &&
    typeof v.chapter_ord === 'number' &&
    (v.chapter_title === null || typeof v.chapter_title === 'string') &&
    typeof v.file_name === 'string' &&
    isStringArray(v.attribution) &&
    isStringArray(v.appendix) &&
    typeof v.appendix_term_count === 'number' &&
    typeof v.not_reimportable === 'boolean' &&
    Array.isArray(v.rows) &&
    v.rows.every(isPreviewRow)
  )
}

export async function exportPreview(
  scope: ExportScope,
  format: ExportPreviewFormat,
  options: ExportOptions,
  attribution: boolean,
): Promise<ExportPreviewResult> {
  try {
    const raw = await invoke<unknown>(CMD_EXPORT_PREVIEW, { scope, format, options, attribution })
    if (!isPreview(raw)) {
      console.error(`[export] \`${CMD_EXPORT_PREVIEW}\` returned an unexpected shape: ${String(raw)}`)
      return { preview: null, error: UNKNOWN_IPC_ERROR }
    }
    return { preview: raw, error: null }
  } catch (err) {
    return { preview: null, error: failureOf(err, CMD_EXPORT_PREVIEW) }
  }
}
