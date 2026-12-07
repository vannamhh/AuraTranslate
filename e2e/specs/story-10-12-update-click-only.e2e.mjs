/**
 * In-app update (FR111, AD-74 Rule 1): the app asks the update host only when the user presses
 * Kiểm tra. The fake `latest.json` host is started by `wdio.conf.mjs` (version 0.0.1, older than
 * any build) and counts requests per path.
 *
 *     npm run test:e2e -- --spec e2e/specs/story-10-12-update-click-only.e2e.mjs
 *
 * The signed download and the install replace the running bundle and are Ice's real-use pass.
 */
import { realClick } from '../support/pointer.mjs'

const OPENER = '[data-settings-open]'
const SETTINGS_ITEM = '[data-tools-item="settings.open"]'
const PANEL = '.set-panel'

async function hits() {
  const url = process.env.THOIXAO_E2E_UPDATE_HITS_URL
  if (!url) throw new Error('THOIXAO_E2E_UPDATE_HITS_URL is not set: wdio.conf.mjs did not start the fake update host')
  const counts = await (await fetch(url)).json()
  return { latest: counts['/latest.json'] ?? 0, all: Object.values(counts).reduce((a, b) => a + b, 0) }
}

describe('Story 10-12 · update asks only on a click', () => {
  it('opening the app and the Cập nhật section sends the host no request', async () => {
    const opener = await $(OPENER)
    await opener.waitForExist({ timeout: 30_000 })
    const before = await hits()
    await realClick(opener)
    await realClick(await $(SETTINGS_ITEM))
    await $(PANEL).waitForDisplayed({ timeout: 10_000 })
    await realClick(await $('[data-settings-section="update"]'))
    await $('[data-update-check]').waitForDisplayed({ timeout: 10_000 })
    await browser.pause(1_500)
    const after = await hits()
    expect(after.all).toBe(before.all)
    expect(await $('[data-update-outcome]').isExisting()).toBe(false)
  })

  it('pressing Kiểm tra sends exactly one request and reports the running version as current', async () => {
    const before = await hits()
    await realClick(await $('[data-update-check]'))
    await $('[data-update-outcome]').waitForExist({ timeout: 15_000 })
    const after = await hits()
    expect(after.latest - before.latest).toBe(1)
    expect(after.all - before.all).toBe(1)
    expect(await $('[data-update-outcome]').getAttribute('data-update-kind')).toBe('up_to_date')
    expect(await $('[data-update-install]').isExisting()).toBe(false)
  })
})
