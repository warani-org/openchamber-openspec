# Tasks

## 1. Pure displayed-stage promotion and ranking

- [x] 1.1 Update `src/model.ts` so a change with a loaded occurrence from a ready worktree promotes its non-complete occurrences to the `progress` stage for display/ranking, keep `complete` occurrences as complete, return promoted occurrences without mutating inputs, and change equal-progress tie-breaking to prefer a worktree occurrence over the main or fallback checkout (worktrees ordered by label then directory); verify with `npm run build:model:test && node --test test/model.test.mjs`, covering worktree ready 0 tasks promoted and preferred over main ready, complete staying complete, planning promoted, main 5/15 beating worktree 0/15, equal 3/15 progress preferring worktree, two-worktree order and input immutability.

## 2. Controller displayed stage propagation

- [x] 2.1 Propagate the merged displayed stage through `src/panel/controller.ts` wherever a stored occurrence is shown or acted on (merged cards, opening from a card or Work Status link, metadata updates, workflow eligibility and detail state) while leaving raw counts and `canArchive` on derived complete current-checkout occurrences; verify with `npm run build:panel && npx tsc --noEmit` and the focused scenarios in task 3.1.

## 3. Board, detail and integration scenarios

- [x] 3.1 Extend `test/panel.test.mjs` for the new contract: main and ready worktree both at 0/15 ready show one card in `In progress 1` with the worktree branch source badge, `In progress` stage badge, Apply primary action, and detail/tasks/attached item scoped to the worktree; a complete worktree change stays in `Complete`; main at 5/15 with worktree 0/15 stays `In progress` with the project source; update existing fixture expectations affected by promotion; verify with `npm run build:panel` and focused `node --test --test-name-pattern='...' test/panel.test.mjs` runs.
- [x] 3.2 Extend `test/integration.test.mjs` with an aggregated real-CLI scenario where a ready worktree change has 0 checked tasks and appears in `In progress` with the worktree branch badge through the built panel; keep the existing complete-worktree scenario passing; verify with `npm run build && node --test --test-name-pattern='aggregat' test/integration.test.mjs`.

## 4. Version, documentation and release checks

- [x] 4.1 Bump the extension version to `1.6.0` in `package.json` and `package-lock.json` (`npm version 1.6.0 --no-git-tag-version --ignore-scripts`), rebuild the tracked bundles (`npm run build`, then `--preserve-symlinks` variants if `node_modules` is linked), and update `README.md` (main thread) to describe the dedicated-worktree In progress rule and tie preference; verify the version reads `1.6.0` and documented behavior matches the spec.
- [x] 4.2 Run `npm run check` (lint, format check, typecheck, full tests, build) and report results, Chromium browser evidence, and anything not verified (Firefox/WebKit, coverage tooling absent).

## Workflow follow-up

- Commit on `change/worktree-changes-in-progress` in the dedicated worktree and push the branch.
- Run a Ponytail review with a fresh subagent; fix Must/Should findings and file Nice-to-have items as GitHub issues.
- Confirm CI is green, check off `tasks.md`, archive the change with `openspec archive worktree-changes-in-progress`, commit, merge into `main`, and clean up the worktree and branch.
