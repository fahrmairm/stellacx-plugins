import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On, RenderSurface } from 'claude-code'

import { isDue } from '../hooks/stella'

const PLUGIN = 'stella'
const PANE = {
  plugin: PLUGIN,
  component: 'Pane',
  requestId: 'stella',
  props: {
    title: 'Stella',
    isFocused: false,
    bodyColumns: 60,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const
const ROW = {
  plugin: PLUGIN,
  component: 'AbovePrompt',
  requestId: 'above-prompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 100,
    scroll: { offset: 0, bodyRows: 10 },
    view: {},
  },
} as const
const SURFACES = ['terminal', 'desktop'] as const
const ME = 'dev@example.test'

type Args = Record<string, unknown>
type Call = { tool: string; args: Args }

function task(slug: string, extra: Args = {}): Args {
  return {
    slug,
    id: slug,
    title: `Task ${slug}`,
    summary: null,
    status: 'in_progress',
    status_title: 'In Progress',
    status_type: 1,
    activity: 'quickfix',
    activity_status_label: 'Manual',
    priority: 'high',
    priority_value: 3,
    assigned_to: ME,
    url: `https://stella.example.test/tasks/details/${slug}/open/`,
    pr_url: null,
    ...extra,
  }
}

function answer(tool: string, args: Args): unknown {
  switch (tool) {
    case 'list_projects':
      return { acting_as: ME, projects: [{ key: 'STE', name: 'Stella', organization: 'Acme' }] }
    case 'get_tasks':
      return args.waiting_for_input
        ? {
            tasks: [
              task('STE-9', {
                waiting: { on: 'input', asked: ME, input_request: { id: 5, title: 'Approve the plan?' } },
              }),
            ],
          }
        : { tasks: [task('STE-8', { status: 'done', status_title: 'Done', status_type: 2 }), task('STE-7')].filter(
            item => args.is_closed === undefined || args.is_closed === (item.status_type === 2),
          ) }
    case 'get_task_input_requests':
      return [
        { id: 5, slug: 'R-5', title: 'Approve the plan?', message: 'Is the plan fine?', request_type: 'question', status: 'pending', messages: [] },
      ]
    case 'get_task':
      return task(String(args.slug), { description: '## Plan\n\nShip it.', pr_url: 'https://github.com/acme/app/pull/1' })
    case 'get_task_statuses':
      return [
        { name: 'in_progress', title: 'In Progress' },
        { name: 'review', title: 'In Review' },
      ]
    case 'claim_task':
      return { ...task(String(args.slug)), work_on_it: { prompt: `Work on ${String(args.slug)} on its branch.` } }
    case 'create_task':
      return { id: 'STE-10', slug: 'STE-10' }
    case 'resolve_repo_project':
      return { matches: args.git_remote === 'https://github.com/acme/app' ? [{ project_key: 'STE', connector_id: 1 }] : [] }
    default:
      return {}
  }
}

/** Stands for the stella MCP server, the checkout's git and the prompt box beneath the plugin. */
function fakeHost(on: On, branch = 'agent/ste-7-pane', origin = 'git@github.com:acme/app.git', stored: Args = {}) {
  const calls: Call[] = []
  const filled: string[] = []
  /** What a test changes about the server: a `get_tasks` held until released, every call failing, nothing waiting. */
  const server: { held: Promise<void> | null; isDown: boolean; isIdle: boolean } = { held: null, isDown: false, isIdle: false }
  mock.store(on, stored)
  const clock = mock.clock(on)
  on('mcp.call', async (_$, e) => {
    calls.push({ tool: e.tool, args: e.args })
    if (server.isDown) {
      return { value: { content: [{ type: 'text', text: 'Stella is down' }], isError: true } }
    }
    if (e.tool === 'get_tasks') {
      await server.held
      if (server.isIdle && e.args.waiting_for_input) {
        return { value: { content: [{ type: 'text', text: '{"tasks": []}' }], isError: false } }
      }
    }
    const data = { result: answer(e.tool, e.args) }
    return { value: { content: [{ type: 'text', text: JSON.stringify(data) }], isError: false } }
  })
  on('process.run', (_$, e) => {
    const isBranch = e.argv.includes('--show-current')
    return { value: { exitCode: 0, stdout: isBranch ? branch : origin, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  on('prompt.fill', (_$, e) => {
    filled.push(e.text)
    return { isFilled: true }
  })
  on('ui.toast', () => ({ value: undefined }))
  return { calls, filled, clock, server }
}

test('the pane lists open coding tasks and this session task, on every surface', async ($, on) => {
  const host = fakeHost(on)
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface })
    await ui.press({ key: 'refresh' })

    expect(await ui.find({ key: 'task-STE-7' })).toBeDefined()
    expect(await ui.find({ key: 'task-STE-8' })).toBeUndefined()
    expect(await ui.find({ type: 'Text', text: /This session's task/ })).toBeDefined()
    expect((await ui.find({ key: 'tab-waiting' }))?.text).toContain('Waiting 1')
    await ui.unmount()
  }
  const listed = host.calls.find(call => call.tool === 'get_tasks' && !call.args.waiting_for_input)
  expect(listed?.args.assigned_to_email).toBe(ME)
  expect(listed?.args.project_key).toBe('STE')
  // The server leaves closed tasks out: 50 done ones of a high priority would fill the page.
  expect(listed?.args.is_closed).toBe(false)
})

test('Work on it claims the task and fills the prompt box', async ($, on) => {
  const host = fakeHost(on, 'main')
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface })
    await ui.press({ key: 'refresh' })
    await ui.press({ key: 'task-STE-7' })

    expect(await ui.find({ type: 'Markdown', key: 'description' })).toBeDefined()
    await ui.press({ key: 'work-on-it' })

    expect(host.calls.some(call => call.tool === 'claim_task' && call.args.slug === 'STE-7')).toBe(true)
    expect(host.filled.at(-1)).toBe('Work on STE-7 on its branch.')
    await ui.press({ key: 'back' })
    await ui.unmount()
  }
})

test('an answer to an input request is sent and resolves it', async ($, on) => {
  const host = fakeHost(on)
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface })
    await ui.press({ key: 'refresh' })
    await ui.press({ key: 'tab-waiting' })
    await ui.input({ key: 'reply-5', text: 'Looks good' })

    const sent = host.calls.filter(call => call.tool === 'respond_to_input_request').at(-1)
    expect(sent?.args).toEqual({ project_key: 'STE', request_id: 5, message: 'Looks good', resolve: true })
    await ui.press({ key: 'tab-tasks' })
    await ui.unmount()
  }
})

test('quick capture creates a task assigned to me', async ($, on) => {
  const host = fakeHost(on)
  for (const surface of SURFACES) {
    const ui = await $.ui.mount({ ...PANE, surface })
    await ui.press({ key: 'refresh' })
    await ui.press({ key: 'tab-new' })
    await ui.input({ key: 'new-title', text: 'Fix the flaky test', kind: 'change' })
    await ui.select({ key: 'new-priority', value: 'medium' })
    await ui.press({ key: 'create' })

    const created = host.calls.filter(call => call.tool === 'create_task').at(-1)
    expect(created?.args).toEqual({
      project_key: 'STE',
      title: 'Fix the flaky test',
      priority: 'medium',
      assigned_to_email: ME,
    })
    expect((await ui.find({ key: 'new-title' }))?.props.value).toBe('')
    await ui.press({ key: 'tab-tasks' })
    await ui.unmount()
  }
})

test('a Stella error shows in the pane', async ($, on) => {
  mock.store(on)
  mock.clock(on)
  on('mcp.call', () => ({ value: { content: [{ type: 'text', text: 'Project not found' }], isError: true } }))
  on('process.run', () => ({ value: { exitCode: 1, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }))
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'refresh' })

  expect(await ui.find({ type: 'Text', text: /Project not found/ })).toBeDefined()
  await ui.unmount()
})

/** /stella as the person types it in the composer. */
const STELLA_COMMAND = { command: 'stella', args: '', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 120 } } as const

type Opened = { id: string; placement?: string; focus?: boolean }

async function startOnDesktop($: Engine, on: On, origin: string, isAttachedLater = false) {
  const { opened } = await startOnDesktopWith($, on, origin, isAttachedLater)
  return opened.map(open => open.id)
}

/** Starts a Desktop session the way Claude Desktop does, recording each pane open with its seat. */
async function startOnDesktopWith(
  $: Engine,
  on: On,
  origin: string,
  isAttachedLater = false,
  stored: Args = {},
  branch = 'main',
  isDown = false,
) {
  const host = fakeHost(on, branch, origin, stored)
  host.server.isDown = isDown
  const opened: Opened[] = []
  const seat = { isShown: true }
  let surfaces: RenderSurface[] = isAttachedLater ? [] : ['desktop']
  on('command.register', () => ({ value: { command: 'stella' } }))
  on('session.surfaces', () => ({ value: surfaces }))
  on('ui.panes', () => ({ value: opened.map(open => ({ id: open.id, title: 'Stella', isShown: seat.isShown, isFocused: false, isPlaced: true })) }))
  on('ui.open', (_$, e) => {
    opened.push({ id: e.id, placement: e.placement, focus: e.focus })
    return { value: { isPlaced: true } }
  })
  on('session.start', (_$, e) => ({ cwd: e.cwd }))
  on('session.attach', (_$, e) => ({ clientId: e.clientId }))
  // Claude Desktop starts the session headless and attaches its surface afterwards.
  await $.session.start({ cwd: '/work/app', surface: isAttachedLater ? null : 'desktop', isInteractive: !isAttachedLater })
  // Moving the clock settles the event loop: the refresh session.start leaves running ends.
  await host.clock.advance(1)
  if (isAttachedLater) {
    expect(opened).toEqual([])
    surfaces = ['desktop']
    await $.session.attach({ surface: 'desktop', clientId: 'desktop:default' })
    await host.clock.advance(1)
  }
  return { opened, host, seat }
}

test('with the option on, Desktop opens the pane by itself in a checkout that belongs to Stella', { options: { openPaneAutomatically: true } }, async ($, on) => {
  const opened = await startOnDesktop($, on, 'https://github.com/acme/app.git')

  expect(opened).toEqual(['stella'])
})

test('Desktop opens the pane once it attaches to a session it started headless', { options: { openPaneAutomatically: true } }, async ($, on) => {
  const opened = await startOnDesktop($, on, 'https://github.com/acme/app.git', true)

  expect(opened).toEqual(['stella'])
})

test('Desktop leaves the pane closed in a checkout Stella does not know', { options: { openPaneAutomatically: true } }, async ($, on) => {
  const opened = await startOnDesktop($, on, 'git@github.com:someone/elsewhere.git')

  expect(opened).toEqual([])
})

test('Desktop is asked for the minimized pane, /stella opens it in full', { options: { openPaneAutomatically: true } }, async ($, on) => {
  const { opened, host } = await startOnDesktopWith($, on, 'https://github.com/acme/app.git')

  expect(opened).toEqual([{ id: 'stella', placement: 'widget', focus: undefined }])
  await $.command.run(STELLA_COMMAND)
  await host.clock.advance(1) // Settles the refresh /stella leaves running.
  expect(opened.at(-1)).toEqual({ id: 'stella', placement: undefined, focus: true })
})

test('the pane stays closed by itself unless the option is on', async ($, on) => {
  const opened = await startOnDesktop($, on, 'https://github.com/acme/app.git')

  expect(opened).toEqual([])
})

const WIDGET = { ...PANE, props: { ...PANE.props, placement: 'widget' } } as const
const APP = 'https://github.com/acme/app.git'

/** Counts the calls per Stella tool since the last `calls.length = 0`. */
function counted(calls: Call[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const { tool } of calls) {
    counts[tool] = (counts[tool] ?? 0) + 1
  }
  return counts
}

// STE-7687: a plugin update starts the plugin again in every open session at once.
test('a session start loads no tasks, and none again once the session knows its project', { options: { openPaneAutomatically: true } }, async ($, on) => {
  const { host, opened } = await startOnDesktopWith($, on, APP, true)

  expect(opened).toEqual([{ id: 'stella', placement: 'widget', focus: undefined }])
  expect(counted(host.calls)).toEqual({ list_projects: 1, resolve_repo_project: 1 })

  host.calls.length = 0
  await $.session.start({ cwd: '/work/app', surface: 'desktop', isInteractive: true })
  await host.clock.advance(1)
  expect(host.calls).toEqual([])
})

test('the row above the prompt opens the closed pane and makes way for it', async ($, on) => {
  const { host, opened } = await startOnDesktopWith($, on, APP, false, {}, 'agent/ste-7-pane')
  const ui = await $.ui.mount({ ...ROW, surface: 'desktop' })

  expect(await ui.find({ type: 'Text', text: /Stella · STE-7/ })).toBeDefined()
  await ui.press({ key: 'open-pane' })
  await host.clock.advance(1) // Settles the refresh the press leaves running.
  expect(opened).toEqual([{ id: 'stella', placement: undefined, focus: true }])
  await ui.redraw(ROW.props)
  expect(await ui.find({ key: 'open-pane' })).toBeUndefined()

  // Closed again, the row is back.
  opened.length = 0
  await ui.redraw(ROW.props)
  expect(await ui.find({ key: 'open-pane' })).toBeDefined()
  await ui.unmount()
})

test('the row shows only on Desktop, in a checkout Stella knows, and not over a survey', async ($, on) => {
  await startOnDesktopWith($, on, APP)
  const terminal = await $.ui.mount({ ...ROW, surface: 'terminal' })
  expect(await terminal.find({ key: 'open-pane' })).toBeUndefined()
  await terminal.unmount()
  const survey = await $.ui.mount({ ...ROW, props: { ...ROW.props, hasSurvey: true }, surface: 'desktop' })
  expect(await survey.find({ key: 'open-pane' })).toBeUndefined()
  await survey.unmount()
})

test('the row stays away in a checkout Stella does not know', async ($, on) => {
  const { host } = await startOnDesktopWith($, on, 'git@github.com:someone/elsewhere.git')
  const ui = await $.ui.mount({ ...ROW, surface: 'desktop' })
  expect(await ui.find({ key: 'open-pane' })).toBeUndefined()

  host.calls.length = 0
  await host.clock.advance(600_000)
  expect(host.calls).toEqual([])
  await ui.unmount()
})

test('the row shows once a lookup that failed at the start succeeds, tried again ever less often', async ($, on) => {
  const { host } = await startOnDesktopWith($, on, APP, false, {}, 'main', true)
  const ui = await $.ui.mount({ ...ROW, surface: 'desktop' })
  expect(await ui.find({ key: 'open-pane' })).toBeUndefined()

  // Failing on, it asks after 1, 2 and 4 minutes, then every 5: four times in 15 minutes, not 15.
  host.calls.length = 0
  await host.clock.advance(900_000)
  expect(counted(host.calls)).toEqual({ list_projects: 4 })

  host.server.isDown = false
  await host.clock.advance(360_000)
  expect(await ui.find({ key: 'open-pane' })).toBeDefined()
  await ui.unmount()
})

test('a hidden row stays hidden and loads nothing until /stella', async ($, on) => {
  const { host, opened } = await startOnDesktopWith($, on, APP)
  const ui = await $.ui.mount({ ...ROW, surface: 'desktop' })
  await ui.press({ key: 'hide-row' })
  await ui.redraw(ROW.props)
  expect(await ui.find({ key: 'open-pane' })).toBeUndefined()

  host.calls.length = 0
  await host.clock.advance(600_000)
  expect(host.calls).toEqual([])
  await $.session.start({ cwd: '/work/app', surface: 'desktop', isInteractive: true })
  await ui.redraw(ROW.props)
  expect(await ui.find({ key: 'open-pane' })).toBeUndefined()

  await $.command.run(STELLA_COMMAND)
  await host.clock.advance(1) // Settles the refresh /stella leaves running.
  opened.length = 0 // The pane is closed again.
  await ui.redraw(ROW.props)
  expect(await ui.find({ key: 'open-pane' })).toBeDefined()
  await ui.unmount()
})

// STE-7687: every open session draws its row at once after a plugin update.
test('drawing the row loads nothing, the timer loads it at a moment of its own and every five minutes', async ($, on) => {
  const { host } = await startOnDesktopWith($, on, APP, false, {}, 'agent/ste-7-pane')
  host.calls.length = 0
  const ui = await $.ui.mount({ ...ROW, surface: 'desktop' })
  await ui.redraw(ROW.props)
  await host.clock.advance(4_990)
  expect(host.calls).toEqual([])

  await host.clock.advance(55_008)
  expect(counted(host.calls)).toEqual({ get_task: 1, get_tasks: 1, list_comments: 1 })
  expect(await ui.find({ type: 'Text', text: /Stella · STE-7 · In Progress · 1 waiting/ })).toBeDefined()

  host.calls.length = 0
  await host.clock.advance(240_000)
  expect(counted(host.calls)).toEqual({ list_comments: 4 })
  await host.clock.advance(60_000)
  expect(counted(host.calls)).toEqual({ get_task: 1, get_tasks: 1, list_comments: 5 })
  await ui.unmount()
})

test('a row whose load fails tries again after five minutes, not every minute', async ($, on) => {
  const { host } = await startOnDesktopWith($, on, APP)
  host.server.isDown = true
  host.calls.length = 0
  await host.clock.advance(180_000)
  expect(counted(host.calls)).toEqual({ get_tasks: 1 })
})

test('the minimized widget loads this session task and the waiting count, not the lists', { options: { openPaneAutomatically: true } }, async ($, on) => {
  const { host } = await startOnDesktopWith($, on, APP, false, {}, 'agent/ste-7-pane')
  host.calls.length = 0
  const ui = await $.ui.mount({ ...WIDGET, surface: 'desktop' })
  await host.clock.advance(1)

  expect(await ui.find({ type: 'Text', text: /STE-7 · In Progress · 1 waiting/ })).toBeDefined()
  expect(counted(host.calls)).toEqual({ get_task: 1, get_tasks: 1 })
  expect(host.calls.find(call => call.tool === 'get_tasks')?.args.waiting_for_input).toBe(true)

  // Every minute the same two calls and the comment watcher's, and none because it was drawn again.
  await host.clock.advance(120_000)
  expect(counted(host.calls)).toEqual({ get_task: 3, get_tasks: 3, list_comments: 2 })
  await ui.unmount()
})

test('expanding the pane loads its lists, and the minute timer keeps them up to date', { options: { openPaneAutomatically: true } }, async ($, on) => {
  const { host, seat } = await startOnDesktopWith($, on, APP)
  const ui = await $.ui.mount({ ...WIDGET, surface: 'desktop' })
  await host.clock.advance(1)
  host.calls.length = 0
  await ui.redraw(PANE.props)
  await host.clock.advance(1)

  expect(await ui.find({ key: 'task-STE-7' })).toBeDefined()
  expect(counted(host.calls).get_tasks).toBe(2)
  expect(counted(host.calls).get_task_input_requests).toBeUndefined()

  host.calls.length = 0
  await host.clock.advance(60_000)
  expect(counted(host.calls).get_tasks).toBe(2)

  // Behind another pane's tab nobody sees the lists.
  seat.isShown = false
  host.calls.length = 0
  await host.clock.advance(60_000)
  expect(counted(host.calls).get_tasks).toBeUndefined()
  await ui.unmount()
})

test('the minute timer first runs at a moment of its own, within the first minute', { options: { openPaneAutomatically: true } }, async ($, on) => {
  const { host } = await startOnDesktopWith($, on, APP)
  host.calls.length = 0
  await host.clock.advance(4_990)
  expect(host.calls).toEqual([])
  // Every session of a plugin update would otherwise call at exactly 60 s.
  await host.clock.advance(55_008)
  expect(counted(host.calls)).toEqual({ get_tasks: 1 })
})

test('a drawing that takes long does not lose the load it started', async ($, on) => {
  const host = fakeHost(on)
  // Holds the first drawing open, as a busy machine does, while its timer fires.
  let held = 0
  on('state.get', async (_$, e, next) => {
    if (e.key === 'pluginUpdate' && held === 0) {
      held += 1
      await host.clock.advance(5)
    }
    return next(e)
  })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await host.clock.advance(100)

  expect(held).toBe(1)
  expect(await ui.find({ key: 'task-STE-7' })).toBeDefined()
  await ui.unmount()
})

test('a change made while the pane loads is loaded behind it', { options: { openPaneAutomatically: true } }, async ($, on) => {
  const { host } = await startOnDesktopWith($, on, APP)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'refresh' })
  await ui.press({ key: 'tab-new' })
  await ui.input({ key: 'new-title', text: 'Fix the flaky test', kind: 'change' })
  let release = () => {}
  host.server.held = new Promise(resolve => {
    release = resolve
  })
  host.calls.length = 0
  await host.clock.advance(60_000) // The minute timer's load asked for the tasks and waits.
  expect(counted(host.calls).get_tasks).toBe(2)
  const pressed = ui.press({ key: 'create' })
  await host.clock.advance(1)
  release()
  await pressed

  const created = host.calls.findIndex(call => call.tool === 'create_task')
  expect(created).toBeGreaterThan(0)
  expect(counted(host.calls.slice(created)).get_tasks).toBe(2)
  await ui.press({ key: 'tab-tasks' })
  await ui.unmount()
})

test('the Waiting view keeps the error of a failed load while it has nothing to ask for', async ($, on) => {
  const host = fakeHost(on)
  host.server.isIdle = true
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'refresh' })
  host.server.isDown = true
  await ui.press({ key: 'refresh' })
  await ui.press({ key: 'tab-waiting' })

  expect(await ui.find({ type: 'Text', text: /Stella is down/ })).toBeDefined()
  await ui.press({ key: 'tab-tasks' })
  await ui.unmount()
})

test('the questions of waiting tasks load with the Waiting view', async ($, on) => {
  const host = fakeHost(on)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'refresh' })
  expect(counted(host.calls).get_task_input_requests).toBeUndefined()

  await ui.press({ key: 'tab-waiting' })
  expect(counted(host.calls).get_task_input_requests).toBe(1)
  expect(await ui.find({ key: 'reply-5' })).toBeDefined()

  await ui.press({ key: 'refresh' })
  expect(counted(host.calls).get_task_input_requests).toBe(2)
  await ui.press({ key: 'tab-tasks' })
  await ui.unmount()
})

test('a failing load is not started again by the drawing that shows its error', async ($, on) => {
  let calls = 0
  mock.store(on)
  const clock = mock.clock(on)
  on('mcp.call', () => {
    calls += 1
    return { value: { content: [{ type: 'text', text: 'Project not found' }], isError: true } }
  })
  on('process.run', () => ({ value: { exitCode: 1, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }))
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await clock.advance(5_000)

  expect(await ui.find({ type: 'Text', text: /Project not found/ })).toBeDefined()
  expect(calls).toBe(1)
  await ui.unmount()
})

test('a widget that already has data waits for the timer, an expanded pane loads once its lists are a minute old', () => {
  const now = 10_000_000
  const state = { isLoading: false, error: null, refreshedAt: 1, paneAt: now - 59_000 }

  expect(isDue(state, 'glance', now)).toBe(false)
  expect(isDue(state, 'pane', now)).toBe(false)
  expect(isDue(state, 'pane', now + 1_000)).toBe(true)
  expect(isDue({ ...state, paneAt: undefined }, 'pane', now)).toBe(true) // Stored by an earlier version.
})
