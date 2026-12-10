import { describe, expect, it, vi } from 'vitest'
import { createRegistry } from '../../src/commands/registry'
import { createKeymap } from '../../src/commands/keys'
import type { ChordEvent } from '../../src/commands/keys'

const TRANSLATION_CELL = { tagName: 'SPAN', isContentEditable: true }

function enterIn(target: object, mods: Partial<ChordEvent> = {}) {
  const preventDefault = vi.fn()
  const event: ChordEvent = { code: 'Enter', target, preventDefault, ...mods }
  return { event, preventDefault }
}

describe('Shift+Enter gán lại cho editor.confirm_segment', () => {
  it('xác nhận câu ngay trong ô bản dịch khi đi qua installCommands thật', async () => {
    vi.resetModules()
    const commands = await import('../../src/commands')
    const confirmSegment = vi.fn()
    const keymap = commands.installCommands({
      isMac: true,
      setMode: () => {},
      confirmSegment,
      bindings: { 'editor.confirm_segment': ['Shift+Enter'], 'library.continue_translation': [] },
    })
    const { event, preventDefault } = enterIn(TRANSLATION_CELL, { shiftKey: true })

    expect(keymap.handle(event)).toBe(true)
    expect(confirmSegment).toHaveBeenCalledOnce()
    expect(preventDefault).toHaveBeenCalledOnce()
  })

  it('không xác nhận khi bộ gõ đang dựng chữ', async () => {
    vi.resetModules()
    const commands = await import('../../src/commands')
    const confirmSegment = vi.fn()
    const keymap = commands.installCommands({
      isMac: true,
      setMode: () => {},
      confirmSegment,
      bindings: { 'editor.confirm_segment': ['Shift+Enter'], 'library.continue_translation': [] },
    })

    expect(keymap.handle(enterIn(TRANSLATION_CELL, { shiftKey: true, isComposing: true }).event)).toBe(false)
    expect(confirmSegment).not.toHaveBeenCalled()
  })

  it('không xác nhận khi đang gõ trong một ô input ngoài lưới, như ô thêm thuật ngữ', async () => {
    vi.resetModules()
    const commands = await import('../../src/commands')
    const confirmSegment = vi.fn()
    const keymap = commands.installCommands({
      isMac: true,
      setMode: () => {},
      confirmSegment,
      bindings: { 'editor.confirm_segment': ['Shift+Enter'], 'library.continue_translation': [] },
    })
    const { event, preventDefault } = enterIn({ tagName: 'INPUT', type: 'text' }, { shiftKey: true })

    expect(keymap.handle(event)).toBe(false)
    expect(confirmSegment).not.toHaveBeenCalled()
    expect(preventDefault).not.toHaveBeenCalled()
  })

  it('với bộ phím mặc định, Shift+Enter trong ô bản dịch vẫn để ô xuống dòng', async () => {
    vi.resetModules()
    const commands = await import('../../src/commands')
    const confirmSegment = vi.fn()
    const continueCurrentLibraryTranslation = vi.fn()
    const keymap = commands.installCommands({ isMac: true, setMode: () => {}, confirmSegment, continueCurrentLibraryTranslation })
    const { event, preventDefault } = enterIn(TRANSLATION_CELL, { shiftKey: true })

    expect(keymap.handle(event)).toBe(false)
    expect(confirmSegment).not.toHaveBeenCalled()
    expect(continueCurrentLibraryTranslation).not.toHaveBeenCalled()
    expect(preventDefault).not.toHaveBeenCalled()
  })
})

describe('chỉ đúng Shift+Enter của lệnh khai cờ mới vượt vùng gõ', () => {
  function keymapWith(chord: string, firesInEditingHost: boolean) {
    const registry = createRegistry()
    const run = vi.fn()
    registry.register({ id: 'x.confirm', labelKey: 'command.x.confirm', run, keys: [chord], firesInEditingHost })
    return { keymap: createKeymap(registry, { isMac: true }), run }
  }

  it('Enter trần của lệnh có cờ vẫn nhường ô bản dịch để xuống dòng', () => {
    const { keymap, run } = keymapWith('Enter', true)
    const { event, preventDefault } = enterIn(TRANSLATION_CELL)

    expect(keymap.handle(event)).toBe(false)
    expect(run).not.toHaveBeenCalled()
    expect(preventDefault).not.toHaveBeenCalled()
  })

  it('Alt+Enter của lệnh có cờ vẫn nhường ô bản dịch', () => {
    const { keymap, run } = keymapWith('Alt+Enter', true)

    expect(keymap.handle(enterIn(TRANSLATION_CELL, { altKey: true }).event)).toBe(false)
    expect(run).not.toHaveBeenCalled()
  })

  it('Alt+Shift+Enter của lệnh có cờ vẫn nhường ô bản dịch', () => {
    const { keymap, run } = keymapWith('Alt+Shift+Enter', true)

    expect(keymap.handle(enterIn(TRANSLATION_CELL, { altKey: true, shiftKey: true }).event)).toBe(false)
    expect(run).not.toHaveBeenCalled()
  })

  it('Shift+Enter của lệnh không khai cờ vẫn nhường ô bản dịch', () => {
    const { keymap, run } = keymapWith('Shift+Enter', false)

    expect(keymap.handle(enterIn(TRANSLATION_CELL, { shiftKey: true }).event)).toBe(false)
    expect(run).not.toHaveBeenCalled()
  })

  it('Shift+Enter của lệnh có cờ chạy trong ô bản dịch', () => {
    const { keymap, run } = keymapWith('Shift+Enter', true)

    expect(keymap.handle(enterIn(TRANSLATION_CELL, { shiftKey: true }).event)).toBe(true)
    expect(run).toHaveBeenCalledOnce()
  })
})

describe('hợp âm không ⌘ của lệnh có cờ trong ô bản dịch', () => {
  function keymapWith(chord: string, flag = true) {
    const registry = createRegistry()
    const run = vi.fn()
    registry.register({ id: 'x.go', labelKey: 'command.x.go', run, keys: [chord], firesInEditingHost: flag })
    return { keymap: createKeymap(registry, { isMac: true }), run }
  }
  const press = (target: object, code: string, mods: Partial<ChordEvent> = {}) => {
    const preventDefault = vi.fn()
    return { event: { code, target, preventDefault, ...mods } as ChordEvent, preventDefault }
  }

  it('R1: F2 chạy và chặn mặc định', () => {
    const { keymap, run } = keymapWith('F2')
    const { event, preventDefault } = press(TRANSLATION_CELL, 'F2')
    expect(keymap.handle(event)).toBe(true)
    expect(run).toHaveBeenCalledOnce()
    expect(preventDefault).toHaveBeenCalledOnce()
  })

  it('R2: Alt+ArrowRight chạy', () => {
    const { keymap, run } = keymapWith('Alt+ArrowRight')
    expect(keymap.handle(press(TRANSLATION_CELL, 'ArrowRight', { altKey: true }).event)).toBe(true)
    expect(run).toHaveBeenCalledOnce()
  })

  it('R3: Alt+Shift+ArrowDown nhường ô', () => {
    const { keymap, run } = keymapWith('Alt+Shift+ArrowDown')
    expect(keymap.handle(press(TRANSLATION_CELL, 'ArrowDown', { altKey: true, shiftKey: true }).event)).toBe(false)
    expect(run).not.toHaveBeenCalled()
  })

  it('R4: Alt+N nhường ô', () => {
    const { keymap, run } = keymapWith('Alt+N')
    expect(keymap.handle(press(TRANSLATION_CELL, 'KeyN', { altKey: true }).event)).toBe(false)
    expect(run).not.toHaveBeenCalled()
  })

  it('R5: lệnh không cờ, F2 trong ô nhường, ngoài ô chạy', () => {
    const { keymap, run } = keymapWith('F2', false)
    expect(keymap.handle(press(TRANSLATION_CELL, 'F2').event)).toBe(false)
    expect(run).not.toHaveBeenCalled()
    expect(keymap.handle(press({ tagName: 'DIV', isContentEditable: false }, 'F2').event)).toBe(true)
    expect(run).toHaveBeenCalledOnce()
  })

  it('R6: ô input ngoài lưới nhường', () => {
    const { keymap, run } = keymapWith('F2')
    expect(keymap.handle(press({ tagName: 'INPUT', type: 'text' }, 'F2').event)).toBe(false)
    expect(run).not.toHaveBeenCalled()
  })

  it('R7: IME đang dựng chữ thì không chạy', () => {
    const { keymap, run } = keymapWith('F2')
    expect(keymap.handle(press(TRANSLATION_CELL, 'F2', { isComposing: true }).event)).toBe(false)
    expect(run).not.toHaveBeenCalled()
  })

  it('R1 qua installCommands thật: F2 gán cho editor.next_unconfirmed', async () => {
    vi.resetModules()
    const commands = await import('../../src/commands')
    const nextUnconfirmed = vi.fn()
    const keymap = commands.installCommands({
      isMac: true,
      setMode: () => {},
      goToNextUnconfirmed: nextUnconfirmed,
      bindings: { 'editor.next_unconfirmed': ['F2'], 'library.continue_translation': [] },
    } as never)
    const { event, preventDefault } = press(TRANSLATION_CELL, 'F2')
    expect(keymap.handle(event)).toBe(true)
    expect(nextUnconfirmed).toHaveBeenCalledOnce()
    expect(preventDefault).toHaveBeenCalledOnce()
  })
})
