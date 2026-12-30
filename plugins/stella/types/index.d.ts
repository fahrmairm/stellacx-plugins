export type StellaProject = { key: string; name: string; organization: string }

export type StellaWaiting = {
  on: string
  asked: string | null
  input_request: { id: number; title: string; excerpt?: string | null } | null
}

export type StellaTask = {
  slug: string
  title: string
  summary: string | null
  status: string | null
  status_title: string | null
  status_type: number | null
  activity: string | null
  activity_status_label: string | null
  priority: string
  priority_value: number
  assigned_to: string | null
  url: string | null
  pr_url: string | null
  ci_status: string | null
  waiting: StellaWaiting | null
  description: string | null
  claim_hint: string | null
}

export type StellaMessage = { id: number; sender: string | null; sender_type: string; content: string | null }

export type StellaInputRequest = {
  id: number
  slug: string | null
  title: string
  message: string | null
  request_type: string
  status: string
  messages: StellaMessage[]
}

export type WaitingItem = { task: StellaTask; requests: StellaInputRequest[] }

export type StatusOption = { name: string; title: string }

export type PaneView = 'tasks' | 'waiting' | 'new'

export type LoadState = {
  isLoading: boolean
  error: string | null
  /** When this session's task and the waiting count were last loaded (what the row above the prompt draws). */
  refreshedAt: number | null
  /** When the full pane's lists were last loaded; absent in a value an earlier version stored. */
  paneAt?: number | null
}

export type CaptureDraft = { title: string; summary: string; priority: string; isMine: boolean }

/**
 * One version of the plugin as `CHANGELOG.json` names it, newest first in that file. `id` names the
 * change for good (its version number can still shift); versions up to 0.6 have none.
 */
export type PluginRelease = { id?: string; version: string; date: string; changes: string[] }

/** This install against the live marketplace (hooks/update.ts); nulls where nothing was checked. */
export type PluginUpdate = {
  configDir: string | null
  marketplace: string | null
  marketplaceUrl: string | null
  installed: string | null
  latest: string | null
  /** The install's own version (its CHANGELOG.json), null for an install from before it had one. */
  installedVersion: string | null
  /** The newest version Stella serves (`/claude/changelog.json`). */
  latestVersion: string | null
  /** The versions newer than the install, newest first. */
  changes: PluginRelease[]
  isAutoUpdating: boolean
  isAutoUpdateDeclined: boolean
  isUpdated: boolean
}

/** What this session knows about new comments on a task (hooks/comments.ts, STE-2154). */
export type CommentWatch = {
  /** The server's `read_at` of the last poll: the next poll asks for comments after it. */
  cursor: string | null
  /** The server's count of comments this session's credential has not read (`unread_comments`, STE-2174). */
  unread: number
  latestAuthor: string | null
  /** A checkpoint was refused for these unread comments: the next one passes. */
  isGated: boolean
}

declare module 'claude-code' {
  interface PluginState {
    'stella': {
      project: string | null
      isLinked: boolean
      isClosedByHand: boolean
      me: string | null
      projects: Shaped<StellaProject[]>
      tasks: Shaped<StellaTask[]>
      waiting: Shaped<WaitingItem[]>
      current: Shaped<StellaTask | null>
      currentSlug: string | null
      selected: string | null
      detail: Shaped<StellaTask | null>
      statuses: Shaped<StatusOption[]>
      view: PaneView
      load: LoadState
      busy: string | null
      drafts: Record<string, string>
      capture: CaptureDraft
      pluginUpdate: PluginUpdate
      commentWatches: Record<string, CommentWatch>
    }
  }
}
