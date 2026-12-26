import assert from "node:assert/strict";
import test from "node:test";
import { deriveChange, mergeListings, mergeOccurrences } from "../build/model.mjs";

test("stage derivation keeps empty task sets ready and includes skipped custom dependencies", () => {
  const base = {
    id: "example",
    goal: null,
    artifacts: [
      { id: "proposal", status: "skipped", requires: [], outputPath: "proposal.md" },
      { id: "tasks", status: "done", requires: ["proposal"], outputPath: "tasks.md" },
    ],
    applyRequires: ["tasks"],
  };
  assert.equal(deriveChange({ ...base, completedTasks: 0, totalTasks: 0 }).stage, "ready");
  assert.equal(deriveChange({ ...base, completedTasks: 1, totalTasks: 2 }).stage, "progress");
  assert.equal(deriveChange({ ...base, completedTasks: 2, totalTasks: 2 }).stage, "complete");
  assert.equal(deriveChange({ ...base, completedTasks: 2, totalTasks: 2 }).completedArtifacts, 2);
  assert.equal(
    deriveChange({
      ...base,
      artifacts: [{ ...base.artifacts[0], status: "ready" }, base.artifacts[1]],
      completedTasks: 2,
      totalTasks: 2,
    }).stage,
    "planning",
  );
});

const mainSource = { kind: "project", label: "Main", directory: "/main" };
const worktreeA = { kind: "worktree", label: "change/a", directory: "/tree-a" };
const worktreeAFirstDirectory = { kind: "worktree", label: "change/a", directory: "/tree-0" };
const worktreeB = { kind: "worktree", label: "change/b", directory: "/tree-b" };
const checkoutSource = { kind: "checkout", label: "other", directory: "/other" };

function change(id, patch = {}) {
  return {
    id,
    goal: null,
    affectedAreas: [],
    artifacts: [],
    applyRequires: [],
    documents: [],
    completedTasks: 0,
    totalTasks: 0,
    stage: "ready",
    completedArtifacts: 0,
    totalArtifacts: 0,
    pendingCondition: false,
    ...patch,
  };
}

function occurrence(id, source, scope, patch) {
  return { scope, source, change: change(id, patch) };
}

test("mergeOccurrences ranks stage before tasks, then task ratio, completed tasks and artefact ratio", () => {
  const ready = occurrence("example", mainSource, "ready-scope", {
    stage: "ready",
    completedTasks: 0,
    totalTasks: 10,
  });
  const planning = occurrence("example", checkoutSource, "planning-scope", {
    stage: "planning",
    completedTasks: 9,
    totalTasks: 10,
  });
  const [stageWinner] = mergeOccurrences([planning, ready]);
  assert.equal(stageWinner.scope, "ready-scope");
  assert.equal(stageWinner.change.stage, "ready");
  assert.equal(stageWinner.source, mainSource);

  const lowerRatio = occurrence("ratio", mainSource, "lower", {
    stage: "progress",
    completedTasks: 3,
    totalTasks: 6,
  });
  const higherRatio = occurrence("ratio", checkoutSource, "higher", {
    stage: "progress",
    completedTasks: 4,
    totalTasks: 6,
  });
  assert.equal(mergeOccurrences([lowerRatio, higherRatio])[0].scope, "higher");

  const fewerCompleted = occurrence("completed", mainSource, "fewer", {
    stage: "progress",
    completedTasks: 1,
    totalTasks: 4,
  });
  const moreCompleted = occurrence("completed", checkoutSource, "more", {
    stage: "progress",
    completedTasks: 2,
    totalTasks: 8,
  });
  assert.equal(mergeOccurrences([fewerCompleted, moreCompleted])[0].scope, "more");

  const lowerArtifacts = occurrence("artifacts", mainSource, "lower-artifacts", {
    stage: "progress",
    completedTasks: 1,
    totalTasks: 2,
    completedArtifacts: 2,
    totalArtifacts: 8,
  });
  const higherArtifacts = occurrence("artifacts", checkoutSource, "higher-artifacts", {
    stage: "progress",
    completedTasks: 1,
    totalTasks: 2,
    completedArtifacts: 1,
    totalArtifacts: 2,
  });
  assert.equal(mergeOccurrences([lowerArtifacts, higherArtifacts])[0].scope, "higher-artifacts");
});

test("mergeOccurrences promotes non-complete changes with a ready worktree occurrence to In progress", () => {
  const mainReady = occurrence("episode-storyboard-drafts", mainSource, "main", {
    stage: "ready",
    completedTasks: 0,
    totalTasks: 15,
    completedArtifacts: 3,
    totalArtifacts: 3,
  });
  const treeReady = occurrence("episode-storyboard-drafts", worktreeA, "tree", {
    stage: "ready",
    completedTasks: 0,
    totalTasks: 15,
    completedArtifacts: 3,
    totalArtifacts: 3,
  });
  const [winner] = mergeOccurrences([mainReady, treeReady]);
  assert.equal(winner.scope, "tree");
  assert.equal(winner.source, worktreeA);
  assert.equal(winner.change.stage, "progress");
  assert.equal(winner.change.completedTasks, 0);
  assert.equal(winner.change.totalTasks, 15);
  assert.deepEqual(
    winner.occurrences.map((item) => [item.scope, item.change.stage]),
    [
      ["tree", "progress"],
      ["main", "progress"],
    ],
  );
  assert.equal(mainReady.change.stage, "ready");
  assert.equal(treeReady.change.stage, "ready");
  assert.notEqual(winner.change, treeReady.change);
  assert.notEqual(winner.occurrences[0].change, treeReady.change);
  assert.notEqual(winner.occurrences[1].change, mainReady.change);

  const mainPlanning = occurrence("planning-tree", mainSource, "planning-main", {
    stage: "planning",
    completedTasks: 0,
    totalTasks: 15,
    pendingCondition: true,
  });
  const treePlanning = occurrence("planning-tree", worktreeA, "planning-tree", {
    stage: "planning",
    completedTasks: 0,
    totalTasks: 15,
    pendingCondition: true,
  });
  const [planningWinner] = mergeOccurrences([mainPlanning, treePlanning]);
  assert.equal(planningWinner.scope, "planning-tree");
  assert.equal(planningWinner.change.stage, "progress");
  assert.equal(planningWinner.change.pendingCondition, true);
  assert.ok(planningWinner.occurrences.every((item) => item.change.stage === "progress"));

  const mainPartial = occurrence("partial", mainSource, "partial-main", {
    stage: "ready",
    completedTasks: 0,
    totalTasks: 15,
  });
  const treePartial = occurrence("partial", worktreeA, "partial-tree", {
    stage: "progress",
    completedTasks: 4,
    totalTasks: 15,
  });
  const [partialWinner] = mergeOccurrences([mainPartial, treePartial]);
  assert.equal(partialWinner.scope, "partial-tree");
  assert.equal(partialWinner.change.stage, "progress");
  assert.equal(partialWinner.change.completedTasks, 4);
});

test("mergeOccurrences keeps complete worktree changes complete and ranks progress ahead of promotion", () => {
  const completeTree = occurrence("done", worktreeA, "complete-tree", {
    stage: "complete",
    completedTasks: 15,
    totalTasks: 15,
  });
  const mainReady = occurrence("done", mainSource, "complete-main", {
    stage: "ready",
    completedTasks: 0,
    totalTasks: 15,
  });
  const [completeWinner] = mergeOccurrences([mainReady, completeTree]);
  assert.equal(completeWinner.scope, "complete-tree");
  assert.equal(completeWinner.change.stage, "complete");
  assert.equal(
    completeWinner.occurrences.find((item) => item.scope === "complete-tree").change.stage,
    "complete",
  );
  assert.equal(
    completeWinner.occurrences.find((item) => item.scope === "complete-main").change.stage,
    "ready",
  );

  const mainAhead = occurrence("ahead", mainSource, "ahead-main", {
    stage: "progress",
    completedTasks: 5,
    totalTasks: 15,
  });
  const treeBehind = occurrence("ahead", worktreeA, "ahead-tree", {
    stage: "ready",
    completedTasks: 0,
    totalTasks: 15,
  });
  const [aheadWinner] = mergeOccurrences([treeBehind, mainAhead]);
  assert.equal(aheadWinner.scope, "ahead-main");
  assert.equal(aheadWinner.source, mainSource);
  assert.equal(aheadWinner.change.stage, "progress");

  const equalMain = occurrence("equal", mainSource, "equal-main", {
    stage: "progress",
    completedTasks: 3,
    totalTasks: 15,
  });
  const equalTree = occurrence("equal", worktreeA, "equal-tree", {
    stage: "progress",
    completedTasks: 3,
    totalTasks: 15,
  });
  const [equalWinner] = mergeOccurrences([equalMain, equalTree]);
  assert.equal(equalWinner.scope, "equal-tree");
  assert.equal(equalWinner.source, worktreeA);
  assert.equal(equalWinner.change.stage, "progress");
});

test("mergeOccurrences breaks ties by source preference and merges duplicate names once", () => {
  const identical = { stage: "progress", completedTasks: 2, totalTasks: 4 };
  const merged = mergeOccurrences([
    occurrence("same-name", checkoutSource, "checkout", { ...identical, goal: "Checkout goal" }),
    occurrence("same-name", mainSource, "main", { ...identical, goal: "Main goal" }),
    occurrence("same-name", worktreeB, "tree-b", { ...identical, goal: "Other tree goal" }),
    occurrence("same-name", worktreeA, "tree-a", { ...identical, goal: "Tree goal" }),
  ]);
  assert.equal(merged.length, 1);
  const [entry] = merged;
  assert.equal(entry.id, "same-name");
  assert.equal(entry.scope, "tree-a");
  assert.equal(entry.source, worktreeA);
  assert.equal(entry.change.goal, "Tree goal");
  assert.deepEqual(
    entry.occurrences.map((item) => item.scope),
    ["tree-a", "tree-b", "main", "checkout"],
  );

  const directoryTie = mergeOccurrences([
    occurrence("directory-tie", worktreeA, "tree-a", { ...identical, goal: "Later directory" }),
    occurrence("directory-tie", worktreeAFirstDirectory, "tree-0", {
      ...identical,
      goal: "Earlier directory",
    }),
  ]);
  assert.equal(directoryTie[0].scope, "tree-0");
  assert.equal(directoryTie[0].change.goal, "Earlier directory");
  assert.deepEqual(
    directoryTie[0].occurrences.map((item) => item.scope),
    ["tree-0", "tree-a"],
  );

  const before = occurrence("a-first", worktreeB, "b-scope", { stage: "ready" });
  const after = occurrence("z-last", worktreeA, "a-scope", { stage: "planning" });
  const entries = mergeOccurrences([before, after]);
  assert.deepEqual(
    entries.map((item) => item.id),
    ["a-first", "z-last"],
  );
});

test("mergeListings merges task counts once per change name for the pre-summary tally", () => {
  const merged = mergeListings([
    [
      { id: "episode-voices", completedTasks: 0, totalTasks: 16 },
      { id: "ratio", completedTasks: 3, totalTasks: 6 },
      { id: "completed", completedTasks: 1, totalTasks: 4 },
      { id: "tie", completedTasks: 2, totalTasks: 4 },
    ],
    [
      { id: "episode-voices", completedTasks: 16, totalTasks: 16 },
      { id: "ratio", completedTasks: 4, totalTasks: 6 },
      { id: "completed", completedTasks: 2, totalTasks: 8 },
      { id: "tie", completedTasks: 2, totalTasks: 4 },
    ],
  ]);
  assert.deepEqual(merged, [
    { id: "completed", completedTasks: 2, totalTasks: 8 },
    { id: "episode-voices", completedTasks: 16, totalTasks: 16 },
    { id: "ratio", completedTasks: 4, totalTasks: 6 },
    { id: "tie", completedTasks: 2, totalTasks: 4 },
  ]);
  assert.equal(merged.length, 4);
  assert.equal(
    merged.reduce((count, item) => count + item.totalTasks, 0),
    8 + 16 + 6 + 4,
  );
});
