/** Settings → Cập nhật (FR111): version line, switch, manual check and its three outcomes. */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const mockInvoke = vi.fn()
const mockFlushEditor = vi.fn()
const mockFlushPosition = vi.fn()
vi.mock('@tauri-apps/api/core', () => ({
  invoke: (...args: unknown[]) => mockInvoke(...args),
  Channel: class {
    onmessage: (event: unknown) => void = () => undefined
  },
}))
vi.mock('../../src/panels/editorPanelState', () => ({
  flushEditorNow: (...args: unknown[]) => mockFlushEditor(...args),
  flushChapterPositionNow: (...args: unknown[]) => mockFlushPosition(...args),
}))

const wire = (extra: Record<string, unknown> = {}) => ({
  theme: 'light',
  mode: 'library',
  shortcuts: {},
  layout_presets: {},
  workspace_layout: '',
  dict_sources_disabled: '',
  update_check_enabled: true,
  app_version: '0.1.0',
  ...extra,
})

async function mounted(bootstrap: Record<string, unknown> = {}) {
  vi.resetModules()
  mockInvoke.mockReset()
  mockFlushEditor.mockReset()
  mockFlushPosition.mockReset()
  Reflect.deleteProperty(window, '__TAURI_INTERNALS__')
  mockInvoke.mockResolvedValueOnce(wire(bootstrap))
  const boot = await import('../../src/config/bootstrap')
  await boot.loadBootstrapConfig()
  const { default: Section } = await import('../../src/SettingsUpdateSection.vue')
  const { t } = await import('../../src/i18n')
  const wrapper = mount(Section)
  return { wrapper, t, state: await import('../../src/updateCheckState') }
}

function callsTo(cmd: string): unknown[][] {
  return mockInvoke.mock.calls.filter((c) => c[0] === cmd)
}

beforeEach(() => {
  vi.spyOn(console, 'info').mockImplementation(() => undefined)
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})

describe('SettingsUpdateSection', () => {
  it('shows the running version and sends nothing until the button is pressed', async () => {
    const { wrapper, t } = await mounted()
    expect(wrapper.find('[data-update-version]').text()).toBe(t('settings.update.version', { version: '0.1.0' }))
    expect(callsTo('update_check')).toHaveLength(0)
    expect(wrapper.find('[data-update-outcome]').exists()).toBe(false)
  })

  it('says so when the running version is unknown instead of rendering an empty value', async () => {
    const { wrapper, t } = await mounted({ app_version: undefined })
    expect(wrapper.find('[data-update-version]').text()).toBe(t('settings.update.version_unknown'))
  })

  it('up to date', async () => {
    const { wrapper, t } = await mounted()
    mockInvoke.mockResolvedValueOnce({ kind: 'up_to_date', current: '0.1.0' })
    await wrapper.find('form.su-row').trigger('submit')
    await flushPromises()
    expect(callsTo('update_check')).toHaveLength(1)
    expect(wrapper.find('[data-update-outcome]').text()).toBe(t('settings.update.up_to_date', { version: '0.1.0' }))
    expect(wrapper.find('[data-update-open]').exists()).toBe(false)
  })

  it('update available offers the Cập nhật button', async () => {
    const { wrapper, t } = await mounted()
    mockInvoke.mockResolvedValueOnce({ kind: 'available', latest: '0.2.0' })
    await wrapper.find('form.su-row').trigger('submit')
    await flushPromises()
    expect(wrapper.find('[data-update-outcome]').text()).toContain(t('settings.update.available', { version: '0.2.0' }))
    expect(wrapper.find('[data-update-install]').text()).toBe(t('settings.update.install'))
    expect(callsTo('update_download')).toHaveLength(0)
  })

  it('a failed check shows the error and keeps the previous outcome', async () => {
    const { wrapper } = await mounted()
    mockInvoke.mockResolvedValueOnce({ kind: 'up_to_date', current: '0.1.0' })
    await wrapper.find('form.su-row').trigger('submit')
    await flushPromises()
    mockInvoke.mockRejectedValueOnce({
      code: 'update.failed',
      message_key: 'err.update.failed',
      params: { detail: 'x' },
      retryable: true,
    })
    await wrapper.find('form.su-row').trigger('submit')
    await flushPromises()
    expect(wrapper.find('[data-update-error]').exists()).toBe(true)
    expect(wrapper.find('[data-update-outcome]').exists()).toBe(true)
  })

  it('switch off disables the check button and writes "off" to the global key', async () => {
    const { wrapper } = await mounted()
    mockInvoke.mockResolvedValue(undefined)
    expect(wrapper.find('[data-update-check]').attributes('disabled')).toBeUndefined()
    await wrapper.find('[data-update-toggle]').trigger('submit')
    await flushPromises()
    expect(wrapper.find('[data-update-check]').attributes('disabled')).toBeDefined()
    const [, args] = callsTo('put_config').at(-1) as [string, Record<string, unknown>]
    expect(args).toMatchObject({ kind: 'app_config', key: 'update_check_enabled', value: 'off' })
    await wrapper.find('form.su-row').trigger('submit')
    await flushPromises()
    expect(callsTo('update_check')).toHaveLength(0)
  })

  it('starts disabled when the bootstrap says the switch is off', async () => {
    const { wrapper } = await mounted({ update_check_enabled: false })
    expect(wrapper.find('[data-update-check]').attributes('disabled')).toBeDefined()
  })
})

const failedIpc = (detail: string) => ({
  code: 'update.failed',
  message_key: 'err.update.failed',
  params: { detail },
  retryable: true,
})

/** Routes `invoke` by command; `update_download` reports progress through the channel it was given. */
function route(handlers: Partial<Record<string, (args?: Record<string, unknown>) => unknown>>, order: string[] = []) {
  mockInvoke.mockImplementation((cmd: string, args?: Record<string, unknown>) => {
    order.push(cmd)
    const handler = handlers[cmd]
    return Promise.resolve().then(() => handler?.(args))
  })
  return order
}

async function pressUpdate(version = '0.2.0') {
  const found = await mounted()
  route({ update_check: () => ({ kind: 'available', latest: version }) })
  await found.wrapper.find('form.su-row').trigger('submit')
  await flushPromises()
  return found
}

describe('SettingsUpdateSection: Cập nhật', () => {
  it('downloads with progress, then flushes the Editor, then installs, in that order', async () => {
    const found = await pressUpdate()
    const order: string[] = []
    let finish: () => void = () => undefined
    mockFlushEditor.mockImplementation(() => {
      order.push('flushEditorNow')
      return Promise.resolve('saved')
    })
    mockFlushPosition.mockImplementation(() => {
      order.push('flushChapterPositionNow')
      return Promise.resolve()
    })
    route(
      {
        update_download: (args) => {
          ;(args?.onProgress as { onmessage: (e: unknown) => void }).onmessage({
            kind: 'progress',
            downloaded: 512,
            total: 1024,
          })
          return new Promise<void>((resolve) => {
            finish = resolve
          })
        },
      },
      order,
    )
    await found.wrapper.find('[data-update-install]').trigger('submit')
    await flushPromises()
    expect(found.wrapper.find('[data-update-progress]').exists()).toBe(true)
    expect(found.wrapper.find('[data-update-progress]').text()).toContain('50')
    expect(order).toEqual(['update_download'])

    finish()
    await flushPromises()
    expect(order).toEqual(['update_download', 'flushEditorNow', 'flushChapterPositionNow', 'update_install'])
    expect(callsTo('update_install')).toHaveLength(1)
  })

  it('a failed Editor flush never calls update_install, keeps the package and installs on retry', async () => {
    const found = await pressUpdate()
    route({})
    mockFlushEditor.mockResolvedValue('failed')
    await found.wrapper.find('[data-update-install]').trigger('submit')
    await flushPromises()
    expect(callsTo('update_download')).toHaveLength(1)
    expect(callsTo('update_install')).toHaveLength(0)
    expect(mockFlushPosition).not.toHaveBeenCalled()
    expect(found.wrapper.find('[data-update-install-error]').text()).toBe(found.t('settings.update.flush_failed'))

    mockFlushEditor.mockResolvedValue('clean')
    await found.wrapper.find('[data-update-retry]').trigger('submit')
    await flushPromises()
    expect(callsTo('update_download')).toHaveLength(1)
    expect(callsTo('update_install')).toHaveLength(1)
  })

  it('a download error shows the plugin text, offers the release page, and never flushes or installs', async () => {
    const found = await pressUpdate('0.3.0')
    route({
      update_download: () => {
        throw failedIpc('signature verification failed')
      },
    })
    await found.wrapper.find('[data-update-install]').trigger('submit')
    await flushPromises()
    expect(callsTo('update_install')).toHaveLength(0)
    expect(mockFlushEditor).not.toHaveBeenCalled()
    expect(found.wrapper.find('[data-update-install-error]').text()).toContain('signature verification failed')
    expect(found.wrapper.find('[data-update-install]').exists()).toBe(true)

    await found.wrapper.find('[data-update-open]').trigger('submit')
    await flushPromises()
    expect(callsTo('update_open_release_page')).toEqual([['update_open_release_page', { version: '0.3.0' }]])
  })

  it('an install error keeps the downloaded package: retry installs without downloading again', async () => {
    const found = await pressUpdate()
    mockFlushEditor.mockResolvedValue('saved')
    mockFlushPosition.mockResolvedValue(undefined)
    let installs = 0
    route({
      update_install: () => {
        installs += 1
        if (installs === 1) throw failedIpc('msiexec exited with 1603')
        return undefined
      },
    })
    await found.wrapper.find('[data-update-install]').trigger('submit')
    await flushPromises()
    expect(found.wrapper.find('[data-update-install-error]').text()).toContain('msiexec exited with 1603')
    await found.wrapper.find('[data-update-retry]').trigger('submit')
    await flushPromises()
    expect(callsTo('update_download')).toHaveLength(1)
    expect(callsTo('update_install')).toHaveLength(2)
  })

  it('a failed check offers the release page link and opens the latest release', async () => {
    const found = await mounted()
    route({
      update_check: () => {
        throw failedIpc('latest.json 404')
      },
    })
    await found.wrapper.find('form.su-row').trigger('submit')
    await flushPromises()
    expect(found.wrapper.find('[data-update-error]').exists()).toBe(true)
    expect(found.wrapper.findAll('button')).toHaveLength(3)
    await found.wrapper.find('[data-update-open]').trigger('submit')
    await flushPromises()
    expect(callsTo('update_open_release_page')).toEqual([['update_open_release_page', { version: null }]])
  })

  it('an up-to-date result offers no Cập nhật button', async () => {
    const found = await mounted()
    route({ update_check: () => ({ kind: 'up_to_date', current: '0.1.0' }) })
    await found.wrapper.find('form.su-row').trigger('submit')
    await flushPromises()
    expect(found.wrapper.find('[data-update-install]').exists()).toBe(false)
    expect(callsTo('update_download')).toHaveLength(0)
  })
})

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = join(dir, e.name)
    if (e.isDirectory()) return sourceFiles(full)
    return /\.(ts|vue)$/.test(e.name) ? [full] : []
  })
}

function codeLines(file: string): string {
  return readFileSync(file, 'utf8')
    .split('\n')
    .filter((l) => !/^\s*(\/\/|\*|\/\*|<!--)/.test(l))
    .join('\n')
}

describe('no startup path reaches the update host', () => {
  const root = join(__dirname, '../../src')
  const files = sourceFiles(root).map((f) => ({ rel: relative(root, f).split(sep).join('/'), code: codeLines(f) }))
  const where = (re: RegExp) => files.filter((f) => re.test(f.code)).map((f) => f.rel).sort()

  it('update_check is named only by the adapter, updateCheck( is called only by the state, runUpdateCheck only by the section', () => {
    expect(where(/update_check\b(?!_)|CMD_CHECK/)).toEqual(['config/update.ts'])
    expect(where(/\bupdateCheck\(/)).toEqual(['config/update.ts', 'updateCheckState.ts'])
    expect(where(/\brunUpdateCheck\b/)).toEqual(['SettingsUpdateSection.vue', 'updateCheckState.ts'])
  })
})
