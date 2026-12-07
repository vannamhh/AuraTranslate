/** Manual update check (FR111): switch, last outcome, and the busy flag. Nothing here runs on startup. */
import { computed, ref } from 'vue'
import type { ComputedRef } from 'vue'
import {
  KEY_UPDATE_CHECK_ENABLED,
  SCOPE_APP_CONFIG,
  bootstrapAppVersion,
  bootstrapUpdateCheckEnabled,
  putConfig,
} from './config/bootstrap'
import { updateCheck, updateDownload, updateInstall, updateOpenReleasePage } from './config/update'
import type { UpdateCheckOutcome, UpdateProgress } from './config/update'
import type { IpcError } from './i18n'
import { flushChapterPositionNow, flushEditorNow } from './panels/editorPanelState'

export type UpdatePhase = 'idle' | 'downloading' | 'downloaded' | 'installing'

const FLUSH_FAILED_ERROR: IpcError = {
  code: 'editor.flush_failed',
  message_key: 'settings.update.flush_failed',
  params: {},
  retryable: true,
}

const changed = ref<boolean | null>(null)
const outcome = ref<UpdateCheckOutcome | null>(null)
const checking = ref(false)
const checkError = ref<IpcError | null>(null)
const saveError = ref<IpcError | null>(null)
const openError = ref<IpcError | null>(null)
const phase = ref<UpdatePhase>('idle')
const progress = ref<UpdateProgress | null>(null)
const installError = ref<IpcError | null>(null)

export const updateCheckEnabled: ComputedRef<boolean> = computed(() => changed.value ?? bootstrapUpdateCheckEnabled.value)
export const updateAppVersion: ComputedRef<string> = computed(() => bootstrapAppVersion.value)
export const updateOutcome: ComputedRef<UpdateCheckOutcome | null> = computed(() => outcome.value)
export const updateChecking: ComputedRef<boolean> = computed(() => checking.value)
export const updateCheckError: ComputedRef<IpcError | null> = computed(() => checkError.value)
export const updateSaveError: ComputedRef<IpcError | null> = computed(() => saveError.value)
export const updateOpenError: ComputedRef<IpcError | null> = computed(() => openError.value)
export const updatePhase: ComputedRef<UpdatePhase> = computed(() => phase.value)
export const updateProgress: ComputedRef<UpdateProgress | null> = computed(() => progress.value)
export const updateInstallError: ComputedRef<IpcError | null> = computed(() => installError.value)

export async function setUpdateCheckEnabled(next: boolean): Promise<void> {
  changed.value = next
  saveError.value = null
  const err = await putConfig(SCOPE_APP_CONFIG, KEY_UPDATE_CHECK_ENABLED, next ? 'on' : 'off')
  if (err !== null) saveError.value = err
}

/** A failed check keeps the previous outcome on screen and only sets the error. */
export async function runUpdateCheck(): Promise<void> {
  if (checking.value || phase.value !== 'idle' || !updateCheckEnabled.value) return
  checking.value = true
  checkError.value = null
  openError.value = null
  installError.value = null
  const result = await updateCheck()
  checking.value = false
  if (result.error !== null) {
    checkError.value = result.error
    return
  }
  if (result.outcome !== null) outcome.value = result.outcome
}

/** Download keeps the package in Rust; a failure leaves the running version untouched and offers the release page. */
export async function startUpdateDownload(): Promise<void> {
  if (phase.value !== 'idle' || outcome.value?.kind !== 'available') return
  phase.value = 'downloading'
  progress.value = null
  installError.value = null
  const err = await updateDownload((next) => {
    progress.value = next
  })
  if (err !== null) {
    installError.value = err
    phase.value = 'idle'
    return
  }
  phase.value = 'downloaded'
  await installUpdate()
}

/** The Editor flush sits right before `update_install`; `failed` stops the install and keeps the downloaded package. */
export async function installUpdate(): Promise<void> {
  if (phase.value !== 'downloaded') return
  phase.value = 'installing'
  installError.value = null
  const flushed = await flushEditorNow()
  if (flushed === 'failed') {
    installError.value = FLUSH_FAILED_ERROR
    phase.value = 'downloaded'
    return
  }
  await flushChapterPositionNow()
  const err = await updateInstall()
  if (err !== null) {
    installError.value = err
    phase.value = 'downloaded'
  }
}

export async function openUpdateReleasePage(): Promise<void> {
  const current = outcome.value
  openError.value = null
  const err = await updateOpenReleasePage(current?.kind === 'available' ? current.latest : null)
  if (err !== null) openError.value = err
}
