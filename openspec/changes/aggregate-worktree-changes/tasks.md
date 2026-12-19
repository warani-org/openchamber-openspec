# Tasks

## 1. Pure merge and ranking model

- [x] 1.1 Add `ChangeSource`, `Occurrence`, `MergedChange`, `mergeOccurrences` and the listing-level merge for the pre-summary tally in `src/model.ts`; verify with `npm run build:model:test && node --test test/model.test.mjs`, pinning each ranking rule (stage rank, task ratio, completed tasks, artefact ratio, source order), tie-breaking, duplicate-name merging and listing tally without double counting.

## 2. Multi-scope retained reads

- [x] 2.1 Extend `src/panel/resources.ts` so `setContext` accepts the set of loaded source scopes, allows `tasks`, `document` and `retained` reads for any active scope, refreshes retained reads when the scope set changes and keeps the shared 4 MiB budget; verify with `npm run build:resources:test && node --test test/resources.test.mjs`, adding cases for two active scopes, a scope leaving the set, refusal for a removed scope and the shared budget.

## 3. Aggregated loading and three board sections

- [x] 3.1 Extend the fake SDK host and per-directory service fixture in `test/panel.test.mjs` to provide projects/worktrees (`listProjects`, `listWorktrees`, `onWorktrees` as needed) and several checkout directories with independent root, planning, listing, summaries, tasks and documents, defaulting to the current checkout so existing suites pass unchanged; verify with `npm run build:panel` and an existing focused `test/panel.test.mjs` run plus one fixture-backed smoke test.
- [x] 3.2 Add the workspace source resolver in `src/panel/worktree.ts` (registered project main checkout plus ready worktrees, deduped and ordered, project/branch/basename labels, unregistered or host-error fallback) and `boardSections` in `src/panel/workflow.ts` (To do = planning + ready, In progress, Complete) and switch `src/panel/board-view.ts` to those three active sections plus Archived; verify with `npm run build:panel` and updated exact-heading assertions for To do, In progress, Complete and Archived in `test/panel.test.mjs` (collapse/expand, saved state and search still behave).
- [x] 3.3 Wire aggregated loading into `src/panel/controller.ts`: read the current checkout first, resolve sources, list and summarise additional checkouts in parallel, merge cards with `mergeOccurrences`, compute the pre-summary merged tally, update `resources` with all loaded scopes, skip worktrees without an OpenSpec root, report other source failures by toast naming the source label, retain stale occurrences/cards on Refresh and remove occurrences that leave a listing; verify with `npm run build:panel` and new scenarios in `test/panel.test.mjs` pinning worktree-advanced merge, worktree-only change, unregistered fallback, worktree without `openspec`, unreadable worktree toast, merged tally, label choices from the winning occurrence and no auto reload when worktrees change until Refresh.
- [x] 3.4 Pass the winning `source` through `BoardCard` and `DetailState` and render a neutral source badge in `src/panel/board-view.ts`, `src/panel/detail-view.ts` and `panel/index.html` for Board, Compact and List (hidden for archived), with List capacity yielding labels before the source badge before the name and the source label retained in the title accessible description/tooltip; verify with `npm run build:panel` and `test/panel.test.mjs` scenarios pinning badge text for project/worktree sources, visibility in all three presentations, narrow List yielding, archived omission and the Change badge beside the stage badge.

## 4. Occurrence-scoped detail, workflows and activity

- [x] 4.1 Bind detail reads, metadata edits, workflows, delete and linked-session opens to the selected occurrence scope (`selectedScope`): winning occurrence from cards, matching occurrence scope from Work Status/session items, current checkout scope for archived; keep `New change`, Project/Specs, Settings, skills, Archived listing and `Archive all` (enabled only from current-checkout Complete occurrences) on the current checkout; verify with `npm run build:panel` and `test/panel.test.mjs` scenarios pinning worktree tasks/documents, prepared prompt and attached item scope, new-chat/worktree launch scope, metadata save target, delete scope, linked-session occurrence opening, archive-all guard when only a worktree is Complete and creation targeting the current checkout.
- [x] 4.2 Extend `activity.forChange` in `src/panel/activity.ts` to accept occurrence scopes, pass all occurrence scopes from board cards and the selected occurrence scope from the Change view; verify with `npm run build:panel` and `test/panel.test.mjs` scenarios pinning sessions linked to main and worktree occurrences, urgency ordering across occurrences, activity opening the representative session and the card still opening the winning occurrence.

## 5. Integration, documentation and release checks

- [x] 5.1 Add a real-CLI aggregated fixture scenario in `test/integration.test.mjs` (main OpenSpec root plus a second ready checkout directory served as a worktree by the fake host) asserting one merged card with advanced worktree progress/source and a worktree-scoped detail read; verify with `npm run build && node --test --test-name-pattern='aggregat' test/integration.test.mjs`.
- [x] 5.2 Update `README.md` (aggregated project + worktrees board, three sections, source badge, current-checkout Archived/new/archive-all behavior) and write `AGENTS.md` combining the fork workflow (OpenSpec pipeline, delegation, `change/<name>` branches and `../worktrees/<name>` worktrees, merge into `main`, review and CI gates) with the existing technical setup, runtime boundaries and testing notes; verify documented commands exist in `package.json` and paths match the repository.
- [x] 5.3 Rebuild tracked bundles with `npm run build`, run `npm run format` if needed, then `npm run check` (lint, format check, typecheck, full tests, build) and report results, Chromium browser evidence and anything not verified (Firefox/WebKit, coverage tooling absent in this fork).

## Workflow follow-up

- Commit on `change/aggregate-worktree-changes` in the dedicated worktree and push the branch.
- Run a Ponytail review with a fresh subagent; fix Must/Should findings and file Nice-to-have items as GitHub issues.
- Confirm CI is green, check off `tasks.md`, archive the change with `openspec archive aggregate-worktree-changes`, commit, merge into `main`, and clean up the worktree and branch.
