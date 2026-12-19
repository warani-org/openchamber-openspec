# Spec Delta

## ADDED Requirements

### Requirement: Active cards are grouped into three sections

Active cards SHALL be grouped into exactly three sections: `To do` for Planning and Ready stages,
`In progress` for the In progress stage and `Complete` for the Complete stage. `Archived` SHALL
remain a separate section after Complete. Each section heading SHALL show its matching card count.

#### Scenario: Planning and Ready share To do

- **WHEN** the board has one Planning change and one Ready change
- **THEN** the `To do 2` section contains both cards
- **AND** no separate Planning or Ready section appears

#### Scenario: In progress and Complete sections

- **WHEN** the board has a partially complete change and a fully complete change
- **THEN** the partially complete card appears under `In progress 1`
- **AND** the fully complete card appears under `Complete 1`

#### Scenario: Archived stays separate

- **WHEN** archived changes exist beside active cards
- **THEN** Archived remains the final section
- **AND** archived cards do not count in the three active sections

## MODIFIED Requirements

### Requirement: Stage sections collapse and expand

Each board section heading SHALL be a disclosure control that collapses or expands its section and
reports its state to assistive technology. A collapsed section SHALL keep its heading and count.
`Collapse all` SHALL collapse every section and `Expand all` SHALL expand every section, Archived
included. Without saved state, To do, In progress and Complete SHALL start expanded and Archived
SHALL start collapsed.

#### Scenario: Collapse a section

- **WHEN** the user activates the In progress heading
- **THEN** its cards hide, its heading and count stay visible, and the heading reports collapsed

#### Scenario: Collapse and expand everything

- **WHEN** the user activates `Collapse all` and then `Expand all`
- **THEN** every section collapses, then every section, Archived included, expands

### Requirement: Collapse state is saved per project

The viewer SHALL save each section's collapse state in extension storage per project and OpenSpec
root whenever the user changes it, and restore it when the viewer enters that project's context,
including after reopening the panel or returning from another project. Refresh SHALL keep the
current state without reading storage again. Long project paths SHALL be supported. A failure to
read or save SHALL leave the board usable with the defaults or the current state.

#### Scenario: Refresh keeps collapse state

- **WHEN** the user collapses To do and then activates refresh
- **THEN** To do stays collapsed after the board reloads

#### Scenario: Project with a long path

- **WHEN** the project's directory and root paths together exceed 128 characters and the user
  collapses In progress, then reopens the panel
- **THEN** In progress is still collapsed

#### Scenario: Return to a project

- **WHEN** the user collapses In progress in project A, opens project B, then returns to project A
- **THEN** project B shows its own saved or default state, and project A shows In progress collapsed
