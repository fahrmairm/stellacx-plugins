import type { EngineInterface } from 'claude-code'

import type { PaneView, PluginUpdate, StellaInputRequest, StellaTask } from '../types'
import {
  act,
  chooseProject,
  createTask,
  editCapture,
  refresh,
  reply,
  selectTask,
  setDraft,
  setStatus,
  showView,
  workOn,
} from './stella'
import type { Snapshot } from './stella'
import { availableText, declineAutoUpdate, enableAutoUpdate, isOutdated, updatedText, updatePlugin } from './update'

type Ui = ReturnType<EngineInterface['ui']['resolve']>

const PRIORITIES = ['none', 'low', 'medium', 'high', 'critical'] as const

function clip(text: string, width: number): string {
  return text.length > width ? `${text.slice(0, Math.max(1, width - 1))}…` : text
}

function chips(task: StellaTask): string {
  const parts = [task.status_title ?? task.status ?? '']
  if (task.priority !== 'none') {
    parts.push(task.priority)
  }
  if (task.waiting) {
    parts.push(task.waiting.on === 'ci' ? 'CI running' : 'waiting')
  }
  if (task.ci_status && task.ci_status !== 'unknown') {
    parts.push(`CI ${task.ci_status}`)
  }
  return parts.filter(Boolean).join(' · ')
}

function stateLine(task: StellaTask): string {
  return [chips(task), task.activity_status_label].filter(Boolean).join(' · ')
}

function ago(then: number | null, now: number): string {
  if (then === null) {
    return ''
  }
  const minutes = Math.floor((now - then) / 60_000)
  return minutes < 1 ? 'Updated just now' : `Updated ${minutes} min ago`
}

function links(ui: Ui, task: StellaTask) {
  const { Box, Link } = ui
  if (!task.url && !task.pr_url) {
    return null
  }
  return (
    <Box flexDirection="row" gap={2}>
      {task.url && <Link href={task.url} label="Open in Stella" />}
      {task.pr_url && <Link href={task.pr_url} label="Pull request" />}
    </Box>
  )
}

function currentCard($: EngineInterface, ui: Ui, snap: Snapshot, width: number) {
  const task = snap.current
  if (!task) {
    return null
  }
  const { Box, Text, Select } = ui
  const options = snap.statuses.map(item => ({ value: item.name, label: item.title }))
  return (
    <Box flexDirection="column" borderStyle="round" paddingX={1}>
      <Text dimColor>This session's task</Text>
      <Text bold>{clip(`${task.slug} ${task.title}`, width * 2)}</Text>
      <Text dimColor>{stateLine(task)}</Text>
      {links(ui, task)}
      {options.length > 0 && (
        <Select
          key="current-status"
          label="Status"
          options={options}
          value={task.status ?? undefined}
          onSelect={value => act($, 'Updating the status…', () => setStatus($, task.slug, value))}
        />
      )}
    </Box>
  )
}

function taskList($: EngineInterface, ui: Ui, snap: Snapshot, width: number) {
  const { Box, Button, Text } = ui
  if (snap.tasks.length === 0) {
    return <Text dimColor>No open coding tasks are assigned to you in this project.</Text>
  }
  return (
    <Box flexDirection="column">
      {snap.tasks.map(task => (
        <Button
          key={`task-${task.slug}`}
          plain
          onPress={() => act($, `Opening ${task.slug}…`, () => selectTask($, task.slug))}
        >
          {clip(`${task.slug} ${task.title}`, width - 2)} <Text dimColor>{chips(task)}</Text>
        </Button>
      ))}
    </Box>
  )
}

function taskDetail($: EngineInterface, ui: Ui, snap: Snapshot, task: StellaTask) {
  const { Box, Button, Text, Markdown } = ui
  const isCurrent = snap.current?.slug === task.slug
  return (
    <Box flexDirection="column" gap={1}>
      <Button key="back" plain onPress={() => selectTask($, null)}>
        ← All tasks
      </Button>
      <Text bold>
        {task.slug} {task.title}
      </Text>
      <Text dimColor>{stateLine(task)}</Text>
      {links(ui, task)}
      <Button
        key="work-on-it"
        variant="primary"
        onPress={() => act($, `Claiming ${task.slug}…`, () => workOn($, task.slug))}
      >
        {isCurrent ? 'Work on it again' : 'Work on it'}
      </Button>
      {task.summary && <Text>{task.summary}</Text>}
      {task.description && <Markdown key="description" text={task.description} />}
    </Box>
  )
}

function requestView($: EngineInterface, ui: Ui, request: StellaInputRequest, draft: string) {
  const { Box, Button, Input, Markdown, Text } = ui
  return (
    <Box flexDirection="column" key={`request-${request.id}`}>
      <Text>
        {request.title} <Text dimColor>{request.request_type}</Text>
      </Text>
      {request.message && <Markdown key={`question-${request.id}`} text={request.message} dimColor />}
      {request.messages.slice(-3).map(message => (
        <Text dimColor>
          {message.sender ?? message.sender_type}: {message.content ?? ''}
        </Text>
      ))}
      {request.request_type === 'action' ? (
        <Text dimColor>This is a gate: approve or reject it in Stella. You can still comment here.</Text>
      ) : (
        <Input
          key={`reply-${request.id}`}
          placeholder="Your answer"
          submitLabel="Send answer"
          value={draft}
          onInput={value => setDraft($, request.id, value)}
          onSubmit={value => act($, 'Sending…', () => reply($, request.id, value, true))}
        />
      )}
      <Button
        key={`comment-${request.id}`}
        plain
        dimColor
        onPress={() => act($, 'Sending…', () => reply($, request.id, draft, false))}
      >
        Send as a comment and keep it open
      </Button>
    </Box>
  )
}

function waitingList($: EngineInterface, ui: Ui, snap: Snapshot, width: number) {
  const { Box, Text } = ui
  if (snap.waiting.length === 0) {
    return <Text dimColor>Nothing waits for you in this project.</Text>
  }
  return (
    <Box flexDirection="column" gap={1}>
      {snap.waiting.map(item => (
        <Box flexDirection="column" key={`waiting-${item.task.slug}`}>
          <Text bold>{clip(`${item.task.slug} ${item.task.title}`, width * 2)}</Text>
          {links(ui, item.task)}
          {item.requests.length === 0 && (
            <Text dimColor>{item.task.waiting?.input_request?.excerpt ?? 'Waits for a decision.'}</Text>
          )}
          {item.requests.map(request => requestView($, ui, request, snap.drafts[String(request.id)] ?? ''))}
        </Box>
      ))}
    </Box>
  )
}

function captureForm($: EngineInterface, ui: Ui, snap: Snapshot) {
  const { Box, Button, Input, Select } = ui
  const draft = snap.capture
  return (
    <Box flexDirection="column" gap={1}>
      <Input
        key="new-title"
        label="Title"
        placeholder="What needs doing?"
        value={draft.title}
        onInput={value => editCapture($, { title: value })}
        onSubmit={value => editCapture($, { title: value })}
      />
      <Input
        key="new-summary"
        label="Summary"
        placeholder="Optional: one or two sentences"
        rows={3}
        value={draft.summary}
        onInput={value => editCapture($, { summary: value })}
        onSubmit={value => editCapture($, { summary: value })}
      />
      <Select
        key="new-priority"
        label="Priority"
        options={PRIORITIES.map(value => ({ value }))}
        value={draft.priority}
        onSelect={value => editCapture($, { priority: value })}
      />
      <Select
        key="new-assignee"
        label="Assignee"
        options={[
          { value: 'me', label: 'Me' },
          { value: 'nobody', label: 'Nobody yet' },
        ]}
        value={draft.isMine ? 'me' : 'nobody'}
        onSelect={value => editCapture($, { isMine: value === 'me' })}
      />
      <Button key="create" variant="primary" onPress={() => act($, 'Creating the task…', () => createTask($))}>
        Create task
      </Button>
    </Box>
  )
}

/** The most change lines the banner lists; the rest is summed up in one line. */
const MAX_CHANGE_LINES = 6

/** What the versions newer than the install changed, newest first, a few lines at most. */
function whatsNew(ui: Ui, state: PluginUpdate) {
  const { Box, Text } = ui
  // A value an earlier version of the module stored has no `changes` yet.
  const releases = state.changes ?? []
  const lines = releases.flatMap(release => release.changes.map(change => ({ version: release.version, change })))
  if (lines.length === 0) {
    return null
  }
  const shown = lines.slice(0, MAX_CHANGE_LINES)
  return (
    <Box key="whats-new" flexDirection="column">
      <Text dimColor>What's new</Text>
      {shown.map((line, index) => (
        <Text key={`change-${index}`}>{`• ${line.change} (${line.version})`}</Text>
      ))}
      {lines.length > shown.length && <Text dimColor>{`and ${lines.length - shown.length} more`}</Text>}
    </Box>
  )
}

/** Offers a newer plugin version with what it changed, and turning on auto-update while it is off. */
function updateBanner($: EngineInterface, ui: Ui, state: PluginUpdate) {
  const { Box, Button, Text } = ui
  if (state.isUpdated) {
    return <Text dimColor>{`${updatedText(state)}: new sessions load the new version.`}</Text>
  }
  const isNew = isOutdated(state)
  const isOfferingAutoUpdate = !state.isAutoUpdating && state.marketplace !== null && (isNew || !state.isAutoUpdateDeclined)
  if (!isNew && !isOfferingAutoUpdate) {
    return null
  }
  return (
    <Box flexDirection="column" borderStyle="round" paddingX={1}>
      <Text bold>{isNew ? `${availableText(state)}.` : 'Stella plugin updates are not installed by themselves.'}</Text>
      {isNew && whatsNew(ui, state)}
      <Box flexDirection="row" gap={1} flexWrap="wrap">
        {isNew && (
          <Button key="update-plugin" variant="primary" onPress={() => act($, 'Updating the plugin…', () => updatePlugin($))}>
            Update now
          </Button>
        )}
        {isOfferingAutoUpdate && (
          <Button
            key="auto-update"
            variant={isNew ? 'secondary' : 'primary'}
            onPress={() => act($, 'Turning on auto-update…', () => enableAutoUpdate($))}
          >
            Update automatically
          </Button>
        )}
        {!isNew && (
          <Button key="auto-update-later" plain dimColor onPress={() => declineAutoUpdate($)}>
            Not now
          </Button>
        )}
      </Box>
    </Box>
  )
}

/** This session's task and how many tasks wait for the person, as far as they are loaded. */
function glance(snap: Snapshot, slug: string | null): string[] {
  const task = snap.current
  const parts = task ? [task.slug, task.status_title ?? task.status] : [slug]
  if (snap.waiting.length > 0) {
    parts.push(`${snap.waiting.length} waiting`)
  }
  return parts.filter((part): part is string => Boolean(part))
}

/** The small form of a minimized pane: what reads at a glance. */
export function drawGlance(ui: Ui, snap: Snapshot) {
  const { Text } = ui
  const parts = glance(snap, null)
  return <Text>{(snap.current ? parts : ['Stella', ...parts]).join(' · ')}</Text>
}

/** The row above the prompt while the pane is closed: the same glance, and the way into the pane. */
export function drawRow(
  ui: Ui,
  snap: Snapshot,
  slug: string | null,
  on: { open: () => Promise<void>; hide: () => Promise<void> },
) {
  const { Box, Button, Text } = ui
  return (
    <Box flexDirection="row" gap={1} alignItems="center" justifyContent="space-between">
      <Text dimColor wrap="truncate">
        {['Stella', ...glance(snap, slug)].join(' · ')}
      </Text>
      <Box flexDirection="row" gap={1} alignItems="center" flexShrink={0}>
        <Button key="open-pane" label="Open" onPress={on.open} />
        <Button key="hide-row" label="Hide" plain dimColor onPress={on.hide} />
      </Box>
    </Box>
  )
}

/** The docked pane. */
export function drawPane($: EngineInterface, ui: Ui, snap: Snapshot, notice: PluginUpdate, width: number, now: number) {
  const { Box, Button, Select, Text } = ui
  let body
  if (snap.view === 'waiting') {
    body = waitingList($, ui, snap, width)
  } else if (snap.view === 'new') {
    body = captureForm($, ui, snap)
  } else if (snap.detail) {
    body = taskDetail($, ui, snap, snap.detail)
  } else {
    body = taskList($, ui, snap, width)
  }
  const tab = (id: PaneView, label: string) => (
    <Button key={`tab-${id}`} variant={snap.view === id ? 'primary' : 'secondary'} onPress={() => showView($, id)}>
      {label}
    </Button>
  )
  return (
    <Box flexDirection="column" gap={1}>
      {updateBanner($, ui, notice)}
      <Box flexDirection="row" gap={1} alignItems="flex-end">
        {snap.projects.length > 0 && (
          <Select
            key="project"
            label="Project"
            options={snap.projects.map(item => ({ value: item.key, label: `${item.key} · ${item.name}` }))}
            value={snap.project ?? undefined}
            onSelect={value => act($, 'Switching the project…', () => chooseProject($, value))}
          />
        )}
        <Button key="refresh" label="Refresh" plain onPress={() => refresh($)}>
          ↻
        </Button>
      </Box>
      <Box flexDirection="row" gap={1} flexWrap="wrap">
        {tab('tasks', `Tasks ${snap.tasks.length}`)}
        {tab('waiting', `Waiting ${snap.waiting.length}`)}
        {tab('new', 'New task')}
      </Box>
      <Text dimColor>{snap.busy ?? (snap.load.isLoading ? 'Loading…' : ago(snap.load.paneAt ?? null, now))}</Text>
      {snap.load.error && <Text color="error">{snap.load.error}</Text>}
      {currentCard($, ui, snap, width)}
      {body}
      {notice.installedVersion && <Text dimColor>{`Stella plugin ${notice.installedVersion}`}</Text>}
    </Box>
  )
}
