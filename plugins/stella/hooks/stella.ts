import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type {
  CaptureDraft,
  LoadState,
  PaneView,
  StatusOption,
  StellaInputRequest,
  StellaProject,
  StellaTask,
  WaitingItem,
} from '../types'

/** The Stella MCP server as the stella plugin connects it (/mcp lists it so). */
export const SERVER = 'plugin:stella:stella'
/** How often the pane loads its data again while it is open. */
export const REFRESH_MS = 60_000
/** How often the row above the prompt loads its data again while the pane is closed. */
export const ROW_REFRESH_MS = 5 * REFRESH_MS
/** The fields of a task the lists, the widget and this session's card draw (`get_tasks(fields=…)`). */
const TASK_FIELDS = [
  'title',
  'status',
  'status_title',
  'status_type',
  'activity',
  'activity_status_label',
  'priority',
  'priority_value',
  'assigned_to',
  'waiting',
  'ci.status',
  'url',
  'pr_url',
]

// Shaped values: bump the tag when a value's fields change, so a reload declines old data.
const SHAPE = 'v1'

export const project = atom({ plugin: 'stella', key: 'project' } as const, null)
export const me = atom({ plugin: 'stella', key: 'me' } as const, null)
/** Whether this checkout belongs to Stella: its branch names a task or its origin is a repo connector. */
export const isLinked = atom({ plugin: 'stella', key: 'isLinked' } as const, false)
/** Whether the person closed the pane by hand: it does not open by itself again in this session. */
export const isClosedByHand = atom({ plugin: 'stella', key: 'isClosedByHand' } as const, false)
export const projects = atom({ plugin: 'stella', key: 'projects' } as const, [], { shape: SHAPE })
export const tasks = atom({ plugin: 'stella', key: 'tasks' } as const, [], { shape: SHAPE })
export const waiting = atom({ plugin: 'stella', key: 'waiting' } as const, [], { shape: SHAPE })
export const current = atom({ plugin: 'stella', key: 'current' } as const, null, { shape: SHAPE })
export const currentSlug = atom({ plugin: 'stella', key: 'currentSlug' } as const, null)
export const selected = atom({ plugin: 'stella', key: 'selected' } as const, null)
export const detail = atom({ plugin: 'stella', key: 'detail' } as const, null, { shape: SHAPE })
export const statuses = atom({ plugin: 'stella', key: 'statuses' } as const, [], { shape: SHAPE })
export const view = atom({ plugin: 'stella', key: 'view' } as const, 'tasks')
export const load = atom({ plugin: 'stella', key: 'load' } as const, {
  isLoading: false,
  error: null,
  refreshedAt: null,
  paneAt: null,
} satisfies LoadState)
export const busy = atom({ plugin: 'stella', key: 'busy' } as const, null)
export const drafts = atom({ plugin: 'stella', key: 'drafts' } as const, {})
export const EMPTY_CAPTURE: CaptureDraft = { title: '', summary: '', priority: 'none', isMine: true }
export const capture = atom({ plugin: 'stella', key: 'capture' } as const, EMPTY_CAPTURE)

type Json = Record<string, unknown>

/** A Stella tool's error, its message as the server worded it. */
export class StellaError extends Error {}

/** Calls a Stella MCP tool and returns its result (FastMCP wraps it as `{ result }`). */
export async function call<T>($: EngineInterface, tool: string, args: Json): Promise<T> {
  const answer = await $.mcp.call(SERVER, tool, args)
  const text = answer.content.map(block => block.text ?? '').join('')
  if (answer.isError) {
    throw new StellaError(text || `${tool} failed`)
  }
  let data: unknown = answer.structuredContent ?? (text ? JSON.parse(text) : null)
  if (isObject(data) && 'result' in data && Object.keys(data).length === 1) {
    data = data.result
  }
  return data as T
}

function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function str(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null
}

/** Keeps the fields the pane shows: get_task's results are far too large for state. */
export function compactTask(raw: Json): StellaTask {
  const ci = isObject(raw.ci) ? raw.ci : null
  const wait = isObject(raw.waiting) ? raw.waiting : null
  const asked = wait && isObject(wait.input_request) ? wait.input_request : null
  return {
    slug: String(raw.slug ?? raw.id ?? ''),
    title: String(raw.title ?? ''),
    summary: str(raw.summary),
    status: str(raw.status),
    status_title: str(raw.status_title),
    status_type: typeof raw.status_type === 'number' ? raw.status_type : null,
    activity: str(raw.activity),
    activity_status_label: str(raw.activity_status_label),
    priority: String(raw.priority ?? 'none'),
    priority_value: typeof raw.priority_value === 'number' ? raw.priority_value : 0,
    assigned_to: str(raw.assigned_to),
    url: str(raw.url),
    pr_url: str(raw.pr_url),
    ci_status: ci ? str(ci.status) : null,
    waiting: wait
      ? {
          on: String(wait.on ?? 'input'),
          asked: str(wait.asked),
          input_request: asked
            ? { id: Number(asked.id), title: String(asked.title ?? ''), excerpt: str(asked.excerpt) }
            : null,
        }
      : null,
    description: str(raw.description),
    claim_hint: str(raw.claim_hint),
  }
}

function compactRequest(raw: Json): StellaInputRequest {
  const messages = Array.isArray(raw.messages) ? raw.messages.filter(isObject) : []
  return {
    id: Number(raw.id),
    slug: str(raw.slug),
    title: String(raw.title ?? ''),
    message: str(raw.message),
    request_type: String(raw.request_type ?? ''),
    status: String(raw.status ?? ''),
    messages: messages.map(message => ({
      id: Number(message.id),
      sender: str(message.sender),
      sender_type: String(message.sender_type ?? ''),
      content: str(message.content),
    })),
  }
}

/** The project key a slug belongs to (`STE-123` → `STE`). */
export function projectOfSlug(slug: string): string {
  return slug.split('-')[0] ?? slug
}

/** `owner/repo` of a GitHub remote, ssh or https, without `.git`. */
export function repoOf(remote: string): string | null {
  const match = /github\.com[:/]+([^/\s]+\/[^/\s]+?)(?:\.git)?\/?$/i.exec(remote.trim())
  return match?.[1]?.toLowerCase() ?? null
}

/** The task slug an `agent/<slug>[-words]` branch names, upper-cased (`STE-123`). */
export function slugOfBranch(branch: string): string | null {
  const match = /^agent\/([a-z][a-z0-9]*-\d+)/i.exec(branch.trim())
  return match?.[1]?.toUpperCase() ?? null
}

async function git($: EngineInterface, args: string[]): Promise<string | null> {
  try {
    const run = await $.process.run(['git', ...args], { timeoutMs: 5000 })
    return run.exitCode === 0 ? run.stdout.trim() : null
  } catch {
    // Not a git checkout, or git is missing: the pane works without it.
    return null
  }
}

/** The projects the credential reaches (first of each key: tools address projects by key). */
async function loadProjects($: EngineInterface): Promise<StellaProject[]> {
  const listed = await call<{ acting_as?: string; projects: Json[] }>($, 'list_projects', {})
  await update($, me, () => str(listed.acting_as))
  const seen = new Set<string>()
  const unique: StellaProject[] = []
  for (const item of listed.projects) {
    const key = String(item.key)
    if (!seen.has(key)) {
      seen.add(key)
      unique.push({ key, name: String(item.name ?? key), organization: String(item.organization ?? '') })
    }
  }
  await update($, projects, () => unique)
  return unique
}

/**
 * Finds the project that works on this checkout's origin, remembered per repo. Any project member may
 * ask (`list_repo_connectors` needs the builder role). A failed lookup throws: it is no "no match".
 */
async function projectOfRepo($: EngineInterface, repo: string, candidates: StellaProject[]): Promise<string | null> {
  const isCandidate = (key: unknown) => candidates.some(item => item.key === key)
  const remembered = await $.store.get(`project:${repo}`)
  if (typeof remembered === 'string' && isCandidate(remembered)) {
    return remembered
  }
  // Built from owner/repo, so a token in the remote's URL never leaves the machine.
  const git_remote = `https://github.com/${repo}`
  const { matches } = await call<{ matches: Json[] }>($, 'resolve_repo_project', { git_remote })
  const found = str(matches.find(match => isCandidate(match.project_key))?.project_key)
  if (found) {
    await $.store.set(`project:${repo}`, found)
  }
  return found
}

/** Picks the project once: this branch's task, this repo's connector, the last one used, the first. */
async function resolveProject($: EngineInterface, branchSlug: string | null): Promise<string | null> {
  const chosen = await read($, project)
  if (chosen) {
    return chosen
  }
  const known = (await read($, projects)).length ? await read($, projects) : await loadProjects($)
  const keys = new Set(known.map(item => item.key))
  let key: string | null = branchSlug && keys.has(projectOfSlug(branchSlug)) ? projectOfSlug(branchSlug) : null
  if (!key) {
    const remote = await git($, ['remote', 'get-url', 'origin'])
    const repo = remote ? repoOf(remote) : null
    key = repo ? await projectOfRepo($, repo, known) : null
  }
  await update($, isLinked, () => key !== null)
  if (!key) {
    const last = await $.store.get('lastProject')
    key = typeof last === 'string' && keys.has(last) ? last : (known[0]?.key ?? null)
  }
  await update($, project, () => key)
  return key
}

/** Switches the pane to another project and remembers it. */
export async function chooseProject($: EngineInterface, key: string): Promise<void> {
  await update($, project, () => key)
  await update($, selected, () => null)
  await update($, detail, () => null)
  await $.store.set('lastProject', key)
  const remote = await git($, ['remote', 'get-url', 'origin'])
  const repo = remote ? repoOf(remote) : null
  if (repo) {
    await $.store.set(`project:${repo}`, key)
  }
  await refresh($, 'pane', true)
}

/**
 * How much a load fetches (STE-7687). A plugin update reloads the plugin in every open session at
 * once, so each session loads only what it draws:
 * - `session`: which project and task this session belongs to. No call once `$.state` knows them.
 * - `glance`: what the row above the prompt and a minimized widget draw, this session's task and
 *   the waiting count.
 * - `pane`: the full pane's lists too.
 */
export type Depth = 'session' | 'glance' | 'pane'
const RANK: Record<Depth, number> = { session: 0, glance: 1, pane: 2 }

let inFlight: { depth: Depth; done: Promise<void> } | null = null
/** When a load of that depth last began, so a failing one is not started again by its own redraw. */
const triedAt: Partial<Record<Depth, number>> = {}
/** How many loads in a row failed, for the pause before the project is looked up again. */
let failures = 0

/**
 * Loads from Stella; a call while a load of at least that depth runs waits for that one. After a
 * change (`isChanged`) it loads again behind the running one, which may have read the old state.
 */
export function refresh($: EngineInterface, depth: Depth = 'pane', isChanged = false): Promise<void> {
  if (!isChanged && inFlight && RANK[inFlight.depth] >= RANK[depth]) {
    return inFlight.done
  }
  const before = inFlight?.done ?? Promise.resolve()
  const started = {
    depth,
    done: before
      .then(() => reload($, depth))
      .finally(() => {
        if (inFlight === started) {
          inFlight = null
        }
      }),
  }
  inFlight = started
  return started.done
}

/**
 * Whether drawing the pane at this depth needs a load now. The widget loads by itself only while it
 * has nothing to show: after a plugin update many widgets draw at once, and the timer, which runs at
 * another moment in each session, brings theirs up to date.
 */
export function isDue(state: LoadState, depth: Depth, now: number): boolean {
  const tried = triedAt[depth] ?? null
  if (depth === 'glance') {
    return state.refreshedAt === null && tried === null
  }
  return [state.paneAt ?? null, tried].every(at => at === null || now - at >= REFRESH_MS)
}

/** Whether the row above the prompt needs its data again: neither loaded nor tried in the last minutes. */
export async function isRowDue($: EngineInterface): Promise<boolean> {
  const { refreshedAt } = await read($, load)
  const now = await $.clock.now()
  return [refreshedAt, triedAt.glance ?? null].every(at => at === null || now - at >= ROW_REFRESH_MS)
}

/**
 * Whether to look up this session's project again: the lookup failed (not signed in yet, Stella
 * restarting), so nothing knows yet whether the row belongs here. After 1, 2, 4, then every 5 minutes.
 */
export async function isSessionDue($: EngineInterface): Promise<boolean> {
  if ((await read($, project)) !== null) {
    return false
  }
  return triedAt.session === undefined || (await $.clock.now()) - triedAt.session >= pauseAfter(failures)
}

/** How long to wait after that many failed tries in a row: 1, 2, 4, then always 5 minutes. */
export function pauseAfter(failed: number): number {
  return Math.min(ROW_REFRESH_MS, REFRESH_MS * 2 ** Math.max(0, failed - 1))
}

/** How long to wait for a drawing that still runs before its load is tried again. */
const DRAWING_MS = 50

/**
 * Loads what the pane draws at this depth when it is due (`isDue`, asked again: draws come in
 * bursts). For a timer the drawing set: while that drawing still runs the engine refuses state
 * writes, so the first one is tried here, before a load begins and counts as tried.
 */
export async function loadIfDue($: EngineInterface, depth: Depth): Promise<void> {
  if (!isDue(await read($, load), depth, await $.clock.now())) {
    return
  }
  try {
    await update($, load, state => ({ ...state, isLoading: true }))
  } catch {
    $.clock.after(DRAWING_MS, () => void loadIfDue($, depth))
    return
  }
  await refresh($, depth)
}

async function reload($: EngineInterface, depth: Depth): Promise<void> {
  triedAt[depth] = await $.clock.now()
  await update($, load, state => ({ ...state, isLoading: true }))
  try {
    if (!(await read($, projects)).length) {
      await loadProjects($)
    }
    const branch = await git($, ['branch', '--show-current'])
    const branchSlug = branch ? slugOfBranch(branch) : null
    if (branchSlug && !(await read($, currentSlug))) {
      await update($, currentSlug, () => branchSlug)
    }
    const key = await resolveProject($, branchSlug)
    if (!key) {
      throw new StellaError('This Stella account has no projects.')
    }
    if (depth === 'session') {
      failures = 0
      await update($, load, state => ({ ...state, isLoading: false, error: null }))
      return
    }
    const isPane = depth === 'pane'
    await Promise.all([isPane ? refreshTasks($, key) : undefined, refreshWaiting($, key), refreshCurrent($, isPane)])
    if (isPane) {
      await refreshDetail($)
      if ((await read($, view)) === 'waiting') {
        await refreshRequests($, key)
      }
    }
    failures = 0
    const now = await $.clock.now()
    await update($, load, state => ({
      isLoading: false,
      error: null,
      refreshedAt: now,
      paneAt: isPane ? now : (state.paneAt ?? null),
    }))
  } catch (error) {
    failures += 1
    await update($, load, state => ({ ...state, isLoading: false, error: describe(error) }))
  }
}

/** Reloads the open coding tasks assigned to this person. */
async function refreshTasks($: EngineInterface, key: string): Promise<void> {
  const mine = await call<{ tasks: Json[] }>($, 'get_tasks', {
    project_key: key,
    assigned_to_email: await read($, me),
    activity_is_null: false,
    is_closed: false,
    order_by: '-priority',
    limit: 50,
    fields: TASK_FIELDS,
  })
  await update($, tasks, () => mine.tasks.map(compactTask))
}

/** Reloads which tasks wait for this person; what they are asked is `refreshRequests`. */
async function refreshWaiting($: EngineInterface, key: string): Promise<void> {
  const email = await read($, me)
  const waits = await call<{ tasks: Json[] }>($, 'get_tasks', {
    project_key: key,
    waiting_for_input: true,
    limit: 50,
    fields: TASK_FIELDS,
  })
  const forMe = waits.tasks
    .map(compactTask)
    .filter(task => task.waiting?.on === 'input' && (task.waiting.asked === email || task.assigned_to === email))
  await update($, waiting, items =>
    forMe.map(task => ({ task, requests: items.find(item => item.task.slug === task.slug)?.requests ?? [] })),
  )
}

/** Reloads the input requests of the waiting tasks, one call per task: only for the Waiting view. */
async function refreshRequests($: EngineInterface, key: string): Promise<void> {
  const loaded = new Map(
    await Promise.all(
      (await read($, waiting)).map(async ({ task }) => {
        const requests = await call<Json[]>($, 'get_task_input_requests', { project_key: key, task_slug: task.slug })
        return [task.slug, requests.map(compactRequest)] as const
      }),
    ),
  )
  await update($, waiting, items =>
    items.map(item => ({ ...item, requests: loaded.get(item.task.slug) ?? item.requests })),
  )
}

/** Reloads this session's task card and, for the full pane, the statuses its picker offers. */
export async function refreshCurrent($: EngineInterface, isPane = true): Promise<void> {
  const slug = await read($, currentSlug)
  if (!slug) {
    await update($, current, () => null)
    return
  }
  const key = projectOfSlug(slug)
  const [task, listed] = await Promise.all([
    call<Json>($, 'get_task', { project_key: key, slug, fields: TASK_FIELDS }),
    isPane ? call<Json[]>($, 'get_task_statuses', { project_key: key }) : null,
  ])
  await update($, current, () => compactTask(task))
  if (listed) {
    await update($, statuses, () =>
      listed.map(item => ({ name: String(item.name), title: String(item.title ?? item.name) })),
    )
  }
}

/** Reloads the selected task's detail. */
export async function refreshDetail($: EngineInterface): Promise<void> {
  const slug = await read($, selected)
  if (!slug) {
    await update($, detail, () => null)
    return
  }
  const task = await call<Json>($, 'get_task', { project_key: projectOfSlug(slug), slug })
  await update($, detail, () => compactTask(task))
}

/** Runs one pane action, showing its label while it runs and its error if it fails. */
export async function act($: EngineInterface, label: string, run: () => Promise<void>): Promise<void> {
  await update($, busy, () => label)
  try {
    await run()
    await update($, load, state => ({ ...state, error: null }))
  } catch (error) {
    await update($, load, state => ({ ...state, error: describe(error) }))
  } finally {
    await update($, busy, () => null)
  }
}

/** Claims the task and puts its work prompt in the prompt box. */
export async function workOn($: EngineInterface, slug: string): Promise<void> {
  const claimed = await call<Json>($, 'claim_task', { project_key: projectOfSlug(slug), slug })
  const work = isObject(claimed.work_on_it) ? claimed.work_on_it : null
  const prompt = work ? str(work.prompt) : null
  if (!prompt) {
    throw new StellaError(`Stella returned no work prompt for ${slug}.`)
  }
  await $.prompt.fill({ text: prompt, mode: 'replace' })
  await update($, currentSlug, () => slug)
  $.ui.toast(`${slug} claimed: its work prompt is in the prompt box.`)
  await refresh($, 'pane', true)
}

export async function setStatus($: EngineInterface, slug: string, statusName: string): Promise<void> {
  await call($, 'update_task', { project_key: projectOfSlug(slug), slug, status_name: statusName })
  await refreshCurrent($)
}

export async function reply($: EngineInterface, requestId: number, message: string, isResolving: boolean) {
  const key = await read($, project)
  await call($, 'respond_to_input_request', {
    project_key: key,
    request_id: requestId,
    message,
    resolve: isResolving,
  })
  await update($, drafts, all => {
    const rest = { ...all }
    delete rest[String(requestId)]
    return rest
  })
  $.ui.toast(isResolving ? 'Answer sent.' : 'Comment sent.')
  await refresh($, 'pane', true)
}

export async function createTask($: EngineInterface): Promise<void> {
  const draft = await read($, capture)
  const key = await read($, project)
  if (!draft.title.trim()) {
    throw new StellaError('A task needs a title.')
  }
  const args: Json = { project_key: key, title: draft.title.trim() }
  if (draft.summary.trim()) {
    args.summary = draft.summary.trim()
  }
  if (draft.priority !== 'none') {
    args.priority = draft.priority
  }
  if (draft.isMine) {
    args.assigned_to_email = await read($, me)
  }
  const created = await call<Json>($, 'create_task', args)
  await update($, capture, () => EMPTY_CAPTURE)
  $.ui.toast(`Created ${String(created.slug ?? created.id ?? 'the task')}.`)
  await refresh($, 'pane', true)
}

function describe(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error)
  if (/not connected|unknown server|no such server|not found/i.test(text) && text.includes('stella')) {
    return 'Stella is not connected. Run /mcp and sign in to the stella server.'
  }
  return text
}

/** This session's task, or null. */
export function sessionTask($: EngineInterface): Promise<string | null> {
  return read($, currentSlug)
}

/** Makes `slug` this session's task and loads its card. */
export async function adoptTask($: EngineInterface, slug: string): Promise<void> {
  await update($, currentSlug, () => slug.toUpperCase())
  await refreshCurrent($)
}

/** Everything the pane draws, read in one place so each read subscribes the drawing. */
export type Snapshot = {
  load: LoadState
  busy: string | null
  project: string | null
  projects: StellaProject[]
  view: PaneView
  tasks: StellaTask[]
  waiting: WaitingItem[]
  detail: StellaTask | null
  current: StellaTask | null
  statuses: StatusOption[]
  drafts: Record<string, string>
  capture: CaptureDraft
}

export async function snapshot($: EngineInterface): Promise<Snapshot> {
  const [loadState, running, key, known, tab, list, waits, chosen, mine, options, typed, draft] = await Promise.all([
    read($, load),
    read($, busy),
    read($, project),
    read($, projects),
    read($, view),
    read($, tasks),
    read($, waiting),
    read($, detail),
    read($, current),
    read($, statuses),
    read($, drafts),
    read($, capture),
  ])
  return {
    load: loadState,
    busy: running,
    project: key,
    projects: known,
    view: tab,
    tasks: list,
    waiting: waits,
    detail: chosen,
    current: mine,
    statuses: options,
    drafts: typed,
    capture: draft,
  }
}

export async function showView($: EngineInterface, id: PaneView): Promise<void> {
  await update($, view, () => id)
  const key = await read($, project)
  if (id === 'waiting' && key && (await read($, waiting)).length) {
    await act($, 'Loading the questions…', () => refreshRequests($, key))
  }
}

export async function selectTask($: EngineInterface, slug: string | null): Promise<void> {
  await update($, selected, () => slug)
  await refreshDetail($)
}

export async function setDraft($: EngineInterface, requestId: number, text: string): Promise<void> {
  await update($, drafts, all => ({ ...all, [String(requestId)]: text }))
}

export async function editCapture($: EngineInterface, change: Partial<CaptureDraft>): Promise<void> {
  await update($, capture, state => ({ ...state, ...change }))
}

/** Whether this checkout belongs to Stella: only there the row shows and the pane opens by itself. */
export async function belongsToStella($: EngineInterface): Promise<boolean> {
  return read($, isLinked)
}

export async function wasClosedByHand($: EngineInterface): Promise<boolean> {
  return read($, isClosedByHand)
}

export async function setClosedByHand($: EngineInterface, isClosed: boolean): Promise<void> {
  await update($, isClosedByHand, () => isClosed)
}
