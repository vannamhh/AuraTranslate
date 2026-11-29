/**
 * Adapter một câu của AD-70: mảnh `{variant, text}` sai hình dạng bị bỏ, danh sách bản sai hình
 * dạng là lỗi, và `siblingTexts` lên dây đúng tên (`null` khi vắng).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const invokeMock = vi.fn()
const channels: { onmessage: (value: never) => void }[] = []

vi.mock('@tauri-apps/api/core', () => ({
  invoke: (...args: unknown[]) => invokeMock(...args),
  Channel: class {
    onmessage: (value: never) => void = () => undefined
    constructor() {
      channels.push(this)
    }
  },
}))

async function fresh() {
  vi.resetModules()
  invokeMock.mockReset()
  channels.length = 0
  const aitranslate = await import('../../src/config/aitranslate')
  const segment = await import('../../src/config/segment')
  return { aitranslate, segment }
}

const VARIANT = { index: 1, text: 'Xin chào', maybe_truncated: false, has_han: false }

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  vi.spyOn(console, 'info').mockImplementation(() => undefined)
})

afterEach(() => {
  vi.restoreAllMocks()
  Reflect.deleteProperty(window, '__TAURI_INTERNALS__')
})

describe('mảnh chữ của lượt một câu', () => {
  it('chỉ khung {variant 1..3, text} tới được onPiece; khung sai hình dạng bị bỏ và ghi log', async () => {
    const { aitranslate } = await fresh()
    invokeMock.mockImplementation(async () => {
      const send = channels[0].onmessage
      send({ variant: 1, text: 'a' } as never)
      send('chữ trơn' as never)
      send({ variant: 0, text: 'b' } as never)
      send({ variant: 4, text: 'c' } as never)
      send({ variant: 1.5, text: 'd' } as never)
      send({ variant: 2 } as never)
      send({ text: 'e' } as never)
      send({ variant: 3, text: 'f' } as never)
      return { state: 'done', usage: null, variants: [VARIANT] }
    })
    const pieces: unknown[] = []

    await aitranslate.runAiTranslateSegment(1, null, (piece) => pieces.push(piece))

    expect(pieces).toEqual([{ variant: 1, text: 'a' }, { variant: 3, text: 'f' }])
    expect(console.error).toHaveBeenCalledTimes(6)
  })

  it('Done với chỉ số ngoài 1..3, hoặc thiếu một trường của bản ⇒ lỗi không rõ, không giá trị', async () => {
    const { aitranslate } = await fresh()
    for (const bad of [
      { ...VARIANT, index: 4 },
      { ...VARIANT, index: 0 },
      { index: 1, text: 'x', maybe_truncated: false },
      { index: 1, text: 'x', has_han: false },
    ]) {
      invokeMock.mockResolvedValueOnce({ state: 'done', usage: null, variants: [bad] })
      const result = await aitranslate.runAiTranslateSegment(1, null, () => undefined)
      expect(result.value).toBeNull()
      expect(result.error).toEqual(aitranslate.UNKNOWN_IPC_ERROR)
    }
  })

  it('Cancelled mang danh sách bản, kể cả danh sách rỗng', async () => {
    const { aitranslate } = await fresh()
    invokeMock.mockResolvedValueOnce({ state: 'cancelled', variants: [] })
    expect((await aitranslate.runAiTranslateSegment(1, null, () => undefined)).value).toEqual({
      state: 'cancelled',
      variants: [],
    })
  })
})

describe('promoteAiTranslation gửi siblingTexts', () => {
  const OUTCOME = {
    segment_id: 5,
    target_text: 'B',
    translation_origin: 'other',
    status: 'draft',
    needs_confirmation: false,
    unsigned_draft: null,
    chapter_started: false,
  }

  it('có danh sách ⇒ `siblingTexts` là mảng đó, theo thứ tự', async () => {
    const { segment } = await fresh()
    invokeMock.mockResolvedValue(OUTCOME)
    await segment.promoteAiTranslation(5, 'B', false, undefined, ['A', 'B', 'C'])
    const [command, payload] = invokeMock.mock.calls[0] as [string, Record<string, unknown>]
    expect(command).toBe('promote_ai_translation')
    expect(payload).toEqual({ segmentId: 5, targetText: 'B', force: false, sourceHash: null, siblingTexts: ['A', 'B', 'C'] })
  })

  it('vắng danh sách (kết quả lô, xác nhận force) ⇒ `siblingTexts: null`', async () => {
    const { segment } = await fresh()
    invokeMock.mockResolvedValue(OUTCOME)
    await segment.promoteAiTranslation(5, 'B', true)
    await segment.promoteAiTranslation(5, 'B', false, 'h5')
    expect((invokeMock.mock.calls[0] as [string, Record<string, unknown>])[1].siblingTexts).toBeNull()
    expect((invokeMock.mock.calls[1] as [string, Record<string, unknown>])[1]).toMatchObject({
      sourceHash: 'h5',
      siblingTexts: null,
    })
  })
})
