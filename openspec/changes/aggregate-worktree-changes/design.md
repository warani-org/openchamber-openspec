# Design

## Context

See `proposal.md` for motivation and the delta specs for the behavior contract.

The extension is a panel-only fork of `jaythomasonprojects/openchamber-openspec` (MIT, main branch
`main`, release `1.5.0`). `src/panel/controller.ts` owns board state and loads changes only from the
OpenChamber context directory (`ctx.directory`) through `src/panel/client.ts`, which calls the
local service (`openspec` CLI) with one OpenSpec scope `{ directory, root, planning }`. Stages are
derived in `src/model.ts` from artefacts and task counts (`planning`, `ready`, `progress`,
`complete`). `src/panel/worktree.ts` already resolves a registered project and its worktrees from
the host (`host.listProjects`, `host.listWorktrees`) for workflow sessions. `src/panel/activity.ts`
subscribes to the project's sessions and matches linked items by exact directory, root and
planning target.

Constraints from the project: no new manifest capability, service route or dependency; the panel
keeps the existing load boundaries (initial/context load, explicit Refresh, own create/delete — no
polling or TTL); unexpected CLI/service output fails fast; tests extend the existing seams
(`test/model.test.mjs`, `test/resources.test.mjs`, `test/panel.test.mjs`,
`test/integration.test.mjs`) with no new test file.

## Goals / Non-Goals

**Goals:**

- Aggregate active changes from the current checkout, the registered project's main checkout and
  every ready registered worktree, merging occurrences by change name with deterministic ranking.
- Present three active sections (`To do`, `In progress`, `Complete`), keep `Archived` collapsed and
  unchanged, and show the winning source on cards and in the Change view.
- Bind detail reads, metadata edits, workflows, delete and session activity to the right checkout
  occurrence while keeping current-checkout actions on the current checkout.

**Non-Goals:**

- Aggregating or hiding archived changes; Archived stays loaded from the current checkout only.
- Auto-refreshing on worktree creation/removal or subscribing to worktrees; no new polling.
- Service or protocol changes, CLI changes, manifest/capability changes, French translation.
- Changing Work Status (`status-controller.ts`) behavior or stored data formats.
- Release version bump, tags or publishing (handled by the fork's release flow later).

## Decisions

### 1. Source discovery stays in the panel, using existing host lists

Add a panel helper (in `src/panel/worktree.ts`, reusing its `ready()` snapshot waiter) that
resolves the registered project for `ctx.directory` and reads `host.listWorktrees(project.id)`.
Sources are deduplicated by directory and ordered: project main directory first (label
`project.name`, fallback basename), then ready worktrees (`status === "ready"`) sorted by label
(`branch || name || basename`) then directory, then the current directory if it is not already
listed (label from its worktree record or basename). A directory that is not a registered project
or worktree falls back to the single current checkout. `pending`, `invalid` and `missing` worktrees
are not read. A host failure while listing projects/worktrees falls back to the current checkout
alone.

Text source type: `ChangeSource = { kind: "project" | "worktree" | "checkout"; label: string;
directory: string }`.

### 2. One scope per checkout, reuse existing client calls

No new service endpoint is added. For each source the controller calls `client.list(directory)`
(no expected root) to establish that checkout's `Scope` and listing, then
`client.summaries(scope, entries)` for its batch. The current checkout's listing remains the
context anchor: its errors keep today's setup/error path. Additional sources are read after it;
`NO_OPENSPEC_ROOT` skips that source silently, other listing or batch-summary failures skip that
source and report one error toast naming the source label. Batch summaries are decoded and ranked
exactly as today (fail fast on malformed output); per-change failures stay per occurrence.

`src/panel/resources.ts` currently allows reads for one active context scope. Extend `setContext`
to accept the set of loaded source scopes (identity by sorted scope keys); retained reads stay
keyed by directory/root/planning/change and share the existing 4 MiB budget. Changing the set of
scopes refreshes the retained cache like a context replacement; Refresh already clears it.

### 3. Merging and ranking are pure functions in `src/model.ts`

Add `ChangeSource`, `Occurrence<S>` (`{ scope: S; source: ChangeSource; change: DerivedChange }`)
and a pure `mergeOccurrences(occurrences)` that returns one merged entry per change id, carrying
the winning `change`, `source`, `scope` and all occurrences sorted by rank. Ranking (spec: "The
most advanced occurrence wins deterministically"):

1. stage rank: `complete` 3, `progress` 2, `ready` 1, `planning` 0;
2. task completion ratio `completedTasks / totalTasks` (0 when `totalTasks` is 0);
3. `completedTasks`;
4. artefact completion ratio `completedArtifacts / totalArtifacts` (0 when `totalArtifacts` is 0);
5. source order index (main first, then worktrees, then fallback checkout).

Also export a listing-level merge used for the pre-summary tally (task ratio, completed tasks,
source order) so the header counts once per change name. The cards themselves appear only after
summaries, as today.

### 4. Controller state: current checkout scope plus occurrence maps

Keep `scope` as the current checkout's scope for current-checkout operations (`New change`,
Project/Specs, Settings, skills, archived listing, `Archive all`, Work Status board requests,
create dialog). Add:

- `sources: { source: ChangeSource; scope: Scope }[]` (loaded source scopes, current first/known);
- `occurrences: Map<string, Map<string, Occurrence<Scope>>>` keyed by change id then scope key,
  containing the last successful occurrence per source;
- `changes: MergedChange[]` from `mergeOccurrences`, sorted by id, used for cards, tally, search
  and label choices;
- `selectedScope: Scope | null` used by all detail-bound reads and actions (`readTasks`,
  `readFile`, `startContent`, metadata save/generate, workflow preparation/launch, delete, detail
  refresh time and error lookup). For archived changes `selectedScope` is the current checkout
  scope.

On load: current checkout listing must succeed first; then resolve sources, read other listings,
set `resources` context to all successful source scopes, then read summaries for every source
concurrently. A source-level failure on Refresh keeps that source's previous occurrences marked
stale (like retained cards today) and reports the source label in an error toast; on first load
there is nothing to retain. Rows whose change leaves a source listing drop that occurrence (and
invalidate its retained reads for that scope); a merged card whose change leaves every listing is
removed; a change whose summaries fail in every source keeps its retained card marked stale and
adds its failure, matching existing behavior. Per-change failure in only one occurrence is ignored
when another occurrence succeeds (no error card for the failed occurrence).

Opening a merged card selects the winning occurrence. Opening from a Work Status/session item
(`claimBoard`/`onServiceEvent`) selects the occurrence matching the request scope
(directory/root/planning) and change id instead, so linked actions stay on that checkout. Any
captured scope in pending workflow/metadata/delete checks is validated against the currently
loaded source scopes plus epoch/session checks instead of `scope !== captured`.

`activity.forChange` gains an optional scope list: board cards pass all occurrence scopes for the
change, the Change view passes the selected occurrence's scope; existing urgency ordering and
project/session snapshot behavior are unchanged. `observeActivity` already subscribes at project
level via `inspectChatDestination(ctx.directory)`, which includes worktree sessions.

### 5. Board sections and source badges

Keep `DerivedChange.stage` (four values) for workflow eligibility, detail stage badge and tests.
Add `boardSections` in `src/panel/workflow.ts` mapping to three sections: `todo` ("To do" —
planning and ready), `progress` ("In progress"), `complete` ("Complete"), followed by the existing
`archived` section. `board-view.ts` renders those headings; section matching uses
`section.stages.includes(change.stage)`. Collapse state keys become `todo`, `progress`,
`complete`, `archived` (defaults: active expanded, archived collapsed); old saved keys are ignored
and no migration is needed. Search/label filtering behavior and section counting stay as today.

`BoardCard` carries an optional `source` and `detail-view` receives the selected source. Cards in
Board, Compact and List show a neutral `mountBadge` source badge (hidden for archived). In List the
source badge follows the title before optional label badges and participates in the existing
name-first capacity rules: labels yield first, then the source badge, before the name ellipsizes;
the title's accessible description/tooltip always retain the source label when the badge is not
visible. `panel/index.html` adjusts the list/identity CSS and source badge placement; existing
layout tests are updated to the new section names and badge.

### 6. Current-checkout actions stay anchored

`New change` still creates in `scope` (current checkout) and reloads the whole aggregated board.
Archived listing/reads use `scope`. `Archive all` checks whether the current checkout's own
occurrences contain an available `complete` change (not merged winners) and launches the same
prompt in the current session as today. Project/Specs, Settings, skills and setup continue to use
`scope`.

### 7. Tests at existing seams

- `test/model.test.mjs`: pure ranking/merge tests for each ranking rule, listing merge for the
  pre-summary tally, and source ordering.
- `test/resources.test.mjs`: multi-scope contexts, reads allowed for any active source scope,
  cache refresh when the scope set changes, shared budget.
- `test/panel.test.mjs`: extend the fake SDK host/service fixture to serve projects/worktrees and
  several checkout directories (root/planning per directory); update existing tests that assert
  Planning/Ready section names to To do/In progress/Complete; add browser scenarios for merged card
  and source badge in all presentations, winning occurrence detail/actions, linked-session
  occurrence opening, worktree source failures, fallback directory, current-checkout archive-all
  guard, activity across occurrences, tally and label choices.
- `test/integration.test.mjs`: add a real-CLI fixture with a main checkout and a linked git/plain
  worktree directory (or a second OpenSpec root registered as a worktree via the fake host) to
  verify merged listing/read through the built panel; keep existing shared-planning cases intact.

## Risks / Trade-offs

- **More CLI calls per board load** (2 per checkout): listings and summary batches run per source
  in parallel, each with the existing per-request service timeout; typical 1–3 worktrees stays
  within the existing 15–20 s budgets. No caching across loads is added (load boundary unchanged).
- **Large existing browser suite**: the 3-section rename and List source badge touch many exact
  label assertions. Update tests deliberately, keeping existing behavior assertions rather than
  loosening them; run focused tests during apply and full `npm run check` before review.
- **Fake host fixture complexity**: `test/panel.test.mjs` currently has one mutable
  root/planning/document store. Extending it per directory must default to the current checkout for
  existing tests so unrelated scenarios keep passing unchanged.
- **Scope staleness**: a worktree removed/updated mid-request may reject workflow/metadata actions
  after the epoch/source-set check; user refreshes the board. No automatic retry is added.
- **Archived remains current-checkout only**: a change archived in a worktree appears in the
  winning active source as Archived there (not active) and disappears from the merged active list;
  archived changes from worktrees are intentionally not listed.

## Migration Plan

No persisted schema or protocol migration. Rebuild tracked bundles (`npm run build` updates
`panel/main.js`, `panel/status.js`, `service/main.js` as needed) and commit them. Existing folder
installs pick the new bundles on reload; Git installs get them on update. No version bump or
release tagging in this change.
