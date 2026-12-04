import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On, RenderSurface } from 'claude-code'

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
        : { tasks: [task('STE-7'), task('STE-8', { status: 'done', status_title: 'Done', status_type: 2 })] }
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
    case 'list_repo_connectors':
      return { connectors: [{ id: 1, repo_url: 'https://github.com/acme/app' }] }
    default:
      return {}
  }
}

/** Stands for the stella MCP server, the checkout's git and the prompt box beneath the plugin. */
function fakeHost(on: On, branch = 'agent/ste-7-pane', origin = 'git@github.com:acme/app.git', stored: Args = {}) {
  const calls: Call[] = []
  const filled: string[] = []
  mock.store(on, stored)
  const clock = mock.clock(on)
  on('mcp.call', (_$, e) => {
    calls.push({ tool: e.tool, args: e.args })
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
  return { calls, filled, clock }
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
async function startOnDesktopWith($: Engine, on: On, origin: string, isAttachedLater = false, stored: Args = {}) {
  const host = fakeHost(on, 'main', origin, stored)
  const opened: Opened[] = []
  let surfaces: RenderSurface[] = isAttachedLater ? [] : ['desktop']
  on('command.register', () => ({ value: { command: 'stella' } }))
  on('session.surfaces', () => ({ value: surfaces }))
  on('ui.panes', () => ({ value: opened.map(open => ({ id: open.id, title: 'Stella', isShown: true, isFocused: false, isPlaced: true })) }))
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
  return { opened, host }
}

test('Desktop opens the pane by itself in a checkout that belongs to Stella', async ($, on) => {
  const opened = await startOnDesktop($, on, 'https://github.com/acme/app.git')

  expect(opened).toEqual(['stella'])
})

test('Desktop opens the pane once it attaches to a session it started headless', async ($, on) => {
  const opened = await startOnDesktop($, on, 'https://github.com/acme/app.git', true)

  expect(opened).toEqual(['stella'])
})

test('Desktop leaves the pane closed in a checkout Stella does not know', async ($, on) => {
  const opened = await startOnDesktop($, on, 'git@github.com:someone/elsewhere.git')

  expect(opened).toEqual([])
})

test('Desktop opens the pane by itself minimized, /stella opens it in full', async ($, on) => {
  const { opened, host } = await startOnDesktopWith($, on, 'https://github.com/acme/app.git')

  expect(opened).toEqual([{ id: 'stella', placement: 'widget', focus: undefined }])
  await $.command.run(STELLA_COMMAND)
  await host.clock.advance(1) // Settles the refresh /stella leaves running.
  expect(opened.at(-1)).toEqual({ id: 'stella', placement: undefined, focus: true })
})

// The kit raises no `ui.close` with the person's origin: this starts from what that close stores.
test('a pane closed by hand stays closed in new sessions until /stella', async ($, on) => {
  const { opened, host } = await startOnDesktopWith($, on, 'https://github.com/acme/app.git', false, { paneDismissed: true })

  expect(opened).toEqual([])
  await $.command.run(STELLA_COMMAND)
  await host.clock.advance(1) // Settles the refresh /stella leaves running.
  expect(opened.map(open => open.focus)).toEqual([true])
  // Closed again (not by hand), the next session opens it by itself once more.
  opened.length = 0
  await $.session.start({ cwd: '/work/app', surface: 'desktop', isInteractive: true })
  await host.clock.advance(1)
  expect(opened.map(open => open.placement)).toEqual(['widget'])
})

test('the openPaneAutomatically option off keeps the pane closed', { options: { openPaneAutomatically: false } }, async ($, on) => {
  const opened = await startOnDesktop($, on, 'https://github.com/acme/app.git')

  expect(opened).toEqual([])
})
