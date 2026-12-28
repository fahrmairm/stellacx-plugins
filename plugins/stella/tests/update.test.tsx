import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

import { installOf, newerThan } from '../hooks/update'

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
const CHANGELOG = 'https://stella.example.test/claude/changelog.json'
const EXEC = '/Applications/Claude.app/claude'

type Release = { id?: string; version: string; date: string; changes: string[] }
const V1: Release = { version: '0.5.0', date: '2026-12-03', changes: ['Comment checkpoints.'] }
const V2: Release = { version: '0.6.0', date: '2026-12-04', changes: ['Pane opens minimized.', 'Versioned update notice.'] }

type Options = {
  latest?: string
  isAutoUpdating?: boolean
  settingsFile?: Record<string, unknown>
  /** The install's own CHANGELOG.json releases; left out, an install from before the changelog. */
  installed?: Release[]
  /** What Stella serves at changelog.json; left out, it serves none. */
  served?: Release[]
}

/** Stands for the live catalog, the user's settings and the `claude` CLI beneath the plugin. */
function fakeInstall(on: On, { latest = LATEST, isAutoUpdating = false, settingsFile, installed, served }: Options = {}) {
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
    const body = e.url === CATALOG ? catalog : e.url === CHANGELOG && served ? { versions: served } : null
    return { value: { status: body ? 200 : 404, ok: body !== null, headers: {}, text: body ? JSON.stringify(body) : '' } }
  })
  on('fs.exists', () => ({ value: true }))
  on('fs.read', (_$, e) => {
    if (e.path === `${ROOT}/CHANGELOG.json`) {
      if (!installed) {
        throw new Error('ENOENT')
      }
      return { value: JSON.stringify({ versions: installed }) }
    }
    return { value: e.path === `${CONFIG}/settings.json` ? JSON.stringify(file) : '{}' }
  })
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
  expect(host.toasts.some(text => text.includes("/stella to see what's new and update"))).toBe(true)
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

test('the notice names both versions and lists what changed since the install', async ($, on) => {
  const host = fakeInstall(on, { installed: [V1], served: [V2, V1] })
  const ui = await mountChecked($, host)
  expect(host.toasts).toEqual(["Stella plugin 0.6.0 is available (you have 0.5.0): /stella to see what's new and update."])
  expect(await ui.find({ type: 'Text', text: /Stella plugin 0\.6\.0 is available \(you have 0\.5\.0\)/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Pane opens minimized\. \(0\.6\.0\)/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Comment checkpoints/ })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /^Stella plugin 0\.5\.0$/ })).toBeDefined()
  await ui.press({ key: 'update-plugin' })

  expect(await ui.find({ type: 'Text', text: /Stella plugin updated to 0\.6\.0/ })).toBeDefined()
  await ui.unmount()
})

test('an install from before the changelog gets the latest version and its newest changes', async ($, on) => {
  const host = fakeInstall(on, { served: [V2, V1] })
  const ui = await mountChecked($, host)

  expect(host.toasts[0]).toBe("Stella plugin 0.6.0 is available: /stella to see what's new and update.")
  expect(await ui.find({ type: 'Text', text: /Comment checkpoints\. \(0\.5\.0\)/ })).toBeDefined()
  await ui.unmount()
})

const FIRST: Release = { id: 'STE-2', version: '0.7.1', date: '2026-12-28', changes: ['First.'] }
const LATE: Release = { id: 'STE-1', version: '0.7.1', date: '2026-12-27', changes: ['Late.'] }

test('an install from before the entries had ids gets every entry added since', () => {
  expect(newerThan([FIRST, V2, V1], [V2, V1])).toEqual([FIRST])
})

test('an entry released late is new although it sits below an installed one', async ($, on) => {
  const host = fakeInstall(on, { installed: [FIRST, V2], served: [{ ...FIRST, version: '0.7.2' }, LATE, V2] })
  const ui = await mountChecked($, host)

  expect(host.toasts[0]).toBe("Stella plugin 0.7.2 is available (you have 0.7.1): /stella to see what's new and update.")
  expect(await ui.find({ type: 'Text', text: /Late\. \(0\.7\.1\)/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /First\./ })).toBeUndefined()
  await ui.unmount()
})
