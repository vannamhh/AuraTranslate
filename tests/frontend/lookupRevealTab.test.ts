/** A lookup from the source brings the Lookup tab to the front of its group, without moving focus. */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@tauri-apps/api/core', () => ({ invoke: () => Promise.resolve(null) }))

import WorkspaceDock from '../../src/layout/WorkspaceDock.vue'
import { dispatch, installCommands } from '../../src/commands'
import { activeDockPanelId, currentLayoutJson, revealPanelTab, setDockSuspended, togglePanel } from '../../src/layout/dockController'

type Leaf = { views: string[]; activeView: string }

const PANEL = (id: string, component: string, titleKey: string) => ({
  id,
  contentComponent: component,
  tabComponent: 'aura',
  params: { titleKey },
  title: id,
})

function layout(left: Leaf, right: Leaf): string {
  return JSON.stringify({
    grid: {
      root: {
        type: 'branch',
        data: [
          { type: 'leaf', data: { ...left, id: '1' }, size: 578 },
          { type: 'leaf', data: { ...right, id: '2' }, size: 622 },
        ],
        size: 926,
      },
      width: 1200,
      height: 926,
      orientation: 'HORIZONTAL',
    },
    panels: {
      'panel.grid': PANEL('panel.grid', 'grid', 'panel.grid.title'),
      'panel.lookup': PANEL('panel.lookup', 'lookup', 'panel.lookup.title'),
      'panel.ai_translation': PANEL('panel.ai_translation', 'aiTranslation', 'panel.ai_translation.title'),
    },
    activeGroup: '1',
  })
}

const GRID_ALONE: Leaf = { views: ['panel.grid'], activeView: 'panel.grid' }
const AI_IN_FRONT: Leaf = { views: ['panel.lookup', 'panel.ai_translation'], activeView: 'panel.ai_translation' }

const runLookup = vi.fn()
let selection = '你好'

async function settle(): Promise<void> {
  await nextTick()
  await new Promise((resolve) => setTimeout(resolve, 0))
  await nextTick()
}

async function mountDock(saved: string) {
  const wrapper = mount(WorkspaceDock, { props: { savedLayout: saved }, attachTo: document.body })
  await settle()
  return wrapper
}

function shownTabOf(panelId: string): string | undefined {
  const json = currentLayoutJson()
  if (json === null) return undefined
  const leaves = (JSON.parse(json) as { grid: { root: { data: { data: Leaf }[] } } }).grid.root.data
  return leaves.find((leaf) => leaf.data.views.includes(panelId))?.data.activeView
}

beforeAll(() => {
  installCommands({
    isMac: true,
    setMode: () => {},
    runLookup,
    currentSelection: () => selection,
    revealPanelTab,
  } as never)
})

beforeEach(() => {
  document.documentElement.style.setProperty('--space-titlebar-height', '40px')
  document.documentElement.style.setProperty('--space-status-height', '34px')
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1200 })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 1000 })
  runLookup.mockReset()
  selection = '你好'
})

afterEach(() => {
  setDockSuspended(false)
  document.body.innerHTML = ''
})

describe('lookup.lookup_selection brings the Lookup tab forward', () => {
  it('shows Lookup over AI Translation while the grid group stays the active one', async () => {
    const wrapper = await mountDock(layout(GRID_ALONE, AI_IN_FRONT))
    const source = document.createElement('input')
    wrapper.element.querySelector('.dv-groupview')?.appendChild(source)
    try {
      expect(shownTabOf('panel.lookup')).toBe('panel.ai_translation')
      expect(activeDockPanelId()).toBe('panel.grid')
      source.focus()
      dispatch('lookup.lookup_selection')
      await settle()
      expect(runLookup).toHaveBeenCalledWith('你好')
      expect(shownTabOf('panel.lookup')).toBe('panel.lookup')
      expect(activeDockPanelId()).toBe('panel.grid')
      expect(document.activeElement).toBe(source)
    } finally {
      wrapper.unmount()
    }
  })

  async function clickAiTab(wrapper: Awaited<ReturnType<typeof mountDock>>): Promise<void> {
    const aiTab = wrapper.element.querySelectorAll('.dv-groupview')[1]?.querySelectorAll('.dv-tab')[1]
    aiTab?.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }))
    aiTab?.dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0 }))
    await settle()
    expect(activeDockPanelId()).toBe('panel.ai_translation')
  }

  it('leaves DOM focus where it was when the Lookup group is the active one', async () => {
    const wrapper = await mountDock(layout(GRID_ALONE, AI_IN_FRONT))
    const outside = document.createElement('input')
    document.body.appendChild(outside)
    try {
      await clickAiTab(wrapper)
      outside.focus()
      dispatch('lookup.lookup_selection')
      await settle()
      expect(shownTabOf('panel.lookup')).toBe('panel.lookup')
      expect(document.activeElement).toBe(outside)
    } finally {
      wrapper.unmount()
    }
  })

  it('keeps focus off <body> when the reveal hides the AI panel that held it', async () => {
    const wrapper = await mountDock(layout(GRID_ALONE, AI_IN_FRONT))
    try {
      await clickAiTab(wrapper)
      const aiContent = wrapper.element.querySelectorAll('.dv-groupview')[1]?.querySelector('.dv-content-container')
      expect(aiContent?.contains(document.activeElement)).toBe(true)
      dispatch('lookup.lookup_selection')
      await settle()
      expect(shownTabOf('panel.lookup')).toBe('panel.lookup')
      expect(document.activeElement).not.toBe(document.body)
      expect(document.activeElement?.isConnected).toBe(true)
    } finally {
      wrapper.unmount()
    }
  })

  it('still looks up when Lookup is hidden', async () => {
    const wrapper = await mountDock(layout(GRID_ALONE, AI_IN_FRONT))
    try {
      expect(togglePanel('panel.lookup')).toBe(true)
      await settle()
      expect(revealPanelTab('panel.lookup')).toBe(false)
      dispatch('lookup.lookup_selection')
      await settle()
      expect(runLookup).toHaveBeenCalledOnce()
    } finally {
      wrapper.unmount()
    }
  })

  it('never hides the grid when Lookup shares its group', async () => {
    const shared: Leaf = { views: ['panel.grid', 'panel.lookup'], activeView: 'panel.grid' }
    const ai: Leaf = { views: ['panel.ai_translation'], activeView: 'panel.ai_translation' }
    const wrapper = await mountDock(layout(shared, ai))
    try {
      dispatch('lookup.lookup_selection')
      await settle()
      expect(runLookup).toHaveBeenCalledOnce()
      expect(shownTabOf('panel.lookup')).toBe('panel.grid')
    } finally {
      wrapper.unmount()
    }
  })

  it('changes no tab for an empty selection or while Review Mode holds the dock', async () => {
    const wrapper = await mountDock(layout(GRID_ALONE, AI_IN_FRONT))
    try {
      selection = '   '
      dispatch('lookup.lookup_selection')
      await settle()
      expect(shownTabOf('panel.lookup')).toBe('panel.ai_translation')
      selection = '你好'
      setDockSuspended(true)
      dispatch('lookup.lookup_selection')
      await settle()
      expect(runLookup).toHaveBeenCalledOnce()
      setDockSuspended(false)
      expect(shownTabOf('panel.lookup')).toBe('panel.ai_translation')
    } finally {
      wrapper.unmount()
    }
  })
})
