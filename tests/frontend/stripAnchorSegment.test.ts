import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

const tmEligible = ref(false)
const tmSegmentId = ref<number | null>(null)
const confirmOpen = ref(false)
const confirmNotice = ref(false)
const confirmNoticeSegment = ref<number | null>(null)
const quickAddOpen = ref(false)
const caret = ref<number | null>(null)
const proofreadState = ref('idle')
const runIds = ref<number[]>([])
const progress = ref({ done: 0, total: 1 })

vi.mock('../../src/tmFuzzyStripState', () => ({
  tmFuzzyIsEligible: tmEligible,
  tmFuzzySegmentId: tmSegmentId,
  tmFuzzyAnchorSegmentId: tmSegmentId,
  tmFuzzyHoldsAnchor: ref(false),
}))
vi.mock('../../src/glossaryConfirmStripState', () => ({ confirmStripIsOpen: confirmOpen, confirmStripNoticeShown: confirmNotice, confirmStripNoticeSegmentId: confirmNoticeSegment }))
vi.mock('../../src/glossaryQuickAddState', () => ({ quickAddIsOpen: quickAddOpen }))
vi.mock('../../src/panels/editorPanelState', () => ({
  editorCaretSegmentId: caret,
  onEditorFlushed: () => () => undefined,
}))
vi.mock('../../src/proofreadState', () => ({
  proofreadActionError: ref(null),
  proofreadCurrent: ref(null),
  proofreadProgress: progress,
  proofreadReportedFindings: ref(0),
  proofreadResults: ref(new Map()),
  proofreadRevertible: ref(false),
  proofreadRunSegmentIds: runIds,
  proofreadStateValue: proofreadState,
  proofreadStripHidden: ref(false),
}))

const { inlineStripAnchorSegmentId, proofreaderStripPlace, stripTrackFloats } = await import('../../src/inlineStripEligibility')

afterEach(() => {
  tmEligible.value = false
  tmSegmentId.value = null
  confirmOpen.value = false
  confirmNotice.value = false
  confirmNoticeSegment.value = null
  quickAddOpen.value = false
  caret.value = null
  proofreadState.value = 'idle'
  runIds.value = []
  progress.value = { done: 0, total: 1 }
})

describe('inlineStripAnchorSegmentId', () => {
  it('is null when no strip is eligible', () => {
    expect(inlineStripAnchorSegmentId.value).toBeNull()
  })

  it('anchors the TM strip at tmFuzzySegmentId, not at the caret', () => {
    tmEligible.value = true
    tmSegmentId.value = 5
    caret.value = 9
    expect(inlineStripAnchorSegmentId.value).toBe(5)
  })

  it('anchors the Glossary confirm strip at the caret and wins over TM', () => {
    tmEligible.value = true
    tmSegmentId.value = 5
    confirmOpen.value = true
    caret.value = 9
    expect(inlineStripAnchorSegmentId.value).toBe(9)
  })

  it('keeps the track on the confirmed sentence for the notice alone, wherever the caret is', () => {
    confirmNotice.value = true
    confirmNoticeSegment.value = 9
    caret.value = null
    expect(inlineStripAnchorSegmentId.value).toBe(9)
    caret.value = 3
    expect(inlineStripAnchorSegmentId.value).toBe(9)
  })

  it('takes no track while Quick Add wins', () => {
    tmEligible.value = true
    tmSegmentId.value = 5
    confirmOpen.value = true
    quickAddOpen.value = true
    caret.value = 5
    expect(inlineStripAnchorSegmentId.value).toBeNull()
  })

  it('takes no track for the Proofreader summary without a caret', () => {
    proofreadState.value = 'done'
    caret.value = null
    expect(inlineStripAnchorSegmentId.value).toBeNull()
  })

  it('anchors the Proofreader summary at the caret when it sits in the run', () => {
    proofreadState.value = 'done'
    runIds.value = [3]
    caret.value = 3
    expect(inlineStripAnchorSegmentId.value).toBe(3)
  })

  it('puts a scan in progress at the window foot and takes no track, caret or not', () => {
    proofreadState.value = 'scanning'
    caret.value = 4
    expect(proofreaderStripPlace.value).toBe('foot')
    expect(inlineStripAnchorSegmentId.value).toBeNull()
    caret.value = null
    expect(proofreaderStripPlace.value).toBe('foot')
  })

  it.each(['error', 'not_configured'])('puts the %s job at the window foot without a caret', (state) => {
    proofreadState.value = state
    expect(proofreaderStripPlace.value).toBe('foot')
  })

  it('puts a finished scan with nothing to scan at the foot', () => {
    proofreadState.value = 'done'
    progress.value = { done: 0, total: 0 }
    caret.value = 2
    expect(proofreaderStripPlace.value).toBe('foot')
    expect(inlineStripAnchorSegmentId.value).toBeNull()
  })

  it('puts the finished scan under the caret sentence and nowhere without a caret', () => {
    proofreadState.value = 'done'
    runIds.value = [3]
    caret.value = 3
    expect(proofreaderStripPlace.value).toBe('track')
    caret.value = null
    expect(proofreaderStripPlace.value).toBeNull()
  })

  it('has no Proofreader place while another strip wins', () => {
    proofreadState.value = 'scanning'
    quickAddOpen.value = true
    expect(proofreaderStripPlace.value).toBeNull()
  })
})

describe('stripTrackFloats', () => {
  it('floats the track while the TM strip wins and stays flat while Quick Add wins', () => {
    expect(stripTrackFloats.value).toBe(false)
    tmEligible.value = true
    tmSegmentId.value = 5
    expect(stripTrackFloats.value).toBe(true)
    quickAddOpen.value = true
    expect(stripTrackFloats.value).toBe(false)
  })

  it('floats the Glossary confirm strip and its confirmed notice as a popup', () => {
    confirmOpen.value = true
    caret.value = 9
    expect(stripTrackFloats.value).toBe(true)
    confirmOpen.value = false
    confirmNotice.value = true
    confirmNoticeSegment.value = 9
    expect(stripTrackFloats.value).toBe(true)
  })

  it('floats a Proofreader strip on the caret sentence as a popup', () => {
    proofreadState.value = 'done'
    runIds.value = [3]
    caret.value = 3
    expect(stripTrackFloats.value).toBe(true)
  })
})
