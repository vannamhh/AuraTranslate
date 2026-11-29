/**
 * AD-70 (s): one "Dịch" on one sentence shows three cards in the real AI panel; sending card 2 to
 * the Editor writes exactly its text, and switching to card 3 writes without the overwrite
 * question while the other cards stay on screen. The provider is a local listener, so no real AI
 * call and no keychain key is involved.
 *
 *     npm run test:e2e -- --spec e2e/specs/dich-mot-cau-ra-ba-ban.e2e.mjs
 *
 * Set E2E_SHOT_DIR to keep two panel screenshots (1000 px and 260 px panel width); without it no file is written.
 */
import { createServer } from 'node:http'
import { join } from 'node:path'

import { realClick } from '../support/pointer.mjs'
import { openWorkspaceWithWork } from '../support/workspace.mjs'
import { ensureFullLayoutTier } from '../support/layoutTier.mjs'

const MODEL = 'aura-fake-model'
const NAME = `e2e-ba-ban-${Date.now() % 1_000_000}`
const SOURCE = '龙飞上天。'
const PROMPT_SET = 'e2e ba ban'
const V1 = 'Con rồng bay lên trời.'
const V2 = 'Rồng vút lên không trung, một đoạn khá dài để thẻ phải xuống dòng khi panel hẹp.'
const V3 = 'Một con rồng cất cánh về phía bầu trời.'
const SHOT_DIR = process.env.E2E_SHOT_DIR ?? null

let server
let port
const requests = []

async function ipc(command, args = {}) {
  return browser.execute(async (c, a) => window.__TAURI_INTERNALS__.invoke(c, a), command, args)
}

async function targetText() {
  const read = await ipc('read_open_chapter_segments', {})
  return read.segments[0].target_text
}

async function layoutReport() {
  return browser.execute(() => {
    const surface = document.querySelector('.ai-surface')
    const card = document.querySelector('[data-ai-result-card]')
    const cardRect = card.getBoundingClientRect()
    const boxes = [...card.querySelectorAll('[data-ai-variant]')].map((el) => el.getBoundingClientRect())
    const inside = [...card.querySelectorAll('[data-ai-variant] *')].every((el) => {
      const r = el.getBoundingClientRect()
      return r.left >= cardRect.left - 1 && r.right <= cardRect.right + 1
    })
    const pairs = boxes.slice(1).map((box, i) => [boxes[i], box])
    const stacked = pairs.every(([prev, box]) => box.top >= prev.bottom - 1)
    const sideBySide = pairs.every(([prev, box]) => Math.abs(box.top - prev.top) <= 1 && box.left >= prev.right - 1)
    const buttons = [...card.querySelectorAll('[data-ai-translate-promote-variant]')].map((el) => el.getBoundingClientRect().bottom)
    const buttonsAligned = buttons.every((bottom) => Math.abs(bottom - buttons[0]) <= 1)
    return {
      surfaceOverflowX: surface.scrollWidth - surface.clientWidth,
      cardWidth: cardRect.width,
      count: boxes.length,
      inside,
      stacked,
      sideBySide,
      buttonsAligned,
    }
  })
}

async function constrainPanel(width) {
  await browser.execute((w) => {
    const panel = document.querySelector('.ai-surface').parentElement
    if (panel.dataset.e2eSaved === undefined) {
      panel.dataset.e2eSaved = JSON.stringify([panel.style.width, panel.style.maxWidth, panel.style.overflow])
    }
    panel.style.width = `${w}px`
    panel.style.maxWidth = `${w}px`
    panel.style.overflow = 'hidden'
  }, width)
  await browser.pause(300)
}

async function releasePanel() {
  await browser.execute(() => {
    const panel = document.querySelector('.ai-surface').parentElement
    const [w, m, o] = JSON.parse(panel.dataset.e2eSaved ?? '["","",""]')
    panel.style.width = w
    panel.style.maxWidth = m
    panel.style.overflow = o
  })
}

// Only when E2E_SHOT_DIR is set: lifts the panel's clipping so the whole result card is in one window image.
async function shot(name) {
  if (SHOT_DIR === null) return
  await browser.execute(() => {
    const card = document.querySelector('[data-ai-result-card]')
    window.__e2eUnclip = []
    for (let el = card.parentElement; el !== null && el !== document.body; el = el.parentElement) {
      window.__e2eUnclip.push([el, el.style.overflow, el.style.height, el.style.maxHeight])
      el.style.overflow = 'visible'
      el.style.height = 'auto'
      el.style.maxHeight = 'none'
    }
    card.scrollIntoView({ block: 'center' })
  })
  await browser.pause(300)
  await browser.saveScreenshot(join(SHOT_DIR, `${name}.png`))
  await browser.execute(() => {
    for (const [el, o, h, m] of window.__e2eUnclip) {
      el.style.overflow = o
      el.style.height = h
      el.style.maxHeight = m
    }
  })
}

describe('AD-70: dịch một câu ra ba bản', () => {
  before(async () => {
    server = createServer((req, res) => {
      const chunks = []
      req.on('data', (c) => chunks.push(c))
      req.on('end', () => {
        if (req.method !== 'POST' || !req.url.endsWith('/chat/completions')) {
          res.statusCode = 404
          res.end()
          return
        }
        requests.push(JSON.parse(Buffer.concat(chunks).toString('utf8')))
        res.setHeader('Content-Type', 'text/event-stream')
        const send = (frame) => res.write(`data: ${JSON.stringify(frame)}\n\n`)
        const reply = [V1, V2, V3].map((text, i) => `<<<SEGMENT ${i + 1}\n${text}\nSEGMENT>>>\n`).join('')
        send({ choices: [{ delta: { content: reply }, finish_reason: null }] })
        send({ choices: [{ delta: {}, finish_reason: 'stop' }] })
        send({ choices: [], usage: { prompt_tokens: 40, completion_tokens: 60, total_tokens: 100 } })
        res.end('data: [DONE]\n\n')
      })
    })
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    port = server.address().port
  })

  after(async () => {
    await new Promise((resolve) => server.close(resolve))
  })

  it('one click on Dịch shows three cards and one usage line from a single provider call', async () => {
    await openWorkspaceWithWork(NAME, SOURCE)
    await ensureFullLayoutTier()
    await ipc('ai_config_save_fields', {
      tier: 'global',
      fields: [
        { field: 'provider', value: 'ollama' },
        { field: 'endpoint', value: `http://127.0.0.1:${port}/v1` },
        { field: 'model', value: MODEL },
      ],
    })
    await ipc('prompt_set_create', {
      tier: 'global',
      kind: 'translate',
      name: PROMPT_SET,
      body: 'Dich sang tieng Viet.\n{{glossary_terms}}\n{{tm_similar_segments}}\n{{source_segment}}',
    })
    // The panel loaded its prompt sets before the set existed; `import()` resolves to the module record the app already holds.
    await browser.execute(async (name) => {
      const state = await import('/src/promptSetState.ts')
      await state.loadPromptSets()
      state.setSelectedPromptSetName(name)
    }, PROMPT_SET)
    // Never await `ai_config_get` here: it probes the OS keychain, which can wait on an access prompt.
    const cell = await $('[data-col="tgt"]')
    await cell.waitForDisplayed({ timeout: 30_000 })
    await realClick(cell)
    const run = await $('[data-ai-translate-run]')
    await browser.waitUntil(async () => run.isEnabled(), { timeout: 15_000, timeoutMsg: 'Dịch never enabled' })
    await realClick(run)

    try {
      await browser.waitUntil(async () => (await $$('[data-ai-variant]')).length === 3, { timeout: 30_000 })
    } catch {
      const seen = await browser.execute(() => ({
        state: document.querySelector('[data-ai-translate-state]')?.getAttribute('data-ai-translate-state') ?? null,
        alert: document.querySelector('.ai-translate-alert')?.textContent ?? null,
        cards: document.querySelectorAll('[data-ai-variant]').length,
        runDisabled: document.querySelector('[data-ai-translate-run]')?.disabled ?? null,
      }))
      throw new Error(`three cards never appeared: ${JSON.stringify(seen)}, provider calls ${requests.length}`)
    }
    const texts = await browser.execute(() =>
      [...document.querySelectorAll('[data-ai-variant] [data-ai-translate-text]')].map((p) => p.textContent.trim()),
    )
    expect(texts).toEqual([V1, V2, V3])
    expect((await $$('[data-ai-translate-usage]')).length).toBe(1)
    expect(requests.length).toBe(1)
    expect(Object.keys(requests[0])).not.toContain('n')
    expect(await $('[data-ai-variants-received]').isExisting()).toBe(false)
  })

  it('at 1000 px the three cards sit side by side with their buttons in one row', async () => {
    await constrainPanel(1000)
    const report = await layoutReport()
    expect(report.count).toBe(3)
    expect(report.sideBySide).toBe(true)
    expect(report.buttonsAligned).toBe(true)
    expect(report.surfaceOverflowX).toBeLessThanOrEqual(1)
    expect(report.inside).toBe(true)
    await shot('ba-ban-1000')
  })

  it('at 260 px the cards stack without overflow or overlap', async () => {
    await constrainPanel(260)
    const report = await layoutReport()
    expect(report.cardWidth).toBeLessThanOrEqual(260)
    expect(report.stacked).toBe(true)
    expect(report.surfaceOverflowX).toBeLessThanOrEqual(1)
    expect(report.inside).toBe(true)
    await shot('ba-ban-260')
    await releasePanel()
  })

  it('sending card 2 writes its exact text and leaves the other two cards', async () => {
    expect(await targetText()).toBe('')
    await realClick(await $('[data-ai-translate-promote-variant="2"]'))
    await browser.waitUntil(async () => (await targetText()) === V2, {
      timeout: 15_000,
      timeoutMsg: 'card 2 never reached the Editor',
    })
    expect((await $$('[data-ai-variant]')).length).toBe(3)
    expect(await $('.ai-promote-confirm').isExisting()).toBe(false)
  })

  it('switching to card 3 with the cell untouched writes without the overwrite question', async () => {
    await realClick(await $('[data-ai-translate-promote-variant="3"]'))
    await browser.waitUntil(async () => (await targetText()) === V3, {
      timeout: 15_000,
      timeoutMsg: 'card 3 never replaced card 2 in the Editor',
    })
    expect(await $('.ai-promote-confirm').isExisting()).toBe(false)
    expect((await $$('[data-ai-variant]')).length).toBe(3)
  })
})
