export type Stage = "planning" | "ready" | "progress" | "complete";

export type Artifact = {
  id: string;
  status: "done" | "skipped" | "ready" | "blocked";
  requires: string[];
  outputPath: string;
};

export type ChangeSummary = {
  id: string;
  goal: string | null;
  affectedAreas: string[];
  artifacts: Artifact[];
  applyRequires: string[];
  completedTasks: number;
  totalTasks: number;
  documents?: { artifactId: string; selector: string; label: string }[];
};

export type DerivedChange = ChangeSummary & {
  stage: Stage;
  completedArtifacts: number;
  totalArtifacts: number;
  pendingCondition: boolean;
};

export type ChangeSource = {
  kind: "project" | "worktree" | "checkout";
  label: string;
  directory: string;
};

export type Occurrence<S> = {
  scope: S;
  source: ChangeSource;
  change: DerivedChange;
};

export type MergedChange<S = unknown> = {
  id: string;
  change: DerivedChange;
  source: ChangeSource;
  scope: S;
  occurrences: Occurrence<S>[];
};

export type ListedChange = {
  id: string;
  completedTasks: number;
  totalTasks: number;
};

const stageRank: Record<Stage, number> = {
  planning: 0,
  ready: 1,
  progress: 2,
  complete: 3,
};

const sourceRank: Record<ChangeSource["kind"], number> = {
  worktree: 0,
  project: 1,
  checkout: 2,
};

function taskRatio(completedTasks: number, totalTasks: number): number {
  return totalTasks === 0 ? 0 : completedTasks / totalTasks;
}

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

/** Clone occurrences with the displayed stage; an active ready worktree marks non-complete changes In progress. */
export function promoteDisplayedOccurrences<S>(
  occurrences: readonly Occurrence<S>[],
): Occurrence<S>[] {
  const promote = occurrences.some(
    ({ source, change }) => source.kind === "worktree" && change.stage !== "complete",
  );
  return occurrences.map((occurrence) => ({
    ...occurrence,
    change: {
      ...occurrence.change,
      stage:
        promote && occurrence.change.stage !== "complete" ? "progress" : occurrence.change.stage,
    },
  }));
}

function compareOccurrences<S>(
  left: { occurrence: Occurrence<S>; sourceIndex: number },
  right: { occurrence: Occurrence<S>; sourceIndex: number },
): number {
  const leftChange = left.occurrence.change;
  const rightChange = right.occurrence.change;
  const leftSource = left.occurrence.source;
  const rightSource = right.occurrence.source;
  return (
    stageRank[rightChange.stage] - stageRank[leftChange.stage] ||
    taskRatio(rightChange.completedTasks, rightChange.totalTasks) -
      taskRatio(leftChange.completedTasks, leftChange.totalTasks) ||
    rightChange.completedTasks - leftChange.completedTasks ||
    taskRatio(rightChange.completedArtifacts, rightChange.totalArtifacts) -
      taskRatio(leftChange.completedArtifacts, leftChange.totalArtifacts) ||
    sourceRank[leftSource.kind] - sourceRank[rightSource.kind] ||
    (leftSource.kind === "worktree" && rightSource.kind === "worktree"
      ? compareText(leftSource.label, rightSource.label) ||
        compareText(leftSource.directory, rightSource.directory)
      : 0) ||
    left.sourceIndex - right.sourceIndex
  );
}

/** Merge occurrences by change id. Input order is source order (main first, then worktrees). */
export function mergeOccurrences<S>(occurrences: readonly Occurrence<S>[]): MergedChange<S>[] {
  const groups = new Map<string, { occurrence: Occurrence<S>; sourceIndex: number }[]>();
  occurrences.forEach((occurrence, sourceIndex) => {
    const id = occurrence.change.id;
    let entries = groups.get(id);
    if (!entries) {
      entries = [];
      groups.set(id, entries);
    }
    entries.push({ occurrence, sourceIndex });
  });
  const merged: MergedChange<S>[] = [];
  for (const [id, entries] of groups) {
    const displayed = promoteDisplayedOccurrences(entries.map((entry) => entry.occurrence));
    const sorted = displayed
      .map((occurrence, index) => ({ occurrence, sourceIndex: entries[index]!.sourceIndex }))
      .sort(compareOccurrences);
    const winner = sorted[0]!.occurrence;
    merged.push({
      id,
      change: winner.change,
      source: winner.source,
      scope: winner.scope,
      occurrences: sorted.map((entry) => entry.occurrence),
    });
  }
  return merged.sort((left, right) => left.id.localeCompare(right.id));
}

function compareListedChanges(
  left: ListedChange & { sourceIndex: number; index: number },
  right: ListedChange & { sourceIndex: number; index: number },
): number {
  return (
    taskRatio(right.completedTasks, right.totalTasks) -
      taskRatio(left.completedTasks, left.totalTasks) ||
    right.completedTasks - left.completedTasks ||
    left.sourceIndex - right.sourceIndex ||
    left.index - right.index
  );
}

/** Merge listing entries across sources in source order for the pre-summary tally. */
export function mergeListings(listings: readonly (readonly ListedChange[])[]): ListedChange[] {
  const winners = new Map<string, ListedChange & { sourceIndex: number; index: number }>();
  listings.forEach((entries, sourceIndex) => {
    entries.forEach((entry, index) => {
      const candidate = {
        id: entry.id,
        completedTasks: entry.completedTasks,
        totalTasks: entry.totalTasks,
        sourceIndex,
        index,
      };
      const existing = winners.get(entry.id);
      if (!existing || compareListedChanges(candidate, existing) < 0)
        winners.set(entry.id, candidate);
    });
  });
  return [...winners.values()]
    .map(({ id, completedTasks, totalTasks }) => ({ id, completedTasks, totalTasks }))
    .sort((left, right) => left.id.localeCompare(right.id));
}

function requiredArtifactIds(change: ChangeSummary): Set<string> {
  const byId = new Map(change.artifacts.map((artifact) => [artifact.id, artifact]));
  const required = new Set<string>();
  const visit = (id: string): void => {
    if (required.has(id)) return;
    required.add(id);
    byId.get(id)?.requires.forEach(visit);
  };
  change.applyRequires.forEach(visit);
  return required;
}

export function deriveChange(change: ChangeSummary): DerivedChange {
  const required = requiredArtifactIds(change);
  const applicable = change.artifacts.filter((artifact) => required.has(artifact.id));
  const completedArtifacts = applicable.filter(
    (artifact) => artifact.status === "done" || artifact.status === "skipped",
  ).length;
  const pendingCondition = applicable.some(
    (artifact) => artifact.status !== "done" && artifact.status !== "skipped",
  );
  const stage: Stage = pendingCondition
    ? "planning"
    : change.totalTasks === 0 || change.completedTasks === 0
      ? "ready"
      : change.completedTasks === change.totalTasks
        ? "complete"
        : "progress";

  return {
    ...change,
    stage,
    completedArtifacts,
    totalArtifacts: applicable.length,
    pendingCondition,
  };
}

export function isChangeName(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}
