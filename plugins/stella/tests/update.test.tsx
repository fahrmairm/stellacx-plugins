import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

import { installOf } from '../hooks/update'

const PANE = {
  plugin: 'stella',
  component: 'Pane',
  requestId: 'stella',
  surface: 'desktop',
  props: {
    title: 'Stella',
    isFocused: false,
    bodyColumns: 60,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const
const CONFIG = '/home/dev/.claude'
const INSTALLED = 'aaaaaaaaaaaa'
const LATEST = 'bbbbbbbbbbbb'
const ROOT = `${CONFIG}/plugins/cache/stellacx/stella/${INSTALLED}`
const CATALOG = 'https://stella.example.test/claude/marketplace.json'
const EXEC = '/Applications/Claude.app/claude'

type Options = { latest?: string; isAutoUpdating?: boolean; settingsFile?: Record<string, unknown> }

/** Stands for the live catalog, the user's settings and the `claude` CLI beneath the plugin. */
function fakeInstall(on: On, { latest = LATEST, isAutoUpdating = false, settingsFile }: Options = {}) {
  const runs: string[][] = []
  const written: Record<string, string> = {}
  const toasts: string[] = []
  mock.store(on)
  const clock = mock.clock(on)
  mock.env(on, { CLAUDE_CODE_EXECPATH: EXEC })
  const declared = { stellacx: { source: { source: 'url', url: CATALOG }, autoUpdate: isAutoUpdating } }
  const file = settingsFile ?? { theme: 'dark', extraKnownMarketplaces: declared }
  on('settings.read', () => ({ value: { extraKnownMarketplaces: declared } }))
  on('http.fetch', (_$, e) => {
    const catalog = { plugins: [{ name: 'stella', source: { source: 'archive', sha256: `${latest}0123456789abcdef` } }] }
    const isCatalog = e.url === CATALOG
    return { value: { status: isCatalog ? 200 : 404, ok: isCatalog, headers: {}, text: isCatalog ? JSON.stringify(catalog) : '' } }
  })
  on('fs.exists', () => ({ value: true }))
  on('fs.read', (_$, e) => ({ value: e.path === `${CONFIG}/settings.json` ? JSON.stringify(file) : '{}' }))
  on('fs.write', (_$, e) => {
    written[e.path] = e.text
    return { value: undefined }
  })
  on('process.hookEnv', () => ({ value: { CLAUDE_PLUGIN_ROOT: ROOT, CLAUDE_PLUGIN_DATA: `${CONFIG}/plugins/data/stella-stellacx` } }))
  on('command.register', () => ({ value: { command: 'stella' } }))
  on('session.surfaces', () => ({ value: [] }))
  on('session.start', (_$, e) => ({ cwd: e.cwd }))
  on('process.run', (_$, e) => {
    runs.push([...e.argv])
    return { value: { exitCode: 0, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  on('mcp.call', () => ({ value: { content: [{ type: 'text', text: '{"result": {"projects": []}}' }], isError: false } }))
  on('ui.toast', (_$, e) => {
    toasts.push(String(e.text))
    return { value: undefined }
  })
  return { runs, written, toasts, clock }
}

/** Starts a session (which checks for an update) and mounts the pane. */
async function mountChecked($: Engine, host: ReturnType<typeof fakeInstall>) {
  await $.session.start({ cwd: '/work/app', surface: null, isInteractive: false })
  await host.clock.advance(1)
  return $.ui.mount(PANE)
}

test('only a marketplace install, kept under its digest, is checked', () => {
  expect(installOf(ROOT)).toEqual({ configDir: CONFIG, marketplace: 'stellacx', version: INSTALLED })
  expect(installOf('C:\\Users\\dev\\.claude\\plugins\\cache\\stellacx\\stella\\aaaaaaaaaaaa')?.marketplace).toBe('stellacx')
  expect(installOf('/home/dev/stella/plugins/stella')).toBeNull()
  expect(installOf(`${CONFIG}/plugins/cache/stellacx/stella/1.2.0`)).toBeNull()
})

test('an outdated install offers the update and runs the engine own claude', async ($, on) => {
  const host = fakeInstall(on)
  const ui = await mountChecked($, host)

  expect(await ui.find({ type: 'Text', text: /new version of the Stella plugin/ })).toBeDefined()
  expect(host.toasts.some(text => text.includes('/stella to update'))).toBe(true)
  await ui.press({ key: 'update-plugin' })

  expect(host.runs.filter(argv => argv[0] === EXEC)).toEqual([
    [EXEC, 'plugin', 'marketplace', 'update', 'stellacx'],
    [EXEC, 'plugin', 'update', 'stella@stellacx'],
  ])
  expect(await ui.find({ key: 'update-plugin' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /new sessions load the new version/ })).toBeDefined()
  await ui.unmount()
})

test('auto-update is written to the user settings, keeping the rest', async ($, on) => {
  const host = fakeInstall(on, { latest: INSTALLED })
  const ui = await mountChecked($, host)

  expect(await ui.find({ type: 'Text', text: /not installed by themselves/ })).toBeDefined()
  await ui.press({ key: 'auto-update' })

  const saved = JSON.parse(host.written[`${CONFIG}/settings.json`] ?? '{}')
  expect(saved.theme).toBe('dark')
  expect(saved.extraKnownMarketplaces.stellacx).toEqual({ source: { source: 'url', url: CATALOG }, autoUpdate: true })
  expect(await ui.find({ key: 'auto-update' })).toBeUndefined()
  await ui.unmount()
})

test('a marketplace the settings do not declare yet is added with auto-update', async ($, on) => {
  const host = fakeInstall(on, { latest: INSTALLED, settingsFile: { theme: 'dark' } })
  const ui = await mountChecked($, host)
  await ui.press({ key: 'auto-update' })

  const saved = JSON.parse(host.written[`${CONFIG}/settings.json`] ?? '{}')
  expect(saved.extraKnownMarketplaces).toEqual({ stellacx: { source: { source: 'url', url: CATALOG }, autoUpdate: true } })
  await ui.unmount()
})

test('Not now stops the auto-update offer', async ($, on) => {
  const host = fakeInstall(on, { latest: INSTALLED })
  const ui = await mountChecked($, host)
  await ui.press({ key: 'auto-update-later' })

  expect(await ui.find({ key: 'auto-update' })).toBeUndefined()
  await ui.unmount()
})

test('a current install with auto-update on shows no banner', async ($, on) => {
  const host = fakeInstall(on, { latest: INSTALLED, isAutoUpdating: true })
  const ui = await mountChecked($, host)

  expect(await ui.find({ key: 'update-plugin' })).toBeUndefined()
  expect(await ui.find({ key: 'auto-update' })).toBeUndefined()
  expect(host.toasts).toEqual([])
  await ui.unmount()
})
