# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
