# Spec Delta

## MODIFIED Requirements

### Requirement: Label choices come from the loaded Board

Choices SHALL be the unique recorded labels from all successfully loaded merged active cards and
archived changes, independent of Board search and the label condition. The selector's text input
SHALL filter remaining choices case-insensitively without changing Board search. Selected label
text SHALL retain its recorded spelling. Unknown text SHALL NOT create or select a new label.

#### Scenario: Find labels outside the visible matches

- **WHEN** Board search hides a change whose label is `maintenance`
- **THEN** typing `MAIN` in the label selector still offers `maintenance` if it is not selected
- **AND** the Board search text remains unchanged

#### Scenario: No matching label

- **WHEN** the input matches no remaining recorded label
- **THEN** the selector shows No matching labels with no Add option
- **AND** pressing Enter on unknown text does not change the selected labels or metadata

#### Scenario: Merged card labels

- **WHEN** the winning occurrence of a merged card records `media` and a losing occurrence records
  `legacy`
- **THEN** the Label choices offer `media`
- **AND** they do not offer `legacy` from the hidden occurrence
