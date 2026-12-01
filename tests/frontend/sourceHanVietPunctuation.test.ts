/**
 * Switch view draws `，。、：；！？` as Vietnamese punctuation (attached left, one space after),
 * one code unit for one, while lookup keeps reading the source characters. Parallel view keeps
 * the Han line untouched.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import SourceHanViet from '../../src/panels/SourceHanViet.vue'
import { resolveHanVietSelection } from '../../src/panels/hanVietSurfaces'

const WORD_JOINER = '⁠'

let wrapper: VueWrapper | null = null

function dung(sourceText: string, viewMode: 'switch' | 'parallel'): VueWrapper {
  wrapper = mount(SourceHanViet, {
    props: { sourceText, viewMode, cuts: [], glossaryTerms: [], surfaceRole: 'cell' as const },
    attachTo: document.body,
  })
  return wrapper
}

function dongHienThi(w: VueWrapper): string {
  return w.find('.hv-switch').element.textContent.replaceAll(WORD_JOINER, '')
}

beforeEach(() => {
  window.getSelection()?.removeAllRanges()
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
})

describe('SourceHanViet — dấu câu tiếng Việt ở kiểu chuyển đổi', () => {
  it('，và 。dính vào âm trước, đúng một dấu cách sau dấu phẩy', () => {
    const w = dung('京都，春風。', 'switch')
    expect(w.findAll('.hv-text').map((t) => t.text())).toEqual([',', '.'])
    const dong = dongHienThi(w)
    expect(dong).not.toMatch(/ [,.]/)
    expect(dong).toMatch(/·, ·/)
    expect(dong).toMatch(/·\.$/)
  })

  it.each(['‧', '·', '・'])('dấu ngăn tên %s thành gạch nối dính cả hai bên', (separator) => {
    const w = dung(`羅伯特${separator}德斯特羅（Robert Destro）`, 'switch')
    expect(w.findAll('.hv-text').at(0)?.text()).toBe('-')
    expect(dongHienThi(w)).toMatch(/·-·/)
    expect(dongHienThi(w)).not.toMatch(/ -|- /)
  })

  it('dấu nửa rộng sẵn có trong nguồn giữ luật cũ: vẫn có dấu cách đứng trước', () => {
    const w = dung('京都,春', 'switch')
    expect(dongHienThi(w)).toMatch(/· ,/)
  })

  it('đủ bảy dấu đổi một-đổi-một; ngoặc và dấu lửng giữ nguyên', () => {
    const w = dung('甲，乙。丙、丁：戊；己！庚？辛「壬」……', 'switch')
    expect(w.findAll('.hv-text').map((t) => t.text()).join('|')).toBe(',|.|,|:|;|!|?|「|」……')
    expect(dongHienThi(w)).toBe('·, ·. ·, ·: ·; ·! ·? ·「·」……')
  })

  it('mỗi mảnh .hv-text giữ đúng số ký tự của nguồn', () => {
    const w = dung('京都」，春風', 'switch')
    const manh = w.find('.hv-text')
    expect(manh.text()).toBe('」,')
    expect(manh.attributes('data-src-start')).toBe('2')
  })

  it('bôi đen qua dấu phẩy ⇒ truy vấn tra mang ký tự NGUỒN ，', () => {
    const w = dung('京都，春風', 'switch')
    const textNode = w.find('.hv-text').element.firstChild
    if (textNode === null || textNode.nodeType !== Node.TEXT_NODE) throw new Error('thiếu text node của .hv-text')
    const syllables = w.findAll('.hv-syl')
    const lastOfFirstWord = w.find('.hv-word').findAll('.hv-syl').at(-1)?.element.firstChild
    if (lastOfFirstWord === undefined || lastOfFirstWord === null) throw new Error('thiếu âm cuối của từ đầu')
    expect(syllables.length).toBeGreaterThanOrEqual(2)

    const range = document.createRange()
    range.setStart(lastOfFirstWord, 0)
    range.setEnd(textNode, 1)
    const selection = window.getSelection()
    if (selection === null) throw new Error('window.getSelection() trả null')
    selection.removeAllRanges()
    selection.addRange(range)

    const query = resolveHanVietSelection(selection)
    expect(query).toMatch(/，$/)
    expect(query).not.toContain(',')
  })

  it('kiểu song song giữ nguyên dấu toàn rộng của dòng chữ Hán', () => {
    const w = dung('京都，春風。', 'parallel')
    expect(w.find('.hv-parallel').text()).toContain('，')
    expect(w.find('.hv-parallel').text()).toContain('。')
    expect(w.find('.hv-parallel').text()).not.toContain(',')
  })
})
