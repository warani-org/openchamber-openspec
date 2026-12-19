# Proposal

## Why

OpenSpec changes are often implemented in parallel worktrees, and each worktree carries its own
checkout of `openspec/changes`. The extension currently loads the Board only from the OpenChamber
context directory (`ctx.directory`). A change being implemented in a worktree therefore looks
unstarted in the main project (for example 0/16 tasks in the main checkout and 16/16 in the
worktree), and changes that exist only in a worktree disappear when another checkout is open. The
user needs one accurate progress view for the current project and all its registered worktrees.

## What Changes

- Load active changes from the current checkout, the registered project's main directory and every
  ready registered worktree of that project, then merge occurrences by change name.
- Show one card per change name using the most advanced occurrence, with a source badge naming the
  project or the worktree branch that occurrence belongs to.
- Group active cards into three sections: **To do** (Planning and Ready stages), **In progress**
  and **Complete**. The existing collapsed **Archived** section stays unchanged and lists only the
  current checkout's archived changes.
- Keep the board tally, search, label filtering and session activity consistent with merged cards.
  A session linked to any occurrence of a change lights its merged card.
- Open detail, documents, tasks, metadata edits, workflow actions and delete against the selected
  occurrence: the most advanced occurrence from a card, or the occurrence named by the item when a
  session or Work Status link opens a change.
- Keep `New change`, Project/Specs, Settings, skills and `Archive all` bound to the current
  checkout. Unregistered directories fall back to the current checkout alone. Worktrees without an
  OpenSpec root are skipped silently; other unreadable extra sources are reported without blocking
  the remaining cards; failures of the current checkout keep today's behaviour.
- No manifest capability, service route, protocol or dependency changes.

## Capabilities

### New Capabilities

- `worktree-change-aggregation`: discovering the project checkouts to aggregate, merging and
  ranking same-named change occurrences, showing the winning source on cards and in the change
  view, and binding detail, actions and session activity to a checkout occurrence.

### Modified Capabilities

- `change-loading`: board loading across multiple checkouts, merged listing and tally, per-source
  and per-change failures, and retained reads across occurrences.
- `viewer-layout`: three active section groups and their collapse, search and filter behaviour.
- `change-list-view`: source identity on List items while keeping the one-row priority rules.
- `session-activity`: a session linked to any occurrence lights the merged card and opens from it.
- `change-workflows`: workflow, metadata and deletion targets follow the selected occurrence while
  creation, project actions and bulk archiving stay on the current checkout.
- `board-filtering`: filter state is scoped to the mounted aggregated source set, and choices come
  from all merged cards.

## Impact

- Panel: `src/model.ts`, `src/panel/controller.ts`, `client.ts`, `board-view.ts`, `detail-view.ts`,
  `workflow.ts`, `worktree.ts`, `activity.ts`, `resources.ts`, `presentation.ts` and
  `panel/index.html`.
- Tests: `test/model.test.mjs`, `test/resources.test.mjs`, `test/panel.test.mjs` (fake SDK host and
  service fixtures extended for several checkouts), `test/integration.test.mjs` (real CLI fixture
  with a linked worktree).
- No changes to `src/service/*`, `src/contracts.ts`, the manifest, the bundled service or
  dependencies.
- Documentation: `README.md` explains the aggregated Board and source badge; `AGENTS.md` records
  the fork's workflow.
