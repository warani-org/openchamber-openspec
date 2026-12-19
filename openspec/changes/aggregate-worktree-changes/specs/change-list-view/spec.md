# Spec Delta

## MODIFIED Requirements

### Requirement: List items prioritise activity names and actions

Every List item SHALL keep activity, name, optional source badge, optional labels and trailing
actions on one horizontal row. After native controls fit, the name SHALL take its natural width
before the remaining preview receives any space immediately after it, the source badge first and
labels after it. Labels SHALL yield to zero before the source badge yields, and the source badge
SHALL yield before the name ellipsises, retaining full accessible identity and Change activation
even if constrained to zero width. No goal, visible task count or progress block SHALL appear. The
external Labels filter SHALL remain available.

#### Scenario: Scan a populated item

- **WHEN** an active List item has a name, a source badge and recorded labels with space after its
  native controls
- **THEN** its name uses its natural single-line width, without a fixed character budget
- **AND** one row of the source badge, fitting ordered labels and passive `+N` begins immediately
  after the name with ordinary spacing rather than at an aligned column boundary
- **AND** remaining horizontal width is allocated without a fixed label limit or percentage split
- **AND** activity, name, source badge, labels and trailing actions share one line without smaller
  native targets
- **AND** no goal, visible completion text or progress graphic occupies that line or a lower row
- **AND** its goal and complete metadata remain available in Change
- **AND** searching for its goal still matches it

#### Scenario: Labels progressively yield space

- **WHEN** a List name grows, available width narrows, typography grows or recorded labels change
- **THEN** its preview shows the source badge first and then the longest ordered prefix of whole
  labels fitting after the name, reserving the complete passive hidden-label count when needed
- **AND** optional labels yield before the source badge, and the source badge yields before the
  name is constrained
- **AND** the name button's accessible description and tooltip retain the source label when the
  badge is not visible
- **AND** insufficient capacity never produces clipped badges, a clipped count or a second row
- **AND** if even complete `+N` cannot fit, the label preview yields completely before the source
  badge yields
- **AND** the name ellipsises only when it cannot fit even after the preview yields completely
- **AND** resizing, typography and retained reveal restore or reconcile capacity without additional
  data reads or width feedback from which badges are visible

#### Scenario: Compact label boundary

- **WHEN** the List container is at 640px width or below, independently of reported device
- **THEN** activity, name and primary destinations remain on one line without smaller
  activity/workflow targets
- **AND** source badge and labels use the same name-first capacity rule as wider rows rather than a
  blanket cutoff
- **AND** short names can leave room for the source badge, whole labels or complete `+N`
- **AND** labels and the source badge yield in that order when the name and controls need that
  space, with the source label retained in the title's accessible description and Change
- **AND** labels remain available through Change and the external Labels filter
- **WHEN** more space becomes available after the name and controls
- **THEN** its one-row preview returns without selecting another mode or showing progress

#### Scenario: No recorded labels

- **WHEN** a List item has no recorded labels at any width
- **THEN** its name can use all width remaining after activity and applicable actions
- **AND** a source badge still follows the name under the same capacity rule
- **AND** it is not limited to a character budget or followed by an empty label track or gap

#### Scenario: Archived list item

- **WHEN** an archived change is shown in List
- **THEN** its exact archived name opens its existing read-only Change view
- **AND** exact completion remains accessible without visible counts or progress
- **AND** its fitting label preview follows the natural name width and yields before the name
  truncates, at any container width
- **AND** it shows no source badge
- **AND** it has no workflow or session-opening controls
- **AND** it reserves no empty action area
- **AND** with activity absent it reserves no empty activity track or gap, placing the name at
  Compact's matching content inset
