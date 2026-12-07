/**
 * IPC adapter for the manual update flow (FR111, AD-74): check, download with progress, install.
 * Rust owns the signed package and the verdict; the webview shows outcomes and must flush the
 * Editor before `update_install`.
 */
import { Channel, invoke } from '@tauri-apps/api/core'
import type { IpcError } from '../i18n'

const CMD_CHECK = 'update_check'
const CMD_DOWNLOAD = 'update_download'
const CMD_INSTALL = 'update_install'
const CMD_OPEN = 'update_open_release_page'

export type UpdateCheckOutcome =
  | { kind: 'up_to_date'; current: string }
  | { kind: 'available'; latest: string }

export interface UpdateProgress {
  downloaded: number
  total: number | null
}

function isIpcError(value: unknown): value is IpcError {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Partial<IpcError>
  return (
    typeof v.code === 'string' &&
    typeof v.message_key === 'string' &&
    typeof v.retryable === 'boolean' &&
    typeof v.params === 'object' &&
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- IPC value, see `./pinned.ts`
    v.params !== null
  )
}

const UNKNOWN_IPC_ERROR: IpcError = {
  code: 'ipc.unknown',
  message_key: 'err.unknown',
  params: {},
  retryable: false,
}

function failure(err: unknown, cmd: string): IpcError | null {
  if (isIpcError(err)) return err
  if (typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window) {
    console.error(`[update] \`${cmd}\` failed with a non-IpcError value: ${String(err)}`)
    return UNKNOWN_IPC_ERROR
  }
  console.info(`[update] cannot call \`${cmd}\` outside Tauri: ${String(err)}`)
  return null
}

function parseOutcome(value: unknown): UpdateCheckOutcome | null {
  if (typeof value !== 'object' || value === null) return null
  const v = value as Record<string, unknown>
  if (v.kind === 'up_to_date' && typeof v.current === 'string') return { kind: 'up_to_date', current: v.current }
  if (v.kind === 'available' && typeof v.latest === 'string') return { kind: 'available', latest: v.latest }
  return null
}

/** `outcome: null, error: null` == no bridge (plain browser). */
export async function updateCheck(): Promise<{ outcome: UpdateCheckOutcome | null; error: IpcError | null }> {
  try {
    const raw = await invoke<unknown>(CMD_CHECK)
    const outcome = parseOutcome(raw)
    if (outcome === null) {
      console.error(`[update] \`${CMD_CHECK}\` returned an unknown shape`)
      return { outcome: null, error: UNKNOWN_IPC_ERROR }
    }
    return { outcome, error: null }
  } catch (err) {
    return { outcome: null, error: failure(err, CMD_CHECK) }
  }
}

function parseProgress(value: unknown): UpdateProgress | null {
  if (typeof value !== 'object' || value === null) return null
  const v = value as Record<string, unknown>
  if (v.kind !== 'progress' || typeof v.downloaded !== 'number') return null
  if (v.total !== null && typeof v.total !== 'number') return null
  return { downloaded: v.downloaded, total: v.total }
}

/** Resolves after the package is downloaded and its signature verified; `onProgress` fires while it streams. */
export async function updateDownload(onProgress: (progress: UpdateProgress) => void): Promise<IpcError | null> {
  const channel = new Channel<unknown>()
  channel.onmessage = (event) => {
    const progress = parseProgress(event)
    if (progress !== null) onProgress(progress)
    else console.error(`[update] \`${CMD_DOWNLOAD}\` sent an unexpected event`)
  }
  try {
    await invoke<void>(CMD_DOWNLOAD, { onProgress: channel })
    return null
  } catch (err) {
    return failure(err, CMD_DOWNLOAD)
  }
}

/** Callers flush the Editor first. On success the app restarts, so the call may never return. */
export async function updateInstall(): Promise<IpcError | null> {
  try {
    await invoke<void>(CMD_INSTALL)
    return null
  } catch (err) {
    return failure(err, CMD_INSTALL)
  }
}

/** `version` is `X.Y.Z` without the `v`; without it Rust opens the latest release page. */
export async function updateOpenReleasePage(version: string | null): Promise<IpcError | null> {
  try {
    await invoke<void>(CMD_OPEN, { version })
    return null
  } catch (err) {
    return failure(err, CMD_OPEN)
  }
}
