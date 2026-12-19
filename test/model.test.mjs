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
  const planning = occurrence("example", worktreeA, "planning-scope", {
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
  const higherRatio = occurrence("ratio", worktreeA, "higher", {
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
  const moreCompleted = occurrence("completed", worktreeA, "more", {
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
  const higherArtifacts = occurrence("artifacts", worktreeA, "higher-artifacts", {
    stage: "progress",
    completedTasks: 1,
    totalTasks: 2,
    completedArtifacts: 1,
    totalArtifacts: 2,
  });
  assert.equal(mergeOccurrences([lowerArtifacts, higherArtifacts])[0].scope, "higher-artifacts");
});

test("mergeOccurrences breaks ties by source order and merges duplicate names once", () => {
  const identical = { stage: "progress", completedTasks: 2, totalTasks: 4 };
  const merged = mergeOccurrences([
    occurrence("same-name", mainSource, "main", { ...identical, goal: "Main goal" }),
    occurrence("same-name", worktreeA, "tree-a", { ...identical, goal: "Tree goal" }),
    occurrence("same-name", worktreeB, "tree-b", { ...identical, goal: "Other tree goal" }),
    occurrence("same-name", checkoutSource, "checkout", { ...identical, goal: "Checkout goal" }),
  ]);
  assert.equal(merged.length, 1);
  const [entry] = merged;
  assert.equal(entry.id, "same-name");
  assert.equal(entry.scope, "main");
  assert.equal(entry.source, mainSource);
  assert.equal(entry.change.goal, "Main goal");
  assert.deepEqual(
    entry.occurrences.map((item) => item.scope),
    ["main", "tree-a", "tree-b", "checkout"],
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
