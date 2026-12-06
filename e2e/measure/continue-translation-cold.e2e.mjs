/**
 * Bàn đo: thời gian từ "Tiếp tục dịch" ở Library tới khi lưới Workspace có hàng, lượt ĐẦU
 * trong một tiến trình mới và lượt lặp lại. In số đo, không khẳng định số tuyệt đối.
 *
 *     AURA_BENCH_WORK="/path/to/Work.atproj" npm run test:e2e -- --spec e2e/measure/continue-translation-cold.e2e.mjs
 *
 * Tác phẩm được CHÉP vào gốc Library tạm của lượt chạy; bản gốc chỉ bị đọc.
 */
import { cpSync } from 'node:fs'
import { basename, join } from 'node:path'

const WORK = process.env.AURA_BENCH_WORK
const ROUNDS = Number(process.env.AURA_BENCH_ROUNDS ?? 3)
const SETTLE_MS = Number(process.env.AURA_BENCH_SETTLE_MS ?? 0)

async function install() {
  await browser.execute(() => {
    const B = (window.__bench = { log: [], frames: [] })
    const origFetch = window.fetch.bind(window)
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input?.url ?? String(input)
      const m = /^(?:ipc:\/\/localhost|https?:\/\/ipc\.localhost)\/([^?#]+)/.exec(url)
      if (!m) return origFetch(input, init)
      const e = { cmd: decodeURIComponent(m[1]), req: performance.now(), resp: null }
      B.log.push(e)
      const p = origFetch(input, init)
      p.then(
        (r) => {
          e.resp = performance.now()
          if (e.cmd === 'ai_config_get') {
            r.clone().json().then((j) => { e.note = `key_configured=${JSON.stringify(j?.key_configured)}` }, () => {})
          }
        },
        () => { e.resp = performance.now(); e.err = true },
      )
      return p
    }
    const loop = () => {
      B.frames.push(performance.now())
      requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
    B.beats = []
    setInterval(() => { B.beats.push(performance.now()) }, 5)
    const app = document.querySelector('#app')?.__vue_app__
    if (app) app.config.performance = true
    B.measures = []
    new PerformanceObserver((list) => { for (const e of list.getEntries()) B.measures.push({ name: e.name, startTime: e.startTime, duration: e.duration }) }).observe({ entryTypes: ['measure'] })
  })
}

async function round(label, workId) {
  const r = await browser.executeAsync(async (id, done) => {
    const B = window.__bench
    const lib = await import('/src/modes/libraryWorks.ts')
    const chapters = await import('/src/modes/libraryChapters.ts')
    const mode = await import('/src/modes/modeState.ts')
    mode.setMode('library')
    await new Promise((res) => setTimeout(res, 300))
    lib.selectLibraryWorkById(id)
    await new Promise((res) => setTimeout(res, 300))
    B.log.length = 0
    B.frames.length = 0
    B.beats.length = 0
    B.measures.length = 0
    const t0 = performance.now()
    const ok = await chapters.continueCurrentLibraryTranslation()
    const tResolved = performance.now()
    let tRows = null
    while (performance.now() - t0 < 30000) {
      if (document.querySelectorAll('[data-col="src"]').length > 0) { tRows = performance.now(); break }
      await new Promise((res) => requestAnimationFrame(res))
    }
    await new Promise((res) => setTimeout(res, 3000))
    const pending = B.log.filter((e) => e.resp === null).map((e) => e.cmd)
    const ipc = B.log.map((e) => ({
      cmd: e.cmd,
      at: Math.round(e.req - t0),
      ms: e.resp === null ? null : Math.round(e.resp - e.req),
      err: e.err === true,
      note: e.note ?? '',
    }))
    const gaps = []
    for (let i = 1; i < B.frames.length; i += 1) {
      const g = B.frames[i] - B.frames[i - 1]
      if (g > 50) gaps.push({ at: Math.round(B.frames[i - 1] - t0), ms: Math.round(g) })
    }
    const busy = []
    for (let i = 1; i < B.beats.length; i += 1) {
      const g = B.beats[i] - B.beats[i - 1]
      if (g > 30) busy.push({ at: Math.round(B.beats[i - 1] - t0), ms: Math.round(g) })
    }
    const all = B.measures
    const agg = new Map()
    for (const e of all) {
      const a = agg.get(e.name) ?? { n: 0, ms: 0, first: e.startTime }
      a.n += 1; a.ms += e.duration
      agg.set(e.name, a)
    }
    const net = [...agg.entries()]
      .sort((a, b) => b[1].ms - a[1].ms)
      .slice(0, 30)
      .map(([name, a]) => ({ cmd: `${name} ×${a.n}`, at: Math.round(a.first - t0), ms: Math.round(a.ms) }))
    done({
      busy,
      net,
      ok,
      resolvedMs: Math.round(tResolved - t0),
      rowsMs: tRows === null ? null : Math.round(tRows - t0),
      rows: document.querySelectorAll('[data-col="src"]').length,
      pending,
      ipc,
      gaps,
    })
  }, workId)
  console.log(`\n[bench] ${label}: ok=${r.ok} continue() trả về ${r.resolvedMs} ms · hàng đầu ${r.rowsMs} ms · ${r.rows} hàng`)
  for (const e of r.ipc) console.log(`[bench]   ipc +${e.at} ms  ${e.cmd}  ${e.ms ?? 'CHƯA XONG'} ms${e.err ? ' (lỗi)' : ''}${e.note ? `  ${e.note}` : ''}`)
  for (const g of r.gaps) console.log(`[bench]   khung trễ +${g.at} ms  ${g.ms} ms`)
  for (const b of r.busy) console.log(`[bench]   JS bận +${b.at} ms  ${b.ms} ms`)
  for (const e of r.net) console.log(`[bench]   vue +${e.at} ms  ${e.cmd}  ${e.ms} ms`)
  if (r.pending.length > 0) console.log(`[bench]   còn bay: ${r.pending.join(', ')}`)
}

describe('bàn đo: Tiếp tục dịch', () => {
  it('in thời gian lượt đầu và lượt lặp', async () => {
    if (WORK === undefined) throw new Error('Đặt AURA_BENCH_WORK trỏ tới một thư mục .atproj')
    await browser.waitUntil(
      async () => browser.execute(() => (document.querySelector('#app')?.children.length ?? 0) > 0),
      { timeout: 30_000, interval: 250 },
    )
    const root = process.env.AURATRANSLATE_E2E_LIBRARY_ROOT
    cpSync(WORK, join(root, basename(WORK)), { recursive: true })

    const workId = await browser.executeAsync(async (done) => {
      const rescan = await import('/src/modes/libraryRescan.ts')
      const lib = await import('/src/modes/libraryWorks.ts')
      const start = performance.now()
      while (lib.libraryWorks.value.length === 0 && performance.now() - start < 30000) {
        while (rescan.libraryRescanBusy.value) await new Promise((res) => setTimeout(res, 100))
        await rescan.rescanLibraryFolder()
        await lib.loadWorks()
        if (lib.libraryWorks.value.length === 0) await new Promise((res) => setTimeout(res, 500))
      }
      done({
        id: lib.libraryWorks.value[0]?.work_id ?? null,
        rescanError: rescan.libraryRescanError?.value ?? null,
        worksError: lib.libraryWorksError.value,
        count: lib.libraryWorks.value.length,
      })
    }).then((r) => {
      if (r.id === null) throw new Error(`Quét lại không thấy Tác phẩm đã chép (gốc ${root}): ${JSON.stringify(r)}`)
      return r.id
    })

    await browser.pause(SETTLE_MS)
    await install()
    for (let i = 0; i < ROUNDS; i += 1) await round(i === 0 ? 'lượt đầu' : `lượt ${i + 1}`, workId)
  })
})
