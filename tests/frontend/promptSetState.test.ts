/**
 * State của mục **bộ prompt theo thể loại** — Story 4.4, FR69, Phase 4a (lớp dữ liệu, không
 * `.vue`).
 *
 * ⚠️ Cùng khuôn `aiConfigState.test.ts`: `config/promptset.ts` là biên IPC, giả lập bằng
 * `vi.mock`, không gọi `@tauri-apps/api` thật.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SEED_GENRES, seedGenres } from './support/genreSeed'

const promptSetListMock = vi.fn()
const promptSetCreateMock = vi.fn()
const promptSetRenameMock = vi.fn()
const promptSetUpdateBodyMock = vi.fn()
const promptSetDeleteMock = vi.fn()
const promptSetExportMock = vi.fn()
const promptSetChoiceGetMock = vi.fn()
const promptSetChoiceSetMock = vi.fn()

vi.mock('../../src/config/promptset', () => ({
  promptSetList: (...args: unknown[]) => promptSetListMock(...args),
  promptSetCreate: (...args: unknown[]) => promptSetCreateMock(...args),
  promptSetRename: (...args: unknown[]) => promptSetRenameMock(...args),
  promptSetUpdateBody: (...args: unknown[]) => promptSetUpdateBodyMock(...args),
  promptSetDelete: (...args: unknown[]) => promptSetDeleteMock(...args),
  promptSetExport: (...args: unknown[]) => promptSetExportMock(...args),
  promptSetChoiceGet: (...args: unknown[]) => promptSetChoiceGetMock(...args),
  promptSetChoiceSet: (...args: unknown[]) => promptSetChoiceSetMock(...args),
}))

/** Nạp lại module mỗi ca — state là module-level singleton, cùng lý do `freshState` của
 * `aiConfigState.test.ts`. */
async function freshState() {
  vi.resetModules()
  await seedGenres()
  return import('../../src/promptSetState')
}

function emptySets() {
  return []
}

function makeSet(
  over: Partial<{
    id: number
    name: string
    body: string
    tier: 'global' | 'work'
    shadowed_body: string | null
    shadowed_id: number | null
  }> = {},
) {
  return {
    id: 1,
    name: 'Xianxia',
    body: '{{glossary_terms}}',
    tier: 'global' as const,
    shadowed_body: null,
    shadowed_id: null,
    ...over,
  }
}

beforeEach(() => {
  promptSetListMock.mockReset()
  promptSetCreateMock.mockReset()
  promptSetRenameMock.mockReset()
  promptSetUpdateBodyMock.mockReset()
  promptSetDeleteMock.mockReset()
  promptSetExportMock.mockReset()
  promptSetChoiceGetMock.mockReset()
  promptSetChoiceSetMock.mockReset()
  promptSetListMock.mockResolvedValue({ sets: emptySets(), workTierAvailable: false, variables: [], error: null })
  promptSetCreateMock.mockResolvedValue({ id: 1, warnings: { unknown_markers: [], glossary_terms_missing: false }, error: null })
  promptSetRenameMock.mockResolvedValue(null)
  promptSetUpdateBodyMock.mockResolvedValue({ warnings: { unknown_markers: [], glossary_terms_missing: false }, error: null })
  promptSetDeleteMock.mockResolvedValue(null)
  promptSetExportMock.mockResolvedValue({ outcome: 'done', path: '/tmp/x.prompt.md' })
  promptSetChoiceGetMock.mockResolvedValue({ name: null, error: null })
  promptSetChoiceSetMock.mockResolvedValue(null)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('isPromptSetNameValid — hàm THUẦN, đọc lại đúng ràng buộc phía Rust (validate_name)', () => {
  it('rỗng hoặc chỉ khoảng trắng ⇒ false', async () => {
    const { isPromptSetNameValid } = await freshState()
    expect(isPromptSetNameValid('')).toBe(false)
    expect(isPromptSetNameValid('   ')).toBe(false)
    expect(isPromptSetNameValid('\t')).toBe(false)
    expect(isPromptSetNameValid('\u{3000}')).toBe(false) // I/O Matrix spec 4.4 "Blank-ish name"
  })

  it('chuỗi có nội dung, kể cả mang khoảng trắng biên ⇒ true', async () => {
    const { isPromptSetNameValid } = await freshState()
    expect(isPromptSetNameValid('Xianxia')).toBe(true)
    expect(isPromptSetNameValid('  Journalism  ')).toBe(true)
  })
})

describe('loadPromptSets — nạp danh sách, chỉ lượt MỚI NHẤT được ghi kết quả', () => {
  it('nạp sets và workTierAvailable từ response', async () => {
    promptSetListMock.mockResolvedValue({
      sets: [makeSet({ id: 1, name: 'Xianxia' }), makeSet({ id: 2, name: 'Journalism' })],
      workTierAvailable: true,
      error: null,
    })
    const { loadPromptSets, promptSets, promptSetWorkTierAvailable, promptSetLoadError } = await freshState()

    await loadPromptSets()

    expect(promptSets.value).toHaveLength(2)
    expect(promptSetWorkTierAvailable.value).toBe(true)
    expect(promptSetLoadError.value).toBeNull()
    expect(promptSetListMock).toHaveBeenCalledWith('translate')
  })

  it('lượt đọc trượt ⇒ lỗi hiện qua promptSetLoadError, danh sách cũ giữ nguyên', async () => {
    promptSetListMock.mockResolvedValueOnce({
      sets: [makeSet({ id: 1, name: 'Xianxia' })],
      workTierAvailable: false,
      error: null,
    })
    const err = { code: 'store.open_failed', message_key: 'err.store.open_failed', params: {}, retryable: false }
    promptSetListMock.mockResolvedValueOnce({ sets: null, workTierAvailable: false, error: err })
    const { loadPromptSets, promptSets, promptSetLoadError } = await freshState()

    await loadPromptSets()
    await loadPromptSets()

    expect(promptSetLoadError.value).toEqual(err)
    expect(promptSets.value).toHaveLength(1) // danh sách của lượt thành công trước đó không bị xoá
  })

  it('một lượt tải CŨ trả về SAU một lượt MỚI hơn không được ghi đè state', async () => {
    let resolveFirst: (value: unknown) => void = () => {}
    promptSetListMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirst = resolve
        }),
    )
    promptSetListMock.mockResolvedValueOnce({
      sets: [makeSet({ id: 2, name: 'Journalism' })],
      workTierAvailable: true,
      error: null,
    })
    const { loadPromptSets, promptSets } = await freshState()

    const first = loadPromptSets() // treo
    const second = loadPromptSets() // hoàn tất trước
    await second
    expect(promptSets.value).toHaveLength(1)
    expect(promptSets.value[0]?.name).toBe('Journalism')

    resolveFirst({ sets: [makeSet({ id: 1, name: 'Xianxia' })], workTierAvailable: false, error: null })
    await first

    // Lượt ĐẦU (cũ hơn) hoàn tất SAU nhưng không được thắng lượt thứ hai (mới hơn).
    expect(promptSets.value).toHaveLength(1)
    expect(promptSets.value[0]?.name).toBe('Journalism')
  })
})

describe('promptSetsHaveLoaded / promptSetListError — chưa nạp khác nạp xong rỗng khác nạp lỗi', () => {
  it('chưa nạp lần nào ⇒ chưa nạp xong, danh sách rỗng', async () => {
    const { promptSetsHaveLoaded, promptSets, promptSetListError } = await freshState()

    expect(promptSetsHaveLoaded.value).toBe(false)
    expect(promptSets.value).toEqual([])
    expect(promptSetListError.value).toBeNull()
  })

  it('nạp thành công 0 bộ ⇒ đã nạp xong và vẫn rỗng', async () => {
    promptSetListMock.mockResolvedValue({ sets: [], workTierAvailable: false, error: null })
    const { loadPromptSets, promptSetsHaveLoaded, promptSets } = await freshState()

    await loadPromptSets()

    expect(promptSetsHaveLoaded.value).toBe(true)
    expect(promptSets.value).toEqual([])
  })

  it('nạp lỗi ⇒ lỗi riêng của danh sách dịch, chưa nạp xong; nạp lại thành công xoá lỗi', async () => {
    const err = { code: 'store.open_failed', message_key: 'err.store.open_failed', params: {}, retryable: false }
    promptSetListMock.mockResolvedValueOnce({ sets: null, workTierAvailable: false, error: err })
    promptSetListMock.mockResolvedValueOnce({ sets: [], workTierAvailable: false, error: null })
    const { loadPromptSets, promptSetsHaveLoaded, promptSetListError } = await freshState()

    await loadPromptSets()
    expect(promptSetListError.value).toEqual(err)
    expect(promptSetsHaveLoaded.value).toBe(false)

    await loadPromptSets()
    expect(promptSetListError.value).toBeNull()
    expect(promptSetsHaveLoaded.value).toBe(true)
  })
})

describe('shadowed_body — Quyết định #1: bộ Global bị che vẫn hiện', () => {
  it('hàng Work mang shadowed_body của bộ Global cùng tên', async () => {
    promptSetListMock.mockResolvedValue({
      sets: [makeSet({ id: 5, name: 'Xianxia', tier: 'work', body: 'than-work', shadowed_body: 'than-global' })],
      workTierAvailable: true,
      error: null,
    })
    const { loadPromptSets, promptSetByName } = await freshState()

    await loadPromptSets()

    const set = promptSetByName('Xianxia')
    expect(set?.tier).toBe('work')
    expect(set?.shadowed_body).toBe('than-global')
  })
})

describe('promptSetById / promptSetByName — hàm truy cập', () => {
  it('trả về bộ khớp, hoặc null nếu không có', async () => {
    promptSetListMock.mockResolvedValue({
      sets: [makeSet({ id: 7, name: 'Xianxia' })],
      workTierAvailable: false,
      error: null,
    })
    const { loadPromptSets, promptSetById, promptSetByName } = await freshState()
    await loadPromptSets()

    expect(promptSetById(7)?.name).toBe('Xianxia')
    expect(promptSetById(999)).toBeNull()
    expect(promptSetByName('Xianxia')?.id).toBe(7)
    expect(promptSetByName('KhongTonTai')).toBeNull()
  })
})

describe('createPromptSet — re-validate trước khi gọi IPC, thành công ⇒ nạp lại danh sách', () => {
  it('tên rỗng/toàn khoảng trắng ⇒ 0 lượt promptSetCreate', async () => {
    const { createPromptSet } = await freshState()

    await createPromptSet('global', '   ', 'than bai')

    expect(promptSetCreateMock).not.toHaveBeenCalled()
  })

  it('tên hợp lệ ⇒ gọi promptSetCreate với tên ĐÃ TRIM, rồi nạp lại danh sách', async () => {
    const { createPromptSet } = await freshState()
    promptSetListMock.mockClear()

    await createPromptSet('work', '  Xianxia  ', '{{glossary_terms}}')

    expect(promptSetCreateMock).toHaveBeenCalledTimes(1)
    expect(promptSetCreateMock).toHaveBeenCalledWith('work', 'translate', 'Xianxia', '{{glossary_terms}}')
    expect(promptSetListMock).toHaveBeenCalledTimes(1) // đọc lại sau lượt tạo thành công
  })

  it('lượt tạo TRƯỢT ⇒ IpcError hiện qua promptSetActionError, KHÔNG nạp lại danh sách', async () => {
    const err = { code: 'prompt_set.name_taken', message_key: 'err.prompt_set.name_taken', params: { name: 'Xianxia' }, retryable: false }
    promptSetCreateMock.mockResolvedValue({ id: null, warnings: null, error: err })
    const { createPromptSet, promptSetActionError } = await freshState()
    promptSetListMock.mockClear()

    await createPromptSet('global', 'Xianxia', 'than')

    expect(promptSetActionError.value).toEqual(err)
    expect(promptSetListMock).not.toHaveBeenCalled()
  })

  it('Quyết định #3: thân mang token lạ ⇒ lượt THÀNH CÔNG, cảnh báo hiện qua promptSetActionWarnings, KHÔNG phải một lỗi', async () => {
    promptSetCreateMock.mockResolvedValue({
      id: 3,
      warnings: { unknown_markers: ['{{glosary_terms}}'], glossary_terms_missing: true },
      error: null,
    })
    const { createPromptSet, promptSetActionError, promptSetActionWarnings } = await freshState()

    await createPromptSet('global', 'Xianxia', 'Dung {{glosary_terms}} thay vi ten dung.')

    expect(promptSetActionError.value).toBeNull()
    expect(promptSetActionWarnings.value).toEqual({ unknown_markers: ['{{glosary_terms}}'], glossary_terms_missing: true })
  })

  it('đang bận (busy) ⇒ một lượt gọi thứ hai là no-op (khoá tái nhập)', async () => {
    let resolveCreate: (value: unknown) => void = () => {}
    promptSetCreateMock.mockReturnValue(
      new Promise((resolve) => {
        resolveCreate = resolve
      }),
    )
    const { createPromptSet } = await freshState()

    const first = createPromptSet('global', 'Xianxia', 'than')
    await createPromptSet('global', 'Journalism', 'than khac') // lượt thứ hai trong lúc lượt đầu còn treo

    expect(promptSetCreateMock).toHaveBeenCalledTimes(1)
    resolveCreate({ id: 1, warnings: { unknown_markers: [], glossary_terms_missing: false }, error: null })
    await first
  })
})

describe('renamePromptSet — re-validate tên mới, thành công ⇒ nạp lại, vứt cảnh báo cũ', () => {
  it('tên mới rỗng ⇒ 0 lượt promptSetRename', async () => {
    const { renamePromptSet } = await freshState()

    await renamePromptSet('global', 1, '')

    expect(promptSetRenameMock).not.toHaveBeenCalled()
  })

  it('tên mới hợp lệ ⇒ gọi với tên ĐÃ TRIM rồi nạp lại danh sách', async () => {
    const { renamePromptSet } = await freshState()
    promptSetListMock.mockClear()

    await renamePromptSet('work', 5, '  Ten Moi  ')

    expect(promptSetRenameMock).toHaveBeenCalledWith('work', 'translate', 5, 'Ten Moi')
    expect(promptSetListMock).toHaveBeenCalledTimes(1)
  })

  it('lượt đổi tên TRƯỢT ⇒ IpcError hiện qua promptSetActionError', async () => {
    const err = { code: 'prompt_set.not_found', message_key: 'err.prompt_set.not_found', params: {}, retryable: false }
    promptSetRenameMock.mockResolvedValue(err)
    const { renamePromptSet, promptSetActionError } = await freshState()

    await renamePromptSet('global', 1, 'Ten Moi')

    expect(promptSetActionError.value).toEqual(err)
  })

  it('vứt cảnh báo của một lượt Tạo/Sửa thân TRƯỚC đó — đổi tên không mang thân', async () => {
    promptSetCreateMock.mockResolvedValue({
      id: 1,
      warnings: { unknown_markers: ['{{foo}}'], glossary_terms_missing: true },
      error: null,
    })
    const { createPromptSet, renamePromptSet, promptSetActionWarnings } = await freshState()
    await createPromptSet('global', 'Xianxia', '{{foo}}')
    expect(promptSetActionWarnings.value).not.toBeNull()

    await renamePromptSet('global', 1, 'Ten Moi')

    expect(promptSetActionWarnings.value).toBeNull()
  })
})

describe('updatePromptSetBody — KHÔNG re-validate (Quyết định #3: thân không bao giờ bị từ chối)', () => {
  it('gọi promptSetUpdateBody dù thân rỗng, rồi nạp lại danh sách', async () => {
    const { updatePromptSetBody } = await freshState()
    promptSetListMock.mockClear()

    await updatePromptSetBody('global', 1, '')

    expect(promptSetUpdateBodyMock).toHaveBeenCalledWith('global', 'translate', 1, '')
    expect(promptSetListMock).toHaveBeenCalledTimes(1)
  })

  it('cảnh báo thiếu {{glossary_terms}} ⇒ lượt THÀNH CÔNG, hiện qua promptSetActionWarnings', async () => {
    promptSetUpdateBodyMock.mockResolvedValue({
      warnings: { unknown_markers: [], glossary_terms_missing: true },
      error: null,
    })
    const { updatePromptSetBody, promptSetActionError, promptSetActionWarnings } = await freshState()

    await updatePromptSetBody('global', 1, '{{source_segment}} khong co thuat ngu.')

    expect(promptSetActionError.value).toBeNull()
    expect(promptSetActionWarnings.value).toEqual({ unknown_markers: [], glossary_terms_missing: true })
  })

  it('lượt sửa thân TRƯỢT ⇒ IpcError hiện qua promptSetActionError', async () => {
    const err = { code: 'prompt_set.not_found', message_key: 'err.prompt_set.not_found', params: {}, retryable: false }
    promptSetUpdateBodyMock.mockResolvedValue({ warnings: null, error: err })
    const { updatePromptSetBody, promptSetActionError } = await freshState()

    await updatePromptSetBody('global', 1, 'than moi')

    expect(promptSetActionError.value).toEqual(err)
  })
})

describe('deletePromptSet — thành công ⇒ nạp lại (bộ Global bị che hết bị che nếu có)', () => {
  it('gọi promptSetDelete rồi nạp lại danh sách', async () => {
    const { deletePromptSet } = await freshState()
    promptSetListMock.mockClear()

    await deletePromptSet('work', 5)

    expect(promptSetDeleteMock).toHaveBeenCalledWith('work', 'translate', 5)
    expect(promptSetListMock).toHaveBeenCalledTimes(1)
  })

  it('lượt xoá TRƯỢT ⇒ IpcError hiện qua promptSetActionError, KHÔNG nạp lại', async () => {
    const err = { code: 'prompt_set.not_found', message_key: 'err.prompt_set.not_found', params: {}, retryable: false }
    promptSetDeleteMock.mockResolvedValue(err)
    const { deletePromptSet, promptSetActionError } = await freshState()
    promptSetListMock.mockClear()

    await deletePromptSet('global', 1)

    expect(promptSetActionError.value).toEqual(err)
    expect(promptSetListMock).not.toHaveBeenCalled()
  })
})

describe('busy — MỘT cờ dùng chung cho bốn thao tác ghi, canh CẢ BỐN chiều', () => {
  it('lượt Tạo còn treo ⇒ một lượt Xoá gọi giữa chừng là no-op', async () => {
    let resolveCreate: (value: unknown) => void = () => {}
    promptSetCreateMock.mockReturnValue(
      new Promise((resolve) => {
        resolveCreate = resolve
      }),
    )
    const { createPromptSet, deletePromptSet } = await freshState()

    const pendingCreate = createPromptSet('global', 'Xianxia', 'than')
    await deletePromptSet('global', 1)

    expect(promptSetDeleteMock).not.toHaveBeenCalled()
    resolveCreate({ id: 1, warnings: { unknown_markers: [], glossary_terms_missing: false }, error: null })
    await pendingCreate
  })
})

describe('selectedPromptSetName — trạng thái CỤC BỘ cho bảng AI Translation, 0 lượt IPC', () => {
  it('setSelectedPromptSetName bỏ qua một tên KHÔNG có trong danh sách đã nạp', async () => {
    promptSetListMock.mockResolvedValue({ sets: [makeSet({ name: 'Xianxia' })], workTierAvailable: false, error: null })
    const { loadPromptSets, setSelectedPromptSetName, selectedPromptSetName } = await freshState()
    await loadPromptSets()

    setSelectedPromptSetName('KhongTonTai')

    expect(selectedPromptSetName.value).toBeNull()
  })

  it('setSelectedPromptSetName chấp nhận một tên CÓ trong danh sách, và null để bỏ chọn', async () => {
    promptSetListMock.mockResolvedValue({ sets: [makeSet({ name: 'Xianxia' })], workTierAvailable: false, error: null })
    const { loadPromptSets, setSelectedPromptSetName, selectedPromptSetName, selectedPromptSet } = await freshState()
    await loadPromptSets()

    setSelectedPromptSetName('Xianxia')
    expect(selectedPromptSetName.value).toBe('Xianxia')
    expect(selectedPromptSet()?.name).toBe('Xianxia')

    setSelectedPromptSetName(null)
    expect(selectedPromptSetName.value).toBeNull()
  })

  it('một lượt loadPromptSets SAU đó không còn giải được tên đang chọn ⇒ tự bỏ chọn', async () => {
    promptSetListMock.mockResolvedValueOnce({ sets: [makeSet({ name: 'Xianxia' })], workTierAvailable: false, error: null })
    const { loadPromptSets, setSelectedPromptSetName, selectedPromptSetName } = await freshState()
    await loadPromptSets()
    setSelectedPromptSetName('Xianxia')
    expect(selectedPromptSetName.value).toBe('Xianxia')

    // Bộ "Xianxia" bị xoá ở nơi khác — lượt nạp lại kế tiếp không còn thấy nó.
    promptSetListMock.mockResolvedValueOnce({ sets: [makeSet({ id: 9, name: 'Journalism' })], workTierAvailable: false, error: null })
    await loadPromptSets()

    expect(selectedPromptSetName.value).toBeNull()
  })
})

describe('promptSetVariables — Phase 4c: nạp từ PromptSetListWire.variables, KHÔNG một mảng gõ tay ở tầng state', () => {
  it('loadPromptSets ghi promptSetVariables ĐÚNG những gì response trả — kể cả một danh sách KHÁC ba tên ratify thật, chứng minh state không tự khai lại danh sách của riêng nó', async () => {
    promptSetListMock.mockResolvedValue({
      sets: emptySets(),
      workTierAvailable: false,
      // Cố ý khác Ba biến ratify thật (glossary_terms/source_segment/tm_similar_segments) —
      // nếu `promptSetState.ts` từng giữ một bản chép tay riêng, ca này sẽ đỏ vì state sẽ
      // không phản chiếu ĐÚNG mảng giả này.
      variables: ['mock_alpha', 'mock_beta'],
      error: null,
    })
    const { loadPromptSets, promptSetVariables } = await freshState()

    await loadPromptSets()

    expect(promptSetVariables.value).toEqual(['mock_alpha', 'mock_beta'])
  })

  it('một lượt tải TRƯỢT không xoá danh sách biến CŨ đã nạp thành công trước đó', async () => {
    promptSetListMock.mockResolvedValueOnce({
      sets: emptySets(),
      workTierAvailable: false,
      variables: ['mock_alpha'],
      error: null,
    })
    const { loadPromptSets, promptSetVariables } = await freshState()
    await loadPromptSets()
    expect(promptSetVariables.value).toEqual(['mock_alpha'])

    const err = { code: 'store.open_failed', message_key: 'err.store.open_failed', params: {}, retryable: false }
    promptSetListMock.mockResolvedValueOnce({ sets: null, workTierAvailable: false, variables: null, error: err })
    await loadPromptSets()

    expect(promptSetVariables.value).toEqual(['mock_alpha'])
  })

  it('resetPromptSets vứt danh sách biến về rỗng', async () => {
    promptSetListMock.mockResolvedValue({
      sets: emptySets(),
      workTierAvailable: false,
      variables: ['mock_alpha'],
      error: null,
    })
    const { loadPromptSets, resetPromptSets, promptSetVariables } = await freshState()
    await loadPromptSets()
    expect(promptSetVariables.value).toEqual(['mock_alpha'])

    resetPromptSets()

    expect(promptSetVariables.value).toEqual([])
  })
})

describe('resetPromptSets', () => {
  it('vứt toàn bộ state về mặc định', async () => {
    promptSetListMock.mockResolvedValue({ sets: [makeSet({ name: 'Xianxia' })], workTierAvailable: true, error: null })
    const err = { code: 'prompt_set.not_found', message_key: 'err.prompt_set.not_found', params: {}, retryable: false }
    promptSetDeleteMock.mockResolvedValue(err)
    const {
      loadPromptSets,
      setSelectedPromptSetName,
      deletePromptSet,
      resetPromptSets,
      promptSets,
      promptSetWorkTierAvailable,
      promptSetActionError,
      selectedPromptSetName,
    } = await freshState()

    await loadPromptSets()
    setSelectedPromptSetName('Xianxia')
    await deletePromptSet('global', 1) // để lại một IpcError trước khi reset
    expect(promptSets.value).toHaveLength(1)
    expect(promptSetActionError.value).toEqual(err)

    resetPromptSets()

    expect(promptSets.value).toEqual([])
    expect(promptSetWorkTierAvailable.value).toBe(false)
    expect(promptSetActionError.value).toBeNull()
    expect(selectedPromptSetName.value).toBeNull()
  })
})

describe('exportPromptSet — Story 4.5, mở hộp thoại LƯU trong Rust', () => {
  it('lượt thành công ghi path, không đụng exportError', async () => {
    const { exportPromptSet, promptSetExportError } = await freshState()
    await exportPromptSet('global', 1)
    expect(promptSetExportMock).toHaveBeenCalledWith('global', 'translate', 1)
    expect(promptSetExportError.value).toBeNull()
  })

  it('huỷ hộp thoại (outcome cancelled) không ghi lỗi nào', async () => {
    promptSetExportMock.mockResolvedValue({ outcome: 'cancelled' })
    const { exportPromptSet, promptSetExportError } = await freshState()
    await exportPromptSet('global', 1)
    expect(promptSetExportError.value).toBeNull()
  })

  it('lượt trượt ghi lỗi qua promptSetExportError', async () => {
    const err = { code: 'prompt_set.export_write_failed', message_key: 'err.prompt_set.export_write_failed', params: {}, retryable: false }
    promptSetExportMock.mockResolvedValue({ outcome: 'error', error: err })
    const { exportPromptSet, promptSetExportError } = await freshState()
    await exportPromptSet('global', 1)
    expect(promptSetExportError.value).toEqual(err)
  })

  it('resetPromptSets vứt exportError về null', async () => {
    const err = { code: 'prompt_set.export_write_failed', message_key: 'err.prompt_set.export_write_failed', params: {}, retryable: false }
    promptSetExportMock.mockResolvedValue({ outcome: 'error', error: err })
    const { exportPromptSet, resetPromptSets, promptSetExportError } = await freshState()
    await exportPromptSet('global', 1)
    expect(promptSetExportError.value).toEqual(err)

    resetPromptSets()

    expect(promptSetExportError.value).toBeNull()
  })

  it('bấm chồng khi cờ dùng chung đang bận thì bỏ qua, không gọi IPC', async () => {
    const { exportPromptSet } = await freshState()
    const { setGlossaryExchangeBusy } = await import('../../src/glossaryExchangeGate')
    setGlossaryExchangeBusy(true)

    await exportPromptSet('global', 1)

    expect(promptSetExportMock).not.toHaveBeenCalled()
    setGlossaryExchangeBusy(false)
  })
})

function deferred() {
  let resolve!: (value: unknown) => void
  const promise = new Promise<unknown>((r) => {
    resolve = r
  })
  return { promise, resolve }
}

describe('restorePromptSetForWork — bộ đã lưu ⇒ thể loại ⇒ không chọn', () => {
  function withSets(workTierAvailable: boolean, ...names: string[]) {
    promptSetListMock.mockResolvedValue({
      sets: names.map((name, i) => makeSet({ id: i + 1, name })),
      workTierAvailable,
      variables: [],
      error: null,
    })
  }
  function saved(name: string | null) {
    promptSetChoiceGetMock.mockResolvedValue({ name, error: null })
  }

  it('Nhớ qua khởi động lại: bộ đã lưu được chọn sẵn, không tự chọn', async () => {
    withSets(true, 'Tiên hiệp', 'Thời sự')
    saved('Thời sự')
    const { restorePromptSetForWork, selectedPromptSet } = await freshState()
    await restorePromptSetForWork('')
    expect(promptSetChoiceGetMock).toHaveBeenCalledTimes(1)
    expect(selectedPromptSet()?.name).toBe('Thời sự')
  })

  it('Đè thể loại: Tác phẩm Tiên hiệp có bộ "Tiên hiệp" nhưng đã lưu "Thời sự" ⇒ "Thời sự"', async () => {
    withSets(true, 'Tiên hiệp', 'Thời sự')
    saved('Thời sự')
    const { restorePromptSetForWork, selectedPromptSet } = await freshState()
    await restorePromptSetForWork('xianxia')
    expect(selectedPromptSet()?.name).toBe('Thời sự')
  })

  it('bộ đã lưu được chọn như lựa chọn tay: thêm mẫu cùng thể loại không đè nó', async () => {
    withSets(true, 'Thời sự')
    saved('Thời sự')
    const { restorePromptSetForWork, addPromptTemplates, selectedPromptSet } = await freshState()
    await restorePromptSetForWork('xianxia')
    withSets(true, 'Thời sự', 'Tiên hiệp')
    await addPromptTemplates('global', ['xianxia'])
    expect(selectedPromptSet()?.name).toBe('Thời sự')
  })

  it('tên đã lưu khớp sau trim, không phân biệt hoa thường', async () => {
    withSets(true, 'Thời Sự')
    saved('  thời sự ')
    const { restorePromptSetForWork, selectedPromptSet } = await freshState()
    await restorePromptSetForWork('')
    expect(selectedPromptSet()?.name).toBe('Thời Sự')
  })

  it('Chưa từng chọn tay: cột NULL ⇒ tự chọn theo thể loại và KHÔNG ghi xuống đĩa', async () => {
    withSets(true, 'Pháp lý')
    saved(null)
    const { restorePromptSetForWork, selectedPromptSet } = await freshState()
    await restorePromptSetForWork('legal')
    expect(selectedPromptSet()?.name).toBe('Pháp lý')
    expect(promptSetChoiceSetMock).not.toHaveBeenCalled()
  })

  it('thể loại tự thêm "Truyện ngắn" ⇒ tự chọn bộ cùng tên', async () => {
    withSets(true, 'Pháp lý', 'Truyện ngắn')
    saved(null)
    const { restorePromptSetForWork, selectedPromptSet } = await freshState()
    const { setGenreRows } = await import('../../src/genreState')
    setGenreRows([...SEED_GENRES, { id: 'g30', name: 'Truyện ngắn' }])
    await restorePromptSetForWork('g30')
    expect(selectedPromptSet()?.name).toBe('Truyện ngắn')
  })

  it('thể loại có sẵn đổi tên "Thời sự" → "Tin tức" ⇒ tự chọn theo tên mới, không theo tên cũ', async () => {
    withSets(true, 'Thời sự', 'Tin tức')
    saved(null)
    const { restorePromptSetForWork, selectedPromptSet } = await freshState()
    const { setGenreRows } = await import('../../src/genreState')
    setGenreRows(SEED_GENRES.map((g) => (g.id === 'news' ? { id: 'news', name: 'Tin tức' } : g)))
    await restorePromptSetForWork('news')
    expect(selectedPromptSet()?.name).toBe('Tin tức')
  })

  it('Mỗi Tác phẩm riêng: đổi qua lại A/B ⇒ mỗi bên đúng bộ của mình', async () => {
    withSets(true, 'Thời sự', 'Pháp lý')
    const { restorePromptSetForWork, selectedPromptSet } = await freshState()
    saved('Thời sự')
    await restorePromptSetForWork('')
    expect(selectedPromptSet()?.name).toBe('Thời sự')
    saved('Pháp lý')
    await restorePromptSetForWork('')
    expect(selectedPromptSet()?.name).toBe('Pháp lý')
    saved('Thời sự')
    await restorePromptSetForWork('')
    expect(selectedPromptSet()?.name).toBe('Thời sự')
  })

  it('lựa chọn tay của Tác phẩm A không rò sang Tác phẩm B chưa lưu gì', async () => {
    withSets(true, 'Thời sự', 'Pháp lý')
    const { restorePromptSetForWork, selectedPromptSet } = await freshState()
    saved('Thời sự')
    await restorePromptSetForWork('')
    saved(null)
    await restorePromptSetForWork('')
    expect(selectedPromptSet()).toBeNull()
    await restorePromptSetForWork('legal')
    expect(selectedPromptSet()?.name).toBe('Pháp lý')
  })

  it('Bộ đã lưu bị xoá: theo thể loại, không lỗi, không sửa tên đã lưu', async () => {
    withSets(true, 'Tiên hiệp')
    saved('Cũ')
    const { restorePromptSetForWork, selectedPromptSet, promptSetChoiceError, promptSetLoadError } = await freshState()
    await restorePromptSetForWork('xianxia')
    expect(selectedPromptSet()?.name).toBe('Tiên hiệp')
    expect(promptSetChoiceError.value).toBeNull()
    expect(promptSetLoadError.value).toBeNull()
    expect(promptSetChoiceSetMock).not.toHaveBeenCalled()
  })

  it('đọc cột lỗi: coi như chưa lưu, theo thể loại', async () => {
    withSets(true, 'Tiên hiệp')
    promptSetChoiceGetMock.mockResolvedValue({ name: null, error: { code: 'store.read_failed' } })
    const { restorePromptSetForWork, selectedPromptSet } = await freshState()
    await restorePromptSetForWork('xianxia')
    expect(selectedPromptSet()?.name).toBe('Tiên hiệp')
  })

  it('đọc cột lỗi: báo qua promptSetChoiceError rồi theo thể loại', async () => {
    withSets(true, 'Tiên hiệp')
    const err = { code: 'store.read_failed', message_key: 'err.store.read_failed', params: {}, retryable: false }
    promptSetChoiceGetMock.mockResolvedValue({ name: null, error: err })
    const { restorePromptSetForWork, selectedPromptSet, promptSetChoiceError } = await freshState()
    await restorePromptSetForWork('xianxia')
    expect(promptSetChoiceError.value).toEqual(err)
    expect(selectedPromptSet()?.name).toBe('Tiên hiệp')
  })

  it('một lượt tải khác bắt đầu trong lúc đọc cột: lượt mới vẫn khôi phục bộ đã lưu', async () => {
    withSets(true, 'Tiên hiệp', 'Thời sự')
    const read = deferred()
    promptSetChoiceGetMock.mockReturnValueOnce(read.promise)
    saved('Thời sự')
    const { restorePromptSetForWork, loadPromptSets, selectedPromptSet } = await freshState()
    const restore = restorePromptSetForWork('xianxia')
    await vi.waitFor(() => expect(promptSetChoiceGetMock).toHaveBeenCalledTimes(1))
    const panelLoad = loadPromptSets()
    read.resolve({ name: 'Thời sự', error: null })
    await restore
    await panelLoad
    expect(selectedPromptSet()?.name).toBe('Thời sự')
  })

  it('không có Tác phẩm (workTierAvailable false): cột không đọc được vẫn theo thể loại', async () => {
    withSets(false, 'Tiên hiệp')
    const { restorePromptSetForWork, selectedPromptSet } = await freshState()
    await restorePromptSetForWork('xianxia')
    expect(selectedPromptSet()?.name).toBe('Tiên hiệp')
  })

  it('selects the set whose name matches the genre label (trim, case-insensitive)', async () => {
    withSets(true, ' TIÊN HIỆP ', 'Khác nữa')
    const { restorePromptSetForWork, selectedPromptSet } = await freshState()
    await restorePromptSetForWork('xianxia')
    expect(selectedPromptSet()?.name).toBe(' TIÊN HIỆP ')
  })

  it('no match drops a selection made automatically', async () => {
    withSets(true, 'Tiên hiệp')
    const { restorePromptSetForWork, selectedPromptSet } = await freshState()
    await restorePromptSetForWork('xianxia')
    expect(selectedPromptSet()).not.toBeNull()
    await restorePromptSetForWork('wuxia')
    expect(selectedPromptSet()).toBeNull()
  })

  it('chưa lưu: thể loại vẫn đè lựa chọn tay của phiên (Tác phẩm khác); không khớp thì bỏ chọn', async () => {
    withSets(true, 'Tiên hiệp', 'Thủ công')
    const { restorePromptSetForWork, selectedPromptSet, setSelectedPromptSetName } = await freshState()
    await restorePromptSetForWork('')
    setSelectedPromptSetName('Thủ công')
    await restorePromptSetForWork('xianxia')
    expect(selectedPromptSet()?.name).toBe('Tiên hiệp')
    setSelectedPromptSetName('Thủ công')
    await restorePromptSetForWork('wuxia')
    expect(selectedPromptSet()).toBeNull()
  })

  it('a failed list load keeps the current selection', async () => {
    withSets(true, 'Tiên hiệp')
    const { restorePromptSetForWork, selectedPromptSet } = await freshState()
    await restorePromptSetForWork('xianxia')
    promptSetListMock.mockResolvedValue({ sets: null, workTierAvailable: false, variables: [], error: { code: 'x', message: 'x' } })
    await restorePromptSetForWork('wuxia')
    expect(selectedPromptSet()?.name).toBe('Tiên hiệp')
  })

  it('a newer load overtaking the restore load still applies the genre', async () => {
    const first = deferred()
    const panel = deferred()
    promptSetListMock.mockReturnValueOnce(first.promise)
    promptSetListMock.mockReturnValueOnce(panel.promise)
    const { restorePromptSetForWork, loadPromptSets, selectedPromptSet } = await freshState()
    const auto = restorePromptSetForWork('xianxia')
    const panelLoad = loadPromptSets()
    first.resolve({ sets: [], workTierAvailable: false, variables: [], error: null })
    await auto
    panel.resolve({ sets: [makeSet({ name: 'Tiên hiệp' })], workTierAvailable: false, variables: [], error: null })
    await panelLoad
    expect(selectedPromptSet()?.name).toBe('Tiên hiệp')
  })

  it('opens A then B leave B\'s match', async () => {
    const slowA = deferred()
    const sets = { sets: [makeSet({ id: 1, name: 'Tiên hiệp' }), makeSet({ id: 2, name: 'Kiếm hiệp' })], workTierAvailable: false, variables: [], error: null }
    promptSetListMock.mockReturnValueOnce(slowA.promise)
    promptSetListMock.mockResolvedValueOnce(sets)
    const { restorePromptSetForWork, selectedPromptSet } = await freshState()
    const a = restorePromptSetForWork('xianxia')
    const b = restorePromptSetForWork('wuxia')
    await b
    slowA.resolve(sets)
    await a
    expect(selectedPromptSet()?.name).toBe('Kiếm hiệp')
  })

  it('a latest load that errors clears the pending genre and leaves the selection alone', async () => {
    withSets(true, 'Tiên hiệp')
    const { restorePromptSetForWork, loadPromptSets, selectedPromptSet } = await freshState()
    await restorePromptSetForWork('xianxia')
    promptSetListMock.mockResolvedValueOnce({ sets: null, workTierAvailable: false, variables: [], error: { code: 'x', message: 'x' } })
    await restorePromptSetForWork('wuxia')
    withSets(true, 'Tiên hiệp', 'Kiếm hiệp')
    await loadPromptSets()
    expect(selectedPromptSet()?.name).toBe('Tiên hiệp')
  })
})

describe('setSelectedPromptSetName — lượt chọn tay ghi cột của Tác phẩm đang mở', () => {
  function withSets(workTierAvailable: boolean, ...names: string[]) {
    promptSetListMock.mockResolvedValue({
      sets: names.map((name, i) => makeSet({ id: i + 1, name })),
      workTierAvailable,
      variables: [],
      error: null,
    })
  }

  it('chọn tay khi có Tác phẩm ⇒ ghi đúng tên đó', async () => {
    withSets(true, 'Thời sự')
    const { loadPromptSets, setSelectedPromptSetName } = await freshState()
    await loadPromptSets()
    setSelectedPromptSetName('Thời sự')
    expect(promptSetChoiceSetMock).toHaveBeenCalledTimes(1)
    expect(promptSetChoiceSetMock).toHaveBeenCalledWith('Thời sự')
  })

  it('Bỏ chọn tay ("— Chưa chọn —") ⇒ ghi null; lần mở sau theo thể loại', async () => {
    withSets(true, 'Thời sự', 'Tiên hiệp')
    const { loadPromptSets, setSelectedPromptSetName, restorePromptSetForWork, selectedPromptSet } = await freshState()
    await loadPromptSets()
    setSelectedPromptSetName('Thời sự')
    setSelectedPromptSetName(null)
    expect(promptSetChoiceSetMock).toHaveBeenLastCalledWith(null)
    promptSetChoiceGetMock.mockResolvedValue({ name: null, error: null })
    await restorePromptSetForWork('xianxia')
    expect(selectedPromptSet()?.name).toBe('Tiên hiệp')
  })

  it('không có Tác phẩm ⇒ không ghi', async () => {
    withSets(false, 'Thời sự')
    const { loadPromptSets, setSelectedPromptSetName, selectedPromptSet } = await freshState()
    await loadPromptSets()
    setSelectedPromptSetName('Thời sự')
    expect(promptSetChoiceSetMock).not.toHaveBeenCalled()
    expect(selectedPromptSet()?.name).toBe('Thời sự')
  })

  it('tên lạ bị bỏ qua và không ghi', async () => {
    withSets(true, 'Thời sự')
    const { loadPromptSets, setSelectedPromptSetName, selectedPromptSet } = await freshState()
    await loadPromptSets()
    setSelectedPromptSetName('Không có')
    expect(promptSetChoiceSetMock).not.toHaveBeenCalled()
    expect(selectedPromptSet()).toBeNull()
  })

  it('Lỗi ghi: báo qua promptSetChoiceError, lựa chọn trong phiên giữ, không thử lại', async () => {
    withSets(true, 'Thời sự')
    const err = { code: 'store.write_failed', message_key: 'err.store.write_failed', params: {}, retryable: false }
    promptSetChoiceSetMock.mockResolvedValue(err)
    const { loadPromptSets, setSelectedPromptSetName, selectedPromptSet, promptSetChoiceError } = await freshState()
    await loadPromptSets()
    setSelectedPromptSetName('Thời sự')
    await vi.waitFor(() => expect(promptSetChoiceError.value).toEqual(err))
    expect(selectedPromptSet()?.name).toBe('Thời sự')
    expect(promptSetChoiceSetMock).toHaveBeenCalledTimes(1)
  })

  it('một lượt chọn tay thành công sau lỗi xoá lỗi cũ', async () => {
    withSets(true, 'Thời sự')
    const err = { code: 'store.write_failed', message_key: 'err.store.write_failed', params: {}, retryable: false }
    promptSetChoiceSetMock.mockResolvedValueOnce(err)
    const { loadPromptSets, setSelectedPromptSetName, promptSetChoiceError } = await freshState()
    await loadPromptSets()
    setSelectedPromptSetName('Thời sự')
    await vi.waitFor(() => expect(promptSetChoiceError.value).toEqual(err))
    setSelectedPromptSetName(null)
    await vi.waitFor(() => expect(promptSetChoiceError.value).toBeNull())
  })
})

describe('addPromptTemplates — ma trận I/O của thư viện mẫu', () => {
  function listOf(...rows: Array<Parameters<typeof makeSet>[0]>) {
    promptSetListMock.mockResolvedValue({
      sets: rows.map((r, i) => makeSet({ id: i + 1, ...r })),
      workTierAvailable: true,
      variables: [],
      error: null,
    })
  }
  const ioError = { warnings: null, error: { code: 'io.write', message_key: 'err.unknown', params: {}, retryable: false } }

  it('Thêm mẫu: tạo bộ mang nhãn thể loại và thân mẫu ở tầng đích', async () => {
    const { addPromptTemplates } = await freshState()
    const { PROMPT_TEMPLATES } = await import('../../src/promptTemplates')
    expect(await addPromptTemplates('global', ['xianxia'])).toBe(1)
    expect(promptSetCreateMock).toHaveBeenCalledWith('global', 'translate', 'Tiên hiệp', PROMPT_TEMPLATES.xianxia)
  })

  it('Đã có bộ trùng tên khác hoa thường/khoảng trắng: không tạo bộ thứ hai, mẫu khác vẫn tạo', async () => {
    listOf({ name: ' tiên hiệp ' })
    const { addPromptTemplates, loadPromptSets, promptTemplateExists } = await freshState()
    await loadPromptSets()
    expect(promptTemplateExists('global', 'xianxia')).toBe(true)
    expect(await addPromptTemplates('global', ['xianxia', 'wuxia'])).toBe(1)
    expect(promptSetCreateMock.mock.calls.map((c) => c[2])).toEqual(['Kiếm hiệp'])
  })

  it('bộ Tác phẩm che bộ Toàn cục cùng tên tính là đã có ở Toàn cục; tầng Tác phẩm chỉ đếm bộ Tác phẩm', async () => {
    listOf({ name: 'Tiên hiệp', tier: 'work', shadowed_body: 'x', shadowed_id: 9 }, { name: 'Kiếm hiệp', tier: 'global' })
    const { loadPromptSets, promptTemplateExists } = await freshState()
    await loadPromptSets()
    expect(promptTemplateExists('global', 'xianxia')).toBe(true)
    expect(promptTemplateExists('work', 'xianxia')).toBe(true)
    expect(promptTemplateExists('global', 'wuxia')).toBe(true)
    expect(promptTemplateExists('work', 'wuxia')).toBe(false)
  })

  it('name_taken ngoài dự kiến: bỏ qua mẫu đó, mẫu khác vẫn tạo, không báo lỗi', async () => {
    promptSetCreateMock.mockResolvedValueOnce({ warnings: null, error: { code: 'prompt_set.name_taken', message_key: 'err.unknown', params: {}, retryable: false } })
    const { addPromptTemplates, promptSetActionError } = await freshState()
    expect(await addPromptTemplates('global', ['xianxia', 'wuxia'])).toBe(1)
    expect(promptSetCreateMock).toHaveBeenCalledTimes(2)
    expect(promptSetActionError.value).toBeNull()
  })

  it('Tác phẩm đang mở, chưa chọn bộ: thêm mẫu cùng thể loại thì tự chọn ngay', async () => {
    const { addPromptTemplates, restorePromptSetForWork, selectedPromptSet } = await freshState()
    await restorePromptSetForWork('wuxia')
    expect(selectedPromptSet()).toBeNull()
    listOf({ name: 'Kiếm hiệp' })
    await addPromptTemplates('global', ['wuxia'])
    expect(selectedPromptSet()?.name).toBe('Kiếm hiệp')
  })

  it('Ice đã chọn tay: thêm mẫu trùng thể loại giữ nguyên bộ đã chọn', async () => {
    listOf({ name: 'X' })
    const { addPromptTemplates, restorePromptSetForWork, setSelectedPromptSetName, selectedPromptSet } = await freshState()
    await restorePromptSetForWork('wuxia')
    setSelectedPromptSetName('X')
    listOf({ name: 'X' }, { name: 'Kiếm hiệp' })
    await addPromptTemplates('global', ['wuxia'])
    expect(selectedPromptSet()?.name).toBe('X')
  })

  it('Lỗi ghi: báo lỗi, dừng, giữ các bộ đã tạo và vẫn nạp lại một lần', async () => {
    promptSetCreateMock.mockResolvedValueOnce({ id: 1, warnings: null, error: null }).mockResolvedValueOnce(ioError)
    const { addPromptTemplates, promptSetActionError } = await freshState()
    expect(await addPromptTemplates('global', ['xianxia', 'wuxia', 'legal'])).toBe(1)
    expect(promptSetCreateMock).toHaveBeenCalledTimes(2)
    expect(promptSetActionError.value?.code).toBe('io.write')
    expect(promptSetListMock).toHaveBeenCalledTimes(1)
  })

  it('nạp lại đúng một lần cho nhiều mẫu; không tạo gì thì không nạp', async () => {
    const { addPromptTemplates } = await freshState()
    await addPromptTemplates('global', ['xianxia', 'wuxia', 'legal'])
    expect(promptSetListMock).toHaveBeenCalledTimes(1)
    await addPromptTemplates('global', [])
    expect(promptSetListMock).toHaveBeenCalledTimes(1)
  })

  it('Đã thêm mẫu "Pháp lý" ở Toàn cục: mở Tác phẩm Pháp lý sau đó thì bộ được chọn là "Pháp lý"', async () => {
    const { addPromptTemplates, restorePromptSetForWork, selectedPromptSet } = await freshState()
    listOf({ name: 'Pháp lý' })
    await addPromptTemplates('global', ['legal'])
    await restorePromptSetForWork('legal')
    expect(selectedPromptSet()?.name).toBe('Pháp lý')
  })

  it('mọi lượt tạo đều name_taken: vẫn nạp lại đúng một lần', async () => {
    promptSetCreateMock.mockResolvedValue({ warnings: null, error: { code: 'prompt_set.name_taken', message_key: 'err.unknown', params: {}, retryable: false } })
    const { addPromptTemplates } = await freshState()
    expect(await addPromptTemplates('global', ['xianxia', 'wuxia'])).toBe(0)
    expect(promptSetListMock).toHaveBeenCalledTimes(1)
  })
})

describe('đọc lại sau mỗi lượt ghi KHÔNG bật promptSetLoading — lớp phủ ẩn danh sách và ô soạn theo cờ đó', () => {
  type State = Awaited<ReturnType<typeof freshState>>
  const writes: ReadonlyArray<[string, (s: State) => Promise<unknown>]> = [
    ['createPromptSet', (s) => s.createPromptSet('global', 'Moi', 'than')],
    ['addPromptTemplates', (s) => s.addPromptTemplates('global', ['news'])],
    ['renamePromptSet', (s) => s.renamePromptSet('global', 1, 'Moi')],
    ['updatePromptSetBody', (s) => s.updatePromptSetBody('global', 1, 'than moi')],
    ['deletePromptSet', (s) => s.deletePromptSet('global', 1)],
  ]

  it.each(writes)('%s', async (_name, write) => {
    const state = await freshState()
    promptSetListMock.mockResolvedValueOnce({ sets: [makeSet()], workTierAvailable: false, variables: [], error: null })
    await state.loadPromptSets()

    let finishReload: (value: unknown) => void = () => {}
    promptSetListMock.mockReturnValueOnce(new Promise((resolve) => (finishReload = resolve)))
    const pending = write(state)
    await vi.waitFor(() => expect(promptSetListMock).toHaveBeenCalledTimes(2))

    expect(state.promptSetLoading.value).toBe(false)
    finishReload({ sets: [makeSet()], workTierAvailable: false, variables: [], error: null })
    await pending
    expect(state.promptSetLoading.value).toBe(false)
  })

  it('loadPromptSets vẫn bật cờ trong lúc nạp', async () => {
    const state = await freshState()
    let finishLoad: (value: unknown) => void = () => {}
    promptSetListMock.mockReturnValueOnce(new Promise((resolve) => (finishLoad = resolve)))
    const pending = state.loadPromptSets()
    expect(state.promptSetLoading.value).toBe(true)
    finishLoad({ sets: [], workTierAvailable: false, variables: [], error: null })
    await pending
    expect(state.promptSetLoading.value).toBe(false)
  })
})
