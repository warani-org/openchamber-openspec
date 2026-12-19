# Spec Delta

## MODIFIED Requirements

### Requirement: Create a change scaffold from the board

The board SHALL offer `new change` when the current checkout has a resolved OpenSpec context. It
SHALL open a dialogue asking for a change name and an optional goal. Names SHALL be lowercase
letters or digits separated by single hyphens; invalid input SHALL be reported in the dialogue
without a request. Creation SHALL make only the named scaffold in the current checkout, even when
the Board aggregates worktrees, recording the trimmed goal only when non-empty. Success SHALL close
the dialogue and reload the originating board. A draft or attempt from one context SHALL NOT be
submitted in a different context.

#### Scenario: Create a valid change

- **WHEN** the user submits a valid name and goal in the unchanged originating context
- **THEN** one scaffold with that trimmed goal is created, the dialogue closes and the board reloads

#### Scenario: Create without a goal

- **WHEN** the user submits a valid name with an empty or whitespace-only goal in the unchanged
  originating context
- **THEN** one scaffold without a recorded goal is created, the dialogue closes and the board
  reloads

#### Scenario: Create with worktrees aggregated

- **WHEN** the user creates a change while the Board lists changes from the main checkout and
  worktrees
- **THEN** the scaffold is created only in the current checkout
- **AND** no worktree's OpenSpec folder is modified

#### Scenario: Reject invalid input

- **WHEN** the name is not hyphen-separated lowercase letters or digits
- **THEN** the dialogue shows the error and no creation request occurs

### Requirement: Confirm bulk archiving from the board

The board SHALL offer `Archive all` immediately before `New change` at the right end of its bottom
bar, using a native secondary button, an archive icon and the same small control size.

#### Scenario: Apply the confirm bulk archiving from the board constraints

- **WHEN** this feature is used within its applicable release scope
- **THEN** the following constraints apply:

It SHALL target completed active changes of the current checkout, independently of text search and
label filtering and of Complete cards that come only from worktree occurrences. The action SHALL be
disabled without a resolved OpenSpec context, while the board is loading, when the current checkout
has no available Complete change, or while a launch is pending. Activation SHALL open an accessible
confirmation dialogue explaining that it creates a new session and submits a prompt, skips
unfinished changes and leaves the board open. Controls SHALL be labelled `Cancel` and
`Start archiving`. Cancellation, including Escape, SHALL create no session and submit no prompt.

#### Scenario: Confirm or cancel

- **WHEN** the user activates `Archive all`
- **THEN** the dialogue opens without creating a session or submitting a prompt
- **AND** only `Start archiving` authorises the launch; `Cancel` or Escape dismisses it without
  effects

#### Scenario: Filtered or empty board

- **WHEN** search or a label condition hides a completed change
- **THEN** neither restriction narrows the bulk operation
- **AND** a board without any available Complete change in the current checkout has a disabled
  `Archive all` action

#### Scenario: Completed change only in a worktree

- **WHEN** the current checkout has no Complete change but a worktree occurrence is Complete
- **THEN** `Archive all` is disabled
- **AND** no archive session is launched
