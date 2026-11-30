import type { EngineInterface, Register } from 'claude-code'

import { adoptTask, belongsToStella, refresh, SERVER, snapshot } from './stella'
import { checkForUpdate, updateSnapshot } from './update'
import { drawGlance, drawPane } from './views'

const PANE = 'stella'
const TITLE = 'Stella'
const REFRESH_MS = 60_000
/** The Stella tools that make a task this session's task when the session calls them. */
const CLAIMING_TOOLS = new Set(['claim_task', 'start_task'])
const TOOL_PREFIX = `mcp__${SERVER.replace(/[^a-zA-Z0-9]/g, '_')}__`

/**
 * Opens the pane by itself only beside the chat in Desktop, and only in a checkout that belongs to
 * Stella; /stella opens it anywhere.
 */
async function openBesideTheChat($: EngineInterface): Promise<void> {
  const surfaces = await $.session.surfaces()
  if (surfaces.includes('desktop') && !(await isOpen($)) && (await belongsToStella($))) {
    await $.ui.open({ id: PANE, title: TITLE })
  }
}

async function isOpen($: EngineInterface): Promise<boolean> {
  const panes = await $.ui.panes()
  return panes.some(pane => pane.id === PANE && pane.isPlaced)
}

export const register: Register = on => {
  // Claude Desktop starts its sessions headless (an SDK host) and attaches its surface afterwards,
  // so the pane opens on whichever comes last: the session's start or Desktop attaching.
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'stella', description: 'Open the Stella pane: your tasks, what waits for you' })
    void refresh($).then(() => openBesideTheChat($))
    void checkForUpdate($)
    $.clock.every(REFRESH_MS, () => {
      void isOpen($).then(open => (open ? refresh($) : undefined))
    })
    return next(e)
  })

  on('session.attach', { surface: 'desktop' }, async ($, e, next) => {
    const attached = await next(e)
    void refresh($).then(() => openBesideTheChat($))
    return attached
  })

  on('command.run', { command: 'stella' }, async $ => {
    await $.ui.open({ id: PANE, title: TITLE, focus: true })
    void refresh($)
    return { text: 'Stella pane opened.' }
  })

  // The session claiming or starting a task itself makes that task this session's task.
  on('tool.call', async ($, e, next) => {
    const result = await next(e)
    const tool = String(e.tool)
    if (tool.startsWith(TOOL_PREFIX) && CLAIMING_TOOLS.has(tool.slice(TOOL_PREFIX.length))) {
      const input = e as unknown as { slug?: unknown }
      if (typeof input.slug === 'string' && input.slug) {
        void adoptTask($, input.slug)
      }
    }
    return result
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const ui = $.ui.resolve(e)
    const snap = await snapshot($)
    if (e.props.placement === 'widget') {
      return drawGlance(ui, snap)
    }
    const notice = await updateSnapshot($)
    return drawPane($, ui, snap, notice, Math.max(20, e.props.bodyColumns), await $.clock.now())
  })
}
