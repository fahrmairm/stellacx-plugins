import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { PluginRelease, PluginUpdate } from '../types'

/**
 * Keeps the plugin current. Claude Code installs a marketplace plugin under
 * `<config>/plugins/cache/<marketplace>/<plugin>/<version>`, and for Stella's plugin (an archive
 * with no version) `<version>` is the first 12 hex digits of the zip's sha256, which the live
 * marketplace.json pins. A folder whose name is not such a digest (`claude --plugin-dir`, a
 * mods folder) is not an install, and nothing is checked.
 *
 * Third-party marketplaces do not update by themselves: the pane offers the update, and to turn
 * on `autoUpdate` for the marketplace in the user's settings.
 */

const DIGEST = /^[0-9a-f]{12}$/
const INSTALL = /^(.*)\/plugins\/cache\/([^/]+)\/[^/]+\/([^/]+)\/?$/
/** The most versions the notice lists when the install's own version is unknown. */
const MAX_UNKNOWN_CHANGES = 3
/** Each `claude plugin …` step may fetch the zip: give it time. */
const UPDATE_TIMEOUT_MS = 120_000

export const NO_UPDATE: PluginUpdate = {
  configDir: null,
  marketplace: null,
  marketplaceUrl: null,
  installed: null,
  latest: null,
  installedVersion: null,
  latestVersion: null,
  changes: [],
  isAutoUpdating: true,
  isAutoUpdateDeclined: false,
  isUpdated: false,
}

export const pluginUpdate = atom({ plugin: 'stella', key: 'pluginUpdate' } as const, NO_UPDATE)

type Json = Record<string, unknown>

function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Where a marketplace install keeps the plugin, or null for a folder loaded as it is. */
export function installOf(root: string): { configDir: string; marketplace: string; version: string } | null {
  const match = INSTALL.exec(root.replace(/\\/g, '/'))
  if (!match || !DIGEST.test(match[3] ?? '')) {
    return null
  }
  return { configDir: match[1] ?? '', marketplace: match[2] ?? '', version: match[3] ?? '' }
}

/** The marketplace as the settings declare it (`extraKnownMarketplaces`), if they do. */
async function declared($: EngineInterface, marketplace: string): Promise<Json | null> {
  const all: unknown = await $.settings.read({ key: 'extraKnownMarketplaces' })
  const entry = isObject(all) ? all[marketplace] : null
  return isObject(entry) ? entry : null
}

/** The catalog's URL: the declared `url` source, else next to the plugin's MCP endpoint. */
async function catalogUrl($: EngineInterface, root: string, entry: Json | null): Promise<string | null> {
  const source = entry && isObject(entry.source) ? entry.source : null
  if (source?.source === 'url' && typeof source.url === 'string') {
    return source.url
  }
  const config: unknown = JSON.parse(await $.fs.read(`${root}/.mcp.json`))
  const servers = isObject(config) && isObject(config.mcpServers) ? config.mcpServers : {}
  const server = Object.values(servers).find(isObject)
  const mcpUrl = server && typeof server.url === 'string' ? server.url : null
  return mcpUrl ? mcpUrl.replace(/\/mcp\/?$/, '/claude/marketplace.json') : null
}

/** The releases a `CHANGELOG.json` text lists, newest first; none when it is not one. */
export function releasesOf(text: string): PluginRelease[] {
  const data: unknown = JSON.parse(text)
  const versions = isObject(data) && Array.isArray(data.versions) ? data.versions.filter(isObject) : []
  return versions
    .filter(item => typeof item.version === 'string')
    .map(item => ({
      ...(typeof item.id === 'string' ? { id: item.id } : {}),
      version: String(item.version),
      date: typeof item.date === 'string' ? item.date : '',
      changes: Array.isArray(item.changes) ? item.changes.filter((line): line is string => typeof line === 'string') : [],
    }))
}

/** The install's own releases, read from its folder; none for an install from before the changelog. */
async function installedReleases($: EngineInterface, root: string): Promise<PluginRelease[]> {
  try {
    return releasesOf(await $.fs.read(`${root}/CHANGELOG.json`))
  } catch {
    return []
  }
}

/** The releases Stella serves next to the catalog, or none when it serves no changelog. */
async function servedReleases($: EngineInterface, catalog: string): Promise<PluginRelease[]> {
  try {
    const response = await $.http.fetch(catalog.replace(/marketplace\.json$/, 'changelog.json'))
    return response.ok ? releasesOf(response.text) : []
  } catch {
    return []
  }
}

/**
 * The served releases the install does not have (a few of the newest when it lists none itself).
 * Compared one by one, not by position: a change that was released late sits below newer ones.
 */
export function newerThan(served: PluginRelease[], installed: PluginRelease[]): PluginRelease[] {
  if (installed.length === 0) {
    return served.slice(0, MAX_UNKNOWN_CHANGES)
  }
  const known = new Set(installed.map(item => item.id ?? item.version))
  return served.filter(item => !known.has(item.id ?? item.version))
}

/** "Stella plugin 0.6.0 is available (you have 0.5.0)", in as much as is known. */
export function availableText(state: PluginUpdate): string {
  const { installedVersion: mine, latestVersion: latest } = state
  if (latest && mine && latest !== mine) {
    return `Stella plugin ${latest} is available (you have ${mine})`
  }
  if (latest && mine) {
    return `A newer build of Stella plugin ${latest} is available`
  }
  if (latest) {
    return `Stella plugin ${latest} is available`
  }
  return 'A new version of the Stella plugin is available'
}

/** Compares the installed version with the live catalog, once per session. */
export async function checkForUpdate($: EngineInterface): Promise<void> {
  try {
    // The plugin's folder as its command hooks get it (`$.plugin.root` names the same one).
    const root = (await $.process.hookEnv()).CLAUDE_PLUGIN_ROOT ?? ''
    const install = installOf(root)
    if (!install) {
      return
    }
    const entry = await declared($, install.marketplace)
    const url = await catalogUrl($, root, entry)
    if (!url) {
      return
    }
    const response = await $.http.fetch(url)
    if (!response.ok) {
      return
    }
    const catalog: unknown = JSON.parse(response.text)
    const plugins = isObject(catalog) && Array.isArray(catalog.plugins) ? catalog.plugins.filter(isObject) : []
    const listed = plugins.find(item => item.name === $.plugin.name)
    const source = listed && isObject(listed.source) ? listed.source : null
    const latest = source && typeof source.sha256 === 'string' ? source.sha256.slice(0, 12) : null
    const mine = await installedReleases($, root)
    const served = latest !== null && latest !== install.version ? await servedReleases($, url) : []
    const state: PluginUpdate = {
      configDir: install.configDir,
      marketplace: install.marketplace,
      marketplaceUrl: url,
      installed: install.version,
      latest,
      installedVersion: mine[0]?.version ?? null,
      latestVersion: served[0]?.version ?? null,
      changes: newerThan(served, mine),
      isAutoUpdating: entry?.autoUpdate === true,
      isAutoUpdateDeclined: (await $.store.get('autoUpdateDeclined')) === true,
      isUpdated: false,
    }
    await update($, pluginUpdate, () => state)
    if (isOutdated(state) && (await $.store.get('updateNoticed')) !== latest) {
      await $.store.set('updateNoticed', latest)
      $.ui.toast(`${availableText(state)}: /stella to see what's new and update.`)
    }
  } catch {
    // Offline, or the catalog moved: the check runs again next session, and the pane works without it.
  }
}

export function isOutdated(state: PluginUpdate): boolean {
  return !state.isUpdated && state.latest !== null && state.installed !== null && state.latest !== state.installed
}

async function claude($: EngineInterface, args: string[]): Promise<void> {
  // The engine's own executable: Claude Desktop's is not on PATH.
  const executable = (await $.env.get('CLAUDE_CODE_EXECPATH')) || 'claude'
  const run = await $.process.run([executable, ...args], { timeoutMs: UPDATE_TIMEOUT_MS })
  if (run.exitCode !== 0) {
    throw new Error(run.stderr.trim() || run.stdout.trim() || `claude ${args.join(' ')} failed`)
  }
}

/** Installs the latest version; it loads in the next session. */
export async function updatePlugin($: EngineInterface): Promise<void> {
  const state = await read($, pluginUpdate)
  if (!state.marketplace) {
    return
  }
  await claude($, ['plugin', 'marketplace', 'update', state.marketplace])
  await claude($, ['plugin', 'update', `${$.plugin.name}@${state.marketplace}`])
  await update($, pluginUpdate, current => ({ ...current, isUpdated: true }))
  $.ui.toast(`${updatedText(state)}: new sessions load the new version.`)
}

/** "Stella plugin updated to 0.6.0", or without the version when it is unknown. */
export function updatedText(state: PluginUpdate): string {
  return state.latestVersion ? `Stella plugin updated to ${state.latestVersion}` : 'Stella plugin updated'
}

/** Sets `autoUpdate` on the marketplace in the user's settings.json, keeping everything else. */
export async function enableAutoUpdate($: EngineInterface): Promise<void> {
  const state = await read($, pluginUpdate)
  if (!state.configDir || !state.marketplace || !state.marketplaceUrl) {
    return
  }
  const path = `${state.configDir}/settings.json`
  const settings: unknown = (await $.fs.exists(path)) ? JSON.parse(await $.fs.read(path)) : {}
  if (!isObject(settings)) {
    throw new Error(`${path} does not hold a JSON object.`)
  }
  const marketplaces = isObject(settings.extraKnownMarketplaces) ? settings.extraKnownMarketplaces : {}
  const entry = isObject(marketplaces[state.marketplace])
    ? marketplaces[state.marketplace]
    : { source: { source: 'url', url: state.marketplaceUrl } }
  const next = {
    ...settings,
    extraKnownMarketplaces: { ...marketplaces, [state.marketplace]: { ...(entry as Json), autoUpdate: true } },
  }
  await $.fs.write(path, `${JSON.stringify(next, null, 2)}\n`)
  await update($, pluginUpdate, current => ({ ...current, isAutoUpdating: true }))
  $.ui.toast('Stella plugin updates now install by themselves when Claude Code starts.')
}

/** "Not now": the pane stops offering auto-update on this machine. */
export async function declineAutoUpdate($: EngineInterface): Promise<void> {
  await $.store.set('autoUpdateDeclined', true)
  await update($, pluginUpdate, current => ({ ...current, isAutoUpdateDeclined: true }))
}

export async function updateSnapshot($: EngineInterface): Promise<PluginUpdate> {
  return read($, pluginUpdate)
}
