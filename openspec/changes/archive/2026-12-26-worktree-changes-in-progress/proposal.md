# Proposal

## Why

In the fork's workflow each change is implemented in its own worktree on a dedicated branch, and
`tasks.md` is often left unchecked until the change is archived. The Board currently derives its
sections from task checkboxes and prefers the main checkout on ties: a change actively worked on
in `change/episode-storyboard-drafts` (0 of 15 tasks in both checkouts) therefore appears in
`To do` with source `studio-video`, and no `In progress` section is shown.

## What Changes

- A change with a loaded occurrence from a ready registered worktree SHALL display the
  `In progress` stage instead of `Planning` or `Ready`, unless an occurrence is `Complete`. Its
  board section, stage badge and workflow actions follow that displayed stage.
- Ranking keeps progress rules first, and on equal progress prefers a ready worktree occurrence
  over the main checkout or an unregistered checkout, so the card's source badge shows the
  worktree branch (worktrees remain ordered by branch then directory).
- Detail and workflow actions continue to target the winning occurrence, now the worktree branch
  when progress is equal.
- Bump the extension version to `1.6.0` so Git-installed copies can pick up the update.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `worktree-change-aggregation`: dedicated ready worktree occurrences mark non-complete changes
  `In progress`, and equal-progress ranking prefers the worktree source over the main checkout.

## Impact

- `src/model.ts`, `src/panel/controller.ts` (occurrences and displayed stage propagation),
  `panel/main.js` bundle, tests (`test/model.test.mjs`, `test/panel.test.mjs`,
  `test/integration.test.mjs`), `package.json`/`package-lock.json` version, `README.md`.
- No service, protocol, manifest capability or dependency change.
