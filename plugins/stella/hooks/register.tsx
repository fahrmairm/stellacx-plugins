import type { EngineInterface, Register } from 'claude-code'

import { checkComments, checkpoint } from './comments'
import {
  adoptTask,
  belongsToStella,
  isDue,
  loadIfDue,
  refresh,
  REFRESH_MS,
  sessionTask,
  SERVER,
  snapshot,
} from './stella'
import type { Depth } from './stella'
import { checkForUpdate, updateSnapshot } from './update'
import { drawGlance, drawPane } from './views'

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

/** Set once the person closes the pane by hand: it no longer opens by itself, until /stella. */
const DISMISSED = 'paneDismissed'

/**
 * Opens the pane by itself only beside the chat in Desktop, only in a checkout that belongs to
 * Stella, and minimized (a widget the person expands). Not while the `openPaneAutomatically`
 * option is off or after the person closed the pane by hand; /stella opens it anywhere.
 */
async function openBesideTheChat($: EngineInterface, isAutomatic: boolean): Promise<void> {
  if (!isAutomatic || (await $.store.get(DISMISSED)) === true) {
    return
  }
  const surfaces = await $.session.surfaces()
  if (surfaces.includes('desktop') && !(await isOpen($)) && (await belongsToStella($))) {
    await $.ui.open({ id: PANE, title: TITLE, placement: 'widget' })
  }
}

async function isOpen($: EngineInterface): Promise<boolean> {
  const panes = await $.ui.panes()
  return panes.some(pane => pane.id === PANE && pane.isPlaced)
}

/** What the pane last drew: the minimized widget or the full pane. It draws again when that changes. */
let drawn: Depth = 'glance'

/** Brings an open pane up to date with what it draws; a closed one, or one behind another tab, loads nothing. */
async function refreshOpenPane($: EngineInterface): Promise<void> {
  const pane = (await $.ui.panes()).find(item => item.id === PANE)
  if (pane?.isPlaced && (drawn === 'glance' || pane.isShown)) {
    await refresh($, drawn)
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
  const isAutomatic = options.openPaneAutomatically !== false

  // Claude Desktop starts its sessions headless (an SDK host) and attaches its surface afterwards,
  // so the pane opens on whichever comes last: the session's start or Desktop attaching.
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'stella', description: 'Open the Stella pane: your tasks, what waits for you' })
    // The project and this session's task only: the pane loads its lists when it is drawn.
    void refresh($, 'session').then(() => openBesideTheChat($, isAutomatic))
    void checkForUpdate($)
    everyMinute($, () => {
      void refreshOpenPane($)
      void checkComments($) // With the pane closed too: the session needs to hear about comments.
    })
    return next(e)
  })

  on('session.attach', { surface: 'desktop' }, async ($, e, next) => {
    const attached = await next(e)
    void refresh($, 'session').then(() => openBesideTheChat($, isAutomatic))
    return attached
  })

  on('command.run', { command: 'stella' }, async $ => {
    await $.store.set(DISMISSED, false)
    await $.ui.open({ id: PANE, title: TITLE, focus: true })
    void refresh($)
    return { text: 'Stella pane opened.' }
  })

  // Closing the pane by hand says the person does not want it opening by itself.
  on('ui.close', { id: PANE }, async ($, e, next) => {
    if (e.origin.kind === 'person' && (await $.store.get(DISMISSED)) !== true) {
      await $.store.set(DISMISSED, true)
      $.ui.toast('The Stella pane no longer opens by itself: /stella opens it again.')
    }
    return next(e)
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
}
