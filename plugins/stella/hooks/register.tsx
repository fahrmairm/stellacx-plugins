import type { EngineInterface, Register } from 'claude-code'

import { checkComments, checkCommentsIfDue, checkpoint } from './comments'
import {
  adoptTask,
  belongsToStella,
  isDue,
  isRowDue,
  isSessionDue,
  loadIfDue,
  refresh,
  REFRESH_MS,
  sessionTask,
  setClosedByHand,
  SERVER,
  snapshot,
  wasClosedByHand,
} from './stella'
import type { Depth } from './stella'
import { checkForUpdate, updateSnapshot } from './update'
import { drawGlance, drawPane, drawRow } from './views'

const PANE = 'stella'
const TITLE = 'Stella'
/** The earliest first run of the minute timer, so it never falls together with the session's start. */
const MIN_TIMER_DELAY_MS = 5_000
/** The Stella tools that make a task this session's task when the session calls them. */
const CLAIMING_TOOLS = new Set(['claim_task', 'start_task'])
const TOOL_PREFIX = `mcp__${SERVER.replace(/[^a-zA-Z0-9]/g, '_')}__`
/** The `stella-task: KEY/SLUG` marker an "Open in…" prompt ends with. */
const TASK_MARKER = /stella-task:\s*([A-Za-z0-9_-]+)\/([A-Za-z0-9_-]+)/
const PR_CREATE = /\bgh\s+pr\s+create\b/

/**
 * The calls that end a step of the work on a task that the Stella server cannot see (STE-2154):
 * before them the session takes new comments into account. The server refuses its own checkpoint
 * tools (a plan, a pull request, a report) itself (STE-2174). Answers what the call does, for the
 * refusal, or null for another call.
 */
function checkpointOf(e: Record<string, unknown>): string | null {
  const tool = String(e.tool)
  if (tool === 'ExitPlanMode') {
    return 'finalise the plan'
  }
  if (tool === 'Bash') {
    return typeof e.command === 'string' && PR_CREATE.test(e.command) ? 'open the pull request' : null
  }
  return null
}

/** Whether a Stella comment tool call is about this task (`app_label="tasks"`, `model="task"`). */
function isOnTask(e: Record<string, unknown>, slug: string): boolean {
  return e.app_label === 'tasks' && e.model === 'task' && e.slug === slug
}

/** Set once the person hides the row above the prompt, on this machine, until /stella. */
const ROW_HIDDEN = 'rowHidden'

/**
 * Opens the pane by itself only while the `openPaneAutomatically` option is on, beside the chat in
 * Desktop and in a checkout that belongs to Stella. It asks for the minimized widget, which Desktop
 * does not draw yet (it docks the pane instead, anthropics/claude-code#110908): off by default.
 */
async function openBesideTheChat($: EngineInterface, isAutomatic: boolean): Promise<void> {
  if (!isAutomatic || (await wasClosedByHand($))) {
    return
  }
  const surfaces = await $.session.surfaces()
  if (surfaces.includes('desktop') && !(await isOpen($)) && (await belongsToStella($))) {
    await $.ui.open({ id: PANE, title: TITLE, placement: 'widget' })
    $.ui.invalidate('ui.render')
  }
}

/** Opens the pane in full because the person asked: with /stella or the row above the prompt. */
async function openPane($: EngineInterface): Promise<void> {
  await setClosedByHand($, false)
  await $.store.set(ROW_HIDDEN, false)
  await $.ui.open({ id: PANE, title: TITLE, focus: true })
  $.ui.invalidate('ui.render') // The row above the prompt makes way for the pane.
  void refresh($)
}

/** Whether the row above the prompt stands in for the pane: closed, in a Stella checkout, not hidden. */
async function isRowWanted($: EngineInterface): Promise<boolean> {
  return (await belongsToStella($)) && (await $.store.get(ROW_HIDDEN)) !== true && !(await isOpen($))
}

async function hideRow($: EngineInterface): Promise<void> {
  await $.store.set(ROW_HIDDEN, true)
  $.ui.invalidate('ui.render')
  $.ui.toast('The Stella row is hidden. /stella opens the pane and brings the row back.')
}

async function isOpen($: EngineInterface): Promise<boolean> {
  const panes = await $.ui.panes()
  return panes.some(pane => pane.id === PANE && pane.isPlaced)
}

/** What the pane last drew: the minimized widget or the full pane. It draws again when that changes. */
let drawn: Depth = 'glance'

/**
 * Brings what is on screen up to date: an open pane with what it draws (nothing while it is behind
 * another tab), else the row above the prompt, less often. While the project of this session is not
 * known because its lookup failed, it looks it up again: only then the row can show.
 */
async function refreshWhatShows($: EngineInterface): Promise<void> {
  const pane = (await $.ui.panes()).find(item => item.id === PANE)
  if (pane?.isPlaced) {
    if (drawn === 'glance' || pane.isShown) {
      await refresh($, drawn)
    }
    return
  }
  if (!(await $.session.surfaces()).includes('desktop')) {
    return
  }
  if (await isSessionDue($)) {
    await refresh($, 'session')
  }
  if ((await isRowWanted($)) && (await isRowDue($))) {
    await refresh($, 'glance')
  }
}

/**
 * Runs `tick` every minute, first after a random part of one: a plugin update restarts the timers of
 * every open session in the same second, and without it they would all call Stella together (STE-7687).
 */
function everyMinute($: EngineInterface, tick: () => void): void {
  const delay = MIN_TIMER_DELAY_MS + Math.random() * (REFRESH_MS - MIN_TIMER_DELAY_MS)
  $.clock.after(Math.floor(delay), () => {
    tick()
    $.clock.every(REFRESH_MS, tick)
  })
}

export const register: Register = (on, options) => {
  const isAutomatic = options.openPaneAutomatically === true

  // Claude Desktop starts its sessions headless (an SDK host) and attaches its surface afterwards,
  // so the pane opens on whichever comes last: the session's start or Desktop attaching.
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'stella', description: 'Open the Stella pane: your tasks, what waits for you' })
    // The project and this session's task only: the pane loads its lists when it is drawn.
    void refresh($, 'session').then(() => openBesideTheChat($, isAutomatic))
    void checkForUpdate($)
    everyMinute($, () => {
      void refreshWhatShows($)
      void checkCommentsIfDue($) // With the pane closed too: the session needs to hear about comments.
    })
    return next(e)
  })

  on('session.attach', { surface: 'desktop' }, async ($, e, next) => {
    const attached = await next(e)
    void refresh($, 'session').then(() => openBesideTheChat($, isAutomatic))
    return attached
  })

  on('command.run', { command: 'stella' }, async $ => {
    await openPane($)
    return { text: 'Stella pane opened.' }
  })

  // The row above the prompt takes the place of a closed pane.
  on('ui.close', { id: PANE }, async ($, e, next) => {
    if (e.origin.kind === 'person') {
      await setClosedByHand($, true)
    }
    const closed = await next(e)
    $.ui.invalidate('ui.render')
    return closed
  }).catch(($, e, next) => next(e))

  // An "Open in…" prompt names its task: the session works on it from the first prompt on, and
  // hears about the comments already there.
  on('prompt.submit', async ($, e, next) => {
    const marker = TASK_MARKER.exec(String(e.text ?? ''))
    if (marker?.[2] && (await sessionTask($)) !== marker[2]) {
      void adoptTask($, marker[2]).then(() => checkComments($))
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  // The session claiming or starting a task itself makes that task this session's task. On that
  // task (hooks/comments.ts), finalising a plan or opening a pull request waits until unread
  // comments were read, and reading or writing one refreshes the server's unread count.
  on('tool.call', async ($, e, next) => {
    const input = e as unknown as Record<string, unknown>
    const slug = await sessionTask($)
    const what = slug ? checkpointOf(input) : null
    if (slug && what) {
      const deny = await checkpoint($, slug, what)
      if (deny) {
        return { deny }
      }
    }
    const result = await next(e)
    const tool = String(e.tool)
    const name = tool.startsWith(TOOL_PREFIX) ? tool.slice(TOOL_PREFIX.length) : null
    if (name && CLAIMING_TOOLS.has(name) && typeof input.slug === 'string' && input.slug) {
      void adoptTask($, input.slug)
    } else if (slug && (name === 'list_comments' || name === 'create_comment') && isOnTask(input, slug)) {
      void checkComments($)
    }
    return result
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const ui = $.ui.resolve(e)
    const snap = await snapshot($)
    const now = await $.clock.now()
    const depth: Depth = e.props.placement === 'widget' ? 'glance' : 'pane'
    drawn = depth
    if (isDue(snap.load, depth, now)) {
      // Not from here: a drawing may not write the state a load fills.
      $.clock.after(1, () => void loadIfDue($, depth))
    }
    if (depth === 'glance') {
      return drawGlance(ui, snap)
    }
    const notice = await updateSnapshot($)
    return drawPane($, ui, snap, notice, Math.max(20, e.props.bodyColumns), now)
  })

  // The way into a closed pane that needs no command: Desktop offers a plugin no entry of its own in
  // the side panel's menu or the session's side bar. It draws what is known and loads nothing: every
  // open session draws it at once after a plugin update (STE-7687), the timer brings the data.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.surface !== 'desktop' || e.props.hasSurvey || !(await isRowWanted($))) {
      return next(e)
    }
    return drawRow($.ui.resolve(e), await snapshot($), await sessionTask($), {
      open: () => openPane($),
      hide: () => hideRow($),
    })
  })
}
