import { shallowRef } from 'vue'
import type { Ref } from 'vue'
import { exportCopyText } from './config/export'
import type { ExportCopyText, ExportCopyTextResult, ExportScope } from './config/export'
import { t, tError } from './i18n'

export type CopySurface = 'bar' | 'export'
export type CopyNotice = { readonly text: string; readonly isError: boolean }
export type CopyRequestResult = ExportCopyTextResult | 'unsaved'

export const COPY_NOTICE_MS = 5000

type CopyFailure =
  | { kind: 'unsaved' }
  | { kind: 'ipc'; error: ExportCopyTextResult['error'] }
  | { kind: 'outside_app' }
  | { kind: 'empty' }

const barNotice = shallowRef<CopyNotice | null>(null)
const exportNotice = shallowRef<CopyNotice | null>(null)
const timers: Record<CopySurface, ReturnType<typeof setTimeout> | null> = { bar: null, export: null }
let copying = false

export const copyBarNotice: Readonly<Ref<CopyNotice | null>> = barNotice
export const copyExportNotice: Readonly<Ref<CopyNotice | null>> = exportNotice

function slot(surface: CopySurface): Ref<CopyNotice | null> {
  return surface === 'bar' ? barNotice : exportNotice
}

export function clearCopyNotice(surface: CopySurface): void {
  const timer = timers[surface]
  if (timer !== null) clearTimeout(timer)
  timers[surface] = null
  slot(surface).value = null
}

export function resetCopyTranslation(): void {
  for (const timer of Object.values(timers)) if (timer !== null) clearTimeout(timer)
  timers.bar = null
  timers.export = null
  barNotice.value = null
  exportNotice.value = null
  copying = false
}

function say(surface: CopySurface, text: string, isError: boolean): void {
  clearCopyNotice(surface)
  slot(surface).value = { text, isError }
  timers[surface] = setTimeout(() => clearCopyNotice(surface), COPY_NOTICE_MS)
}

function doneText(copy: ExportCopyText, chapterOrd: number | null): string {
  const head =
    copy.chapters === 1 && chapterOrd !== null
      ? t('copy.done_one', { ord: String(chapterOrd) })
      : t('copy.done_many', { count: String(copy.chapters) })
  const tail: string[] = []
  if (copy.unconfirmed > 0) tail.push(t('copy.tail.unconfirmed', { count: String(copy.unconfirmed) }))
  if (copy.untranslated > 0) tail.push(t('copy.tail.untranslated', { count: String(copy.untranslated) }))
  if (copy.images_without_link > 0) tail.push(t('copy.tail.images_without_link', { count: String(copy.images_without_link) }))
  return [head, ...tail].join(' · ')
}

function emptyText(surface: CopySurface, chapterOrd: number | null): string {
  return surface === 'export' || chapterOrd === null ? t('copy.empty_scope') : t('copy.empty_chapter', { ord: String(chapterOrd) })
}

/**
 * Writes the text Rust builds to the clipboard. `ClipboardItem` is created inside the same
 * synchronous turn as the click: WebKit refuses a `writeText` issued after a long await, but
 * accepts a Promise handed to `ClipboardItem`. `request` therefore runs inside that Promise.
 */
export async function copyTranslation(options: {
  surface: CopySurface
  chapterOrd: number | null
  request: () => Promise<CopyRequestResult>
}): Promise<void> {
  const { surface, chapterOrd, request } = options
  if (copying) return
  if (typeof ClipboardItem === 'undefined' || !('clipboard' in navigator)) {
    say(surface, t('copy.refused'), true)
    return
  }
  copying = true
  const outcome: { reply: ExportCopyText | null; failure: CopyFailure | null } = { reply: null, failure: null }
  const abort = new Error('copy aborted')
  const text = request().then((result) => {
    if (result === 'unsaved') {
      outcome.failure = { kind: 'unsaved' }
      throw abort
    }
    if (result.error !== null) {
      outcome.failure = { kind: 'ipc', error: result.error }
      throw abort
    }
    if (result.copy === null) {
      outcome.failure = { kind: 'outside_app' }
      throw abort
    }
    outcome.reply = result.copy
    if (result.copy.translated === 0) {
      outcome.failure = { kind: 'empty' }
      throw abort
    }
    return result.copy.text
  })
  text.catch(() => undefined)
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text })])
    if (outcome.reply !== null) say(surface, doneText(outcome.reply, chapterOrd), false)
  } catch (err) {
    const why = outcome.failure
    if (why === null) {
      console.error('[copy] the clipboard refused the write', err)
      say(surface, t('copy.refused'), true)
    } else if (why.kind === 'unsaved') {
      say(surface, t('copy.unsaved'), true)
    } else if (why.kind === 'ipc' && why.error !== null) {
      say(surface, tError(why.error), true)
    } else if (why.kind === 'outside_app') {
      say(surface, t('copy.outside_app'), true)
    } else {
      say(surface, emptyText(surface, chapterOrd), false)
    }
  } finally {
    copying = false
  }
}

export function copyRequestFor(
  scope: ExportScope,
  curlyQuotes: boolean,
  attribution: boolean,
): () => Promise<CopyRequestResult> {
  return () => exportCopyText(scope, curlyQuotes, attribution)
}
