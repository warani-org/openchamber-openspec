import assert from "node:assert/strict";
import test from "node:test";
import { createResources } from "../build/resources.mjs";

const scope = { directory: "/workspace", root: "/workspace/openspec" };
const other = { directory: "/other", root: "/other/openspec" };
function deferred() {
  let resolve;
  const promise = new Promise((finish) => {
    resolve = finish;
  });
  return { promise, resolve };
}

test("selected reads share pending work and remain loaded until explicit refresh", async () => {
  let calls = 0;
  const waiting = deferred();
  const resources = createResources({
    tasks: () => {
      calls++;
      return waiting.promise;
    },
    document: async () => "",
  });
  resources.setContext(scope);
  const first = resources.tasks(scope, "change");
  assert.equal(first.completion, resources.tasks(scope, "change").completion);
  waiting.resolve([{ id: "1", description: "First", done: false }]);
  await first.completion;
  assert.equal(resources.tasks(scope, "change").completion, null);
  assert.equal(calls, 1);
  resources.refresh();
  await resources.tasks(scope, "change").completion;
  assert.equal(calls, 2);
  resources.dispose();
});

test("old generations, removed changes and disposed reads never restore retained data", async () => {
  const waits = [deferred(), deferred(), deferred(), deferred()];
  let count = 0;
  const resources = createResources({
    tasks: async () => [],
    document: () => waits[count++].promise,
  });
  resources.setContext(scope);
  const first = resources.document(scope, "change", "specs", "first.md");
  resources.refresh();
  waits[0].resolve("Old");
  await first.completion;
  const removed = resources.document(scope, "change", "specs", "first.md");
  assert.equal(removed.state.value, null);
  resources.invalidateChange(scope, "change");
  waits[1].resolve("Removed");
  assert.equal((await removed.completion).value, null);
  const replaced = resources.document(scope, "change", "specs", "first.md");
  resources.setContext(other);
  waits[2].resolve("Replaced");
  assert.equal((await replaced.completion).value, null);
  assert.equal(
    resources.document(scope, "change", "specs", "first.md").state.error.message,
    "OpenSpec context changed.",
  );
  const disposed = resources.document(other, "change", "specs", "first.md");
  resources.dispose();
  waits[3].resolve("Disposed");
  assert.equal((await disposed.completion).value, null);
  assert.equal(resources.document(other, "change", "specs", "first.md").state.value, null);
});

test("capacity errors do not evict loaded observations or truncate results", async () => {
  const resources = createResources(
    { tasks: async () => [], document: async (_scope, _change, _artifact, selector) => selector },
    { maxBytes: 12 },
  );
  resources.setContext(scope);
  await resources.document(scope, "change", "specs", "one").completion;
  const tooBig = await resources.document(scope, "change", "specs", "very-long-name").completion;
  assert.match(tooBig.error.message, /Refresh/);
  assert.equal(tooBig.value, null);
  assert.equal(resources.document(scope, "change", "specs", "one").state.value, "one");
  resources.dispose();
});

test("planning identity replacement discards late reads even with identical directory and root", async () => {
  const waiting = deferred();
  let reads = 0;
  const resources = createResources({
    tasks: async () => [],
    document: () => {
      reads++;
      return waiting.promise;
    },
  });
  const before = { ...scope, planning: "before" };
  const after = { ...scope, planning: "after" };
  resources.setContext(before);
  const old = resources.document(before, "change", "proposal", "proposal.md");
  resources.setContext(after);
  waiting.resolve("Old target");
  assert.equal((await old.completion).value, null);
  assert.equal(
    resources.document(before, "change", "proposal", "proposal.md").state.error.message,
    "OpenSpec context changed.",
  );
  await resources.document(after, "change", "proposal", "proposal.md").completion;
  assert.equal(reads, 2);
  resources.dispose();
});

test("multiple source scopes read independently and leave together when the set changes", async () => {
  const calls = [];
  const waiting = deferred();
  const resources = createResources({
    tasks: async (readScope, change) => {
      calls.push(["tasks", readScope.directory, change]);
      return [{ id: "1", description: readScope.directory, done: false }];
    },
    document: async (readScope, change, artifact, selector) => {
      calls.push(["document", readScope.directory, change, selector]);
      if (selector === "held") return waiting.promise;
      return `${readScope.directory}:${selector}`;
    },
  });
  assert.equal(resources.setContext([scope, other]), true);
  assert.equal(resources.setContext([other, scope]), false);
  const first = resources.document(scope, "change", "proposal", "proposal.md");
  const second = resources.document(other, "change", "proposal", "proposal.md");
  assert.deepEqual((await first.completion).value, "/workspace:proposal.md");
  assert.deepEqual((await second.completion).value, "/other:proposal.md");
  assert.equal(resources.document(scope, "change", "proposal", "proposal.md").completion, null);
  assert.equal(resources.document(other, "change", "proposal", "proposal.md").completion, null);
  assert.equal(resources.taskState(scope, "change"), null);
  assert.equal(resources.taskState(other, "change"), null);
  await resources.tasks(other, "change").completion;
  assert.equal(resources.taskState(other, "change").value[0].description, "/other");

  const held = resources.document(scope, "change", "proposal", "held");
  assert.equal(resources.setContext([scope]), true);
  waiting.resolve("late");
  assert.equal((await held.completion).value, null);
  assert.equal(
    resources.document(other, "change", "proposal", "proposal.md").state.error.message,
    "OpenSpec context changed.",
  );
  assert.equal(resources.document(scope, "change", "proposal", "proposal.md").state.value, null);
  resources.dispose();
});

test("multiple source scopes share one retained read budget", async () => {
  const resources = createResources(
    {
      tasks: async () => [],
      document: async (_scope, _change, _artifact, selector) => selector,
    },
    { maxBytes: 16 },
  );
  resources.setContext([scope, other]);
  await resources.document(scope, "change", "specs", "first").completion;
  await resources.document(other, "change", "specs", "second").completion;
  const overflow = await resources.document(other, "change", "specs", "third-document").completion;
  assert.match(overflow.error.message, /Refresh/);
  assert.equal(overflow.value, null);
  assert.equal(resources.document(scope, "change", "specs", "first").state.value, "first");
  assert.equal(resources.document(other, "change", "specs", "second").state.value, "second");
  resources.dispose();
});
