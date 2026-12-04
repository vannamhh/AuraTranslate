import type { ChordEvent } from './commands/keys'
import { alignmentOverlayIsOpen } from './alignmentState'
import { bilingualImportPreviewIsOpen } from './bilingualImportPreviewState'
import { chapterMergeOverlayIsOpen } from './chapterMergeState'
import { chapterSplitOverlayIsOpen } from './chapterSplitState'
import { captureIsArmed } from './config/shortcutsState'
import { conventionManageIsOpen } from './conventionManageState'
import { conventionReplaceIsOpen } from './conventionReplaceState'
import { exportOverlayIsOpen } from './exportState'
import { aiPromptInspectorIsOpen } from './aiPromptInspectorState'
import { harvestOverlayIsOpen } from './glossaryHarvestState'
import { importOverlayIsOpen } from './glossaryImportState'
import { manageOverlayIsOpen } from './glossaryManageState'
import { queueOverlayIsOpen } from './glossaryQueueState'
import { importPreviewIsOpen } from './importPreviewState'
import { libraryImportOverlayIsOpen } from './modes/libraryImportOverlayState'
import { libraryWorkDeleteAsk } from './modes/libraryRescan'
import { currentMode } from './modes/modeState'
import { paletteIsOpen } from './paletteState'
import { attributionIsOpen } from './panels/dictSourcesState'
import { sentenceMenuIsOpen } from './panels/sentenceMenuState'
import { promptImportOverlayIsOpen } from './promptSetImportState'
import { promptLibraryOverlayIsOpen } from './promptLibraryState'
import { proofreadMemoryIsOpen } from './proofreadMemoryState'
import { proofreadScopeIsOpen } from './proofreadState'
import { reviewerImportOverlayIsOpen } from './reviewerImportState'
import { settingsOverlayIsOpen, settingsOwnsChord } from './settingsState'
import { tmImportOverlayIsOpen } from './tmImportState'
import { tmManageOverlayIsOpen } from './tmManageState'

/** True while an `aria-modal` layer is open: no chord may run behind it. */
export function keymapIsBlocked(event: ChordEvent): boolean {
  return (
    sentenceMenuIsOpen() ||
    attributionIsOpen.value ||
    captureIsArmed.value ||
    queueOverlayIsOpen.value ||
    harvestOverlayIsOpen.value ||
    manageOverlayIsOpen.value ||
    paletteIsOpen.value ||
    tmManageOverlayIsOpen.value ||
    tmImportOverlayIsOpen.value ||
    exportOverlayIsOpen.value ||
    chapterMergeOverlayIsOpen.value ||
    chapterSplitOverlayIsOpen.value ||
    libraryImportOverlayIsOpen.value ||
    libraryWorkDeleteAsk.value !== null ||
    (currentMode.value === 'library' &&
      (importPreviewIsOpen.value || bilingualImportPreviewIsOpen.value)) ||
    reviewerImportOverlayIsOpen.value ||
    alignmentOverlayIsOpen.value ||
    importOverlayIsOpen.value ||
    (settingsOverlayIsOpen.value && !settingsOwnsChord(event)) ||
    promptLibraryOverlayIsOpen.value ||
    promptImportOverlayIsOpen.value ||
    aiPromptInspectorIsOpen.value ||
    proofreadScopeIsOpen.value ||
    proofreadMemoryIsOpen.value ||
    conventionManageIsOpen.value ||
    conventionReplaceIsOpen.value
  )
}
