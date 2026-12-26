# worktree-change-aggregation Specification

## Purpose

Show one progress board for a project's active OpenSpec changes across its main checkout and
registered worktrees, identifying the most advanced checkout for each change and keeping actions
bound to the right checkout.

## Requirements

### Requirement: Active changes are aggregated across project checkouts

The Board SHALL list active changes from the current checkout, the registered project's main
directory and every ready registered worktree of that project, deduplicated by change name.
Unregistered directories SHALL fall back to the current checkout alone. A worktree without an
OpenSpec root SHALL be skipped without an error.

#### Scenario: Worktree advances a change

- **WHEN** the main checkout lists `episode-voices` at 0 of 16 tasks in Ready and its ready
  worktree `change/episode-voices` lists it at 16 of 16 tasks in Complete
- **THEN** the Board shows one `episode-voices` card in Complete with 16 of 16 tasks
- **AND** its source badge names `change/episode-voices`

#### Scenario: Change exists only in a worktree

- **WHEN** a ready worktree lists an active change absent from the main checkout
- **THEN** the Board shows that change once with the worktree as its source

#### Scenario: Unregistered directory

- **WHEN** the current OpenChamber directory is not a registered project or worktree
- **THEN** the Board lists only the current checkout's changes
- **AND** the source badge names the current directory
- **AND** no error is shown for other checkouts

#### Scenario: Worktree without OpenSpec

- **WHEN** a ready registered worktree has no `openspec` root
- **THEN** that worktree is skipped silently and other sources still render

### Requirement: Same-named occurrences merge into one card

Occurrences of the same change name across checkouts SHALL form one active card. The card SHALL
display the summary, progress and stage of the most advanced occurrence only, with no duplicate
card for the same name.

#### Scenario: One card per name

- **WHEN** `private-assets-episode-voices` exists in the main checkout and two worktrees
- **THEN** the Board shows one `private-assets-episode-voices` card
- **AND** its section, progress and metadata come from the most advanced occurrence

### Requirement: The most advanced occurrence wins deterministically

Occurrences SHALL be ranked using their displayed stage (a non-Complete ready-worktree occurrence
counts as In progress), then higher task completion ratio, more completed tasks and higher
artefact completion ratio. On equal progress, a ready worktree occurrence SHALL win over the main
checkout or an unregistered checkout; worktrees are then ordered by branch name, then directory,
followed by the main checkout and any fallback checkout.

#### Scenario: Completed beats partially complete

- **WHEN** the main checkout has a change at 5 of 16 tasks and a worktree has it at 16 of 16
- **THEN** the worktree occurrence is selected
- **AND** the card appears in Complete with 16 of 16 tasks

#### Scenario: Higher ratio wins within a stage

- **WHEN** two occurrences are both In progress at 3 of 6 and 4 of 6 tasks
- **THEN** the 4 of 6 occurrence is selected

#### Scenario: Stage rank beats task count

- **WHEN** one occurrence is Planning with 0 of 10 tasks and another is Ready with 0 of 10 tasks
- **THEN** the Ready occurrence is selected

#### Scenario: Equal progress prefers the worktree

- **WHEN** the main checkout and a ready worktree hold identical progress for the same
  non-complete change, including 0 checked tasks or equal partial tasks
- **THEN** the worktree occurrence is selected
- **AND** the card's source badge names the worktree branch
- **AND** opening the card and its workflow actions target that worktree

#### Scenario: Ties follow source order

- **WHEN** two ready worktrees hold identical progress for the same change
- **THEN** the occurrence whose source label comes first by branch name, then directory, is
  selected
- **AND** either worktree occurrence is preferred over the main checkout on equal progress

#### Scenario: Main checkout ahead keeps its source

- **WHEN** the main checkout has 5 of 15 tasks and the ready worktree has 0 of 15 tasks
- **THEN** the main checkout occurrence is selected
- **AND** the card remains In progress with the project as its source

### Requirement: Cards and Change name the winning source

Every active card in Card, Compact and List presentations SHALL show a neutral source badge with
the winning occurrence's label: the project name for the main checkout, the worktree branch
(falling back to its name) for a worktree, or the directory name for an unregistered checkout. The
Change view SHALL show the same source badge beside its stage badge. Archived cards and archived
Change views SHALL show no source badge.

#### Scenario: Main checkout source

- **WHEN** a card's winning occurrence comes from the registered main checkout
- **THEN** Card, Compact and List show the project name as a neutral source badge
- **AND** Change shows the same badge beside the stage badge

#### Scenario: Worktree source

- **WHEN** a card's winning occurrence comes from a worktree with branch `change/login`
- **THEN** the card and Change identify `change/login` as the source

#### Scenario: Archived change

- **WHEN** an archived change is shown
- **THEN** neither its card nor its Change view shows a source badge

### Requirement: Detail and workflows target the selected occurrence

Opening a merged card SHALL show the documents, tasks, metadata and workflow actions of the
winning occurrence's checkout. Workflow composition, new chat or worktree launches and deletion
SHALL use that checkout's OpenSpec directory, root and planning target. When a session or Work
Status item names a specific occurrence, the Change view SHALL open that occurrence's checkout
instead.

#### Scenario: Open an advanced worktree occurrence

- **WHEN** the user opens a card whose winning occurrence is in worktree `change/login`
- **THEN** its tasks and documents are read from that worktree's OpenSpec root
- **AND** preparing a workflow or starting a chat attaches the item scoped to that worktree

#### Scenario: Open from a linked session item

- **WHEN** Work Status or a session item names the main checkout occurrence while a worktree
  occurrence is more advanced
- **THEN** the Change view opens the main checkout occurrence
- **AND** its actions target the main checkout

#### Scenario: Metadata edit

- **WHEN** the user edits the goal or labels of an occurrence opened from a worktree
- **THEN** the edit is sent to that worktree's OpenSpec directory, root and planning target

### Requirement: Current-checkout actions stay bound to the current checkout

`New change`, Project/Specs, Settings, skills, `Archive all` and the Archived section SHALL keep
using the current OpenChamber checkout (`ctx.directory`). `Archive all` SHALL be enabled only when
the current checkout itself has an available Complete change.

#### Scenario: Create from an aggregated board

- **WHEN** the user creates a change while the Board aggregates a main checkout and worktrees
- **THEN** the scaffold is created in the current checkout only

#### Scenario: Complete change only in a worktree

- **WHEN** the current checkout has no Complete change but a worktree does
- **THEN** `Archive all` stays disabled

#### Scenario: Archived listing

- **WHEN** the Archived section loads beside aggregated active cards
- **THEN** it lists only the current checkout's archived changes

### Requirement: Unreadable extra sources do not block the board

A ready worktree whose listing or summary batch fails SHALL NOT block cards from other sources. The
failure SHALL be reported through an error toast naming the source label, and remaining cards and
tally SHALL render. Failures of the current checkout SHALL keep existing board error and setup
behaviour.

#### Scenario: Worktree listing fails

- **WHEN** a ready worktree's OpenSpec listing fails with a service error
- **THEN** an error toast names that worktree's source label
- **AND** cards from the other checkouts and the merged tally still render

#### Scenario: Current checkout has no root

- **WHEN** the current checkout has no OpenSpec root
- **THEN** the existing setup alert behaviour remains

### Requirement: Aggregation follows existing load boundaries

Worktree discovery and aggregated reads SHALL occur only on initial load, context replacement,
explicit Refresh and after the panel's own create or delete, with no polling or new subscription.
A worktree added or removed outside those events SHALL appear or disappear on the next qualifying
load.

#### Scenario: Worktree added while the board is open

- **WHEN** a new worktree is registered after the Board loaded
- **THEN** its changes appear only after Refresh or a later qualifying load

### Requirement: Tally and filters cover merged changes

The top tally SHALL count one active change per merged name using the winning occurrence's task
counts. Search and label choices SHALL use the merged cards, and the label filter SHALL behave on
those cards as before.

#### Scenario: Merged tally counts once

- **WHEN** main lists a change at 0 of 16 tasks and a worktree lists it at 16 of 16
- **THEN** the tally reports one change with 16 of 16 tasks complete
- **AND** it does not add both occurrences' task counts

#### Scenario: Filter labels from merged cards

- **WHEN** the winning occurrence records label `media` and a losing occurrence records `legacy`
- **THEN** the Labels picker offers `media`
- **AND** it does not offer `legacy` from the hidden occurrence

### Requirement: A dedicated worktree marks a change In progress

A change with at least one loaded occurrence from a ready registered worktree SHALL display the
`In progress` stage instead of `Planning` or `Ready`, unless one of its occurrences is `Complete`.
Its board section, stage badge and workflow actions SHALL follow the displayed stage; a `Complete`
worktree change stays `Complete`.

#### Scenario: Zero checked tasks in a dedicated worktree

- **WHEN** the main checkout lists `episode-storyboard-drafts` at 0 of 15 tasks in Ready and its
  ready worktree `change/episode-storyboard-drafts` lists the same 0 of 15 tasks in Ready
- **THEN** the Board shows the card in `In progress`
- **AND** its stage badge reads `In progress` and its workflow actions follow the In progress stage
- **AND** its source badge names `change/episode-storyboard-drafts`

#### Scenario: Partial tasks remain In progress

- **WHEN** a change has 4 of 15 tasks complete in its ready worktree
- **THEN** the Board shows the card in `In progress`

#### Scenario: Complete worktree change stays Complete

- **WHEN** a ready worktree lists a change with all 15 of 15 tasks complete
- **THEN** the Board shows the card in `Complete`
- **AND** it is not moved to `In progress`

#### Scenario: Planning occurrence in a worktree

- **WHEN** a ready worktree lists a Planning change whose artefacts are not all written
- **THEN** the Board shows the card in `In progress`
- **AND** the `To do` section does not include it
