import type { CommandDeps } from './commands'
import { copyRequestFor, copyTranslation } from './copyTranslationState'
import { currentExportScope, exportAttribution, exportChapters, exportCurlyQuotes } from './exportState'
import { libraryChapters } from './modes/libraryChapters'
import { currentMode } from './modes/modeState'
import { readingCurrentChapter } from './modes/readingState'
import { editorChapterId, flushEditorBeforeDiscreteWrite } from './panels/editorPanelState'

/** The `CommandDeps` handlers of the translation copy buttons; `main.ts` spreads these. */
export function copyChapterCommandDeps(): Pick<CommandDeps, 'copyOpenChapter' | 'copyExportScope'> {
  return {
    copyOpenChapter: () => {
      if (currentMode.value === 'reading') {
        const chapter = readingCurrentChapter.value
        if (chapter === null) return
        void copyTranslation({
          surface: 'bar',
          chapterOrd: chapter.chapter_ord,
          request: copyRequestFor({ kind: 'chapters', chapter_ids: [chapter.chapter_id] }, true, false),
        })
        return
      }
      if (currentMode.value !== 'workspace') return
      const chapterId = editorChapterId.value
      if (chapterId === null) return
      const ord = libraryChapters.value.find((row) => row.chapter_id === chapterId)?.ord ?? null
      void copyTranslation({
        surface: 'bar',
        chapterOrd: ord,
        request: async () => {
          if ((await flushEditorBeforeDiscreteWrite()) !== 'clean') return 'unsaved'
          return copyRequestFor({ kind: 'chapters', chapter_ids: [chapterId] }, true, false)()
        },
      })
    },
    copyExportScope: () => {
      const scope = currentExportScope()
      if (scope === null) return
      const single = scope.kind === 'chapters' && scope.chapter_ids.length === 1 ? scope.chapter_ids[0] : null
      void copyTranslation({
        surface: 'export',
        chapterOrd: exportChapters.value.find((row) => row.chapter_id === single)?.ord ?? null,
        request: copyRequestFor(scope, exportCurlyQuotes.value, exportAttribution.value),
      })
    },
  }
}
