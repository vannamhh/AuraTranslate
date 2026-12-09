import type { ModeId } from '../commands'
import { closeLookupDrawerWithoutFocusReturn } from '../layout/lookupDrawerState'
import { closeAttribution, closeAttributionWithoutFocusReturn } from '../panels/dictSourcesState'
import { currentMode } from './modeState'

/** Same mode keeps today's behaviour; a different mode closes both layers and leaves focus to the new mode. */
export function dismissOverlaysForModeSwitch(next: ModeId): void {
  if (next === currentMode.value) {
    closeAttribution()
    return
  }
  closeAttributionWithoutFocusReturn()
  closeLookupDrawerWithoutFocusReturn()
}
