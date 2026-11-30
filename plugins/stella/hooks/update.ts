import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { PluginUpdate } from '../types'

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
/** Each `claude plugin …` step may fetch the zip: give it time. */
const UPDATE_TIMEOUT_MS = 120_000

export const NO_UPDATE: PluginUpdate = {
  configDir: null,
  marketplace: null,
  marketplaceUrl: null,
  installed: null,
  latest: null,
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
    const state: PluginUpdate = {
      configDir: install.configDir,
      marketplace: install.marketplace,
      marketplaceUrl: url,
      installed: install.version,
      latest,
      isAutoUpdating: entry?.autoUpdate === true,
      isAutoUpdateDeclined: (await $.store.get('autoUpdateDeclined')) === true,
      isUpdated: false,
    }
    await update($, pluginUpdate, () => state)
    if (isOutdated(state) && (await $.store.get('updateNoticed')) !== latest) {
      await $.store.set('updateNoticed', latest)
      $.ui.toast('A new version of the Stella plugin is available: /stella to update.')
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
  $.ui.toast('Stella plugin updated: new sessions load the new version.')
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
