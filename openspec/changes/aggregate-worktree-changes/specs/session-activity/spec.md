# Spec Delta

## MODIFIED Requirements

### Requirement: Sessions link to changes through the extension's own items

A session SHALL count as linked to a change only when it carries the extension's item naming that
change in the same project, OpenSpec root and planning target of a loaded occurrence. On a merged
card, sessions linked to any loaded occurrence of the change SHALL count for that card. Workflows
run in a new chat or new worktree SHALL link their session to the targeted occurrence's scope.
Prompts prepared in the current chat SHALL attach a removable change item scoped to the targeted
occurrence, which links the session when sent. The viewer SHALL NOT infer links from titles or
conversation content.

#### Scenario: Run in a new chat

- **WHEN** the user runs `apply` for `add-login` in a new chat
- **THEN** that session is linked to `add-login`

#### Scenario: Run from a worktree occurrence

- **WHEN** the user runs `apply` for a change whose winning occurrence is in worktree
  `change/login`
- **THEN** the created session's change item names that worktree's directory, root and planning
  target
- **AND** its activity lights the merged card

#### Scenario: Remove the attachment before sending

- **WHEN** the user prepares a prompt in the current chat, removes its change item and sends
- **THEN** that session is not linked to the change

#### Scenario: Sessions linked to different occurrences

- **WHEN** a running session is linked to the main checkout occurrence and a waiting session is
  linked to the worktree occurrence of the same change
- **THEN** the merged card shows the waiting session
- **AND** activating its activity opens that waiting session
- **AND** opening the card still opens the winning occurrence
