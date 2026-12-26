# Design

## Context

See `proposal.md` and the delta spec for `worktree-change-aggregation`.

`deriveChange` in `src/model.ts` computes the four derived stages (`planning`, `ready`,
`progress`, `complete`) from artefacts and task counts. `mergeOccurrences` groups occurrences by
change name, ranks them and returns the winning occurrence's `DerivedChange`; the controller stores
raw occurrences per checkout and rebuilds merged cards after each load, metadata edit or deletion.
Board sections map `planning` + `ready` to `To do`, `progress` to `In progress`, `complete` to
`Complete`; the detail badge and workflow eligibility also use `change.stage`.

The fork's workflow leaves `tasks.md` unchecked until archive, so a change being implemented in a
ready worktree still derives `ready` (0 of N tasks) and ties with the main checkout, which wins by
source order.

## Goals / Non-Goals

**Goals:**

- Display every change with a loaded occurrence from a ready registered worktree as `In progress`
  unless an occurrence is `Complete`, so its board section, stage badge and workflow actions agree.
- Prefer a ready worktree occurrence over the main or fallback checkout on equal progress so the
  source badge shows the dedicated branch and detail/actions target that worktree.

**Non-Goals:**

- No changes to the aggregation sources, loading boundaries, service/protocol or permissions.
- No change to pure task/artefact stage derivation for single checkouts without a worktree.
- No branch-only (non-worktree) discovery, no git inspection, no new UI controls.
- No change to tie-breaking between two worktrees beyond existing branch-then-directory order.

## Decisions

### 1. Displayed-stage promotion lives in the pure merge model

Add a pure helper in `src/model.ts` that promotes a non-complete occurrence to `progress` when the
change has an active ready-worktree occurrence (`source.kind === "worktree"` and its derived stage
is not `complete`). Promotion applies to every non-complete occurrence in that change group so
detail opened from a linked main-checkout item also shows `In progress` while the change has a
worktree occurrence. `Complete` occurrences keep `complete` and still win the group. The raw
derived stage remains unchanged in `deriveChange` for single-checkout use.

`mergeOccurrences` ranks occurrences by their displayed stage, then task ratio, completed tasks
and artefact ratio as today, then breaks ties with a source preference: ready worktree first,
then main project checkout, then unregistered fallback; among worktrees by source label then
directory (the existing worktree sort order). The returned `MergedChange.change` and the
occurrences returned by the merge carry the promoted stage (clone the `DerivedChange`, do not
mutate the stored summary), while counts, artefacts and documents stay untouched. Listing-level
merge for the pre-summary tally stays unchanged because it has no stage information.

The controller must carry the displayed stage wherever it uses a stored occurrence for a merged
display or detail: `rebuildChanges`, selection/open from a board card or Work Status link,
metadata updates, and action eligibility all use the merged occurrence's promoted change. Raw
counts and `canArchive` (which requires a complete current-checkout occurrence) remain based on
the derived values; a complete current-checkout change is never promoted.

### 2. No board/view special cases

Because the displayed stage becomes `progress`, existing board section matching, detail stage
badge, primary workflow button and workflow candidate list all follow `change.stage` without new
branches. Workflow actions for a worktree change with 0 checked tasks therefore use the
`progress` candidates (`apply`, `verify`, `update`); `apply` remains available. Source badges,
list yielding and detail scoping are unchanged.

### 3. Tests at existing seams

- `test/model.test.mjs`: pure tests for promotion (worktree ready 0 tasks becomes progress and beats
  main ready; worktree complete stays complete; worktree planning becomes progress; main 5/15 still
  beats worktree 0/15; equal progress prefers worktree; two worktrees tie-break by label then
  directory; returned occurrences carry the displayed stage without mutating inputs). Existing
  stage-ranking tests that used worktree sources for non-worktree ranking use main/fallback sources
  or the promoted stage explicitly.
- `test/panel.test.mjs`: browser scenarios with main and worktree both at 0/N ready showing the
  card in `In progress` with the branch source badge, `In progress` stage badge, Apply primary
  action, and detail/attach/open scoped to the worktree; a complete worktree change staying in
  `Complete`; main ahead at 5/15 with worktree 0/15 remaining `In progress` with the project
  source; existing fixture scenarios updated for promotion where they assert sections/sources.
- `test/integration.test.mjs`: keep the complete-worktree scenario and add a second aggregated
  scenario where the ready worktree change has 0 checked tasks and appears in `In progress` with
  the worktree branch badge through the real CLI.

### 4. Version bump

Bump the extension version to `1.6.0` in `package.json` and `package-lock.json`
(`npm version 1.6.0 --no-git-tag-version --ignore-scripts`) after code checks pass, so
OpenChamber's Git-installed copy offers an update. Rebuild tracked bundles with `npm run build`
(or `--preserve-symlinks` variants when `node_modules` is linked).

## Risks / Trade-offs

- **Worktree with incomplete planning**: promotion hides the Planning stage on the Board (it
  shows In progress and offers progress actions). This matches the chosen rule that a dedicated
  worktree means active implementation; the detail artefacts still show what is ready/blocked.
- **Stale worktree branch**: a forgotten worktree keeps its change in In progress until the
  worktree is removed or the change becomes Complete, because presence in a ready worktree is the
  chosen signal. Removing the worktree and refreshing reverts the card to its checkout-derived
  stage.
- **Existing tests asserting ties**: several model/panel scenarios from the previous change
  assumed main wins ties or worktree 0-task cards stay in To do. Update them to the new contract
  rather than weakening the new scenarios.

## Migration Plan

No stored data migration. Rebuild bundles and bump the version; existing Git installs receive the
update from `main` on their next update check (or `Check for updates` in Settings → Extensions).
