import type { GuestProject, GuestWorktree, HostClient } from "@openchamber/sdk";
import type { ChangeSource } from "../model.js";

async function ready<T extends { state: "loading" | "ready" | "error" }>(
  read: () => Promise<T>,
  subscribe: (listener: (value: T) => void) => Promise<() => void>,
): Promise<T> {
  const initial = await read();
  if (initial.state === "ready") return initial;
  if (initial.state === "error")
    throw new Error(
      "Host workspace inspection failed. Inspect worktrees and sessions before trying again.",
    );
  let off: (() => void) | undefined;
  let settled = false;
  let timer: ReturnType<typeof setTimeout>;
  try {
    return await new Promise<T>((resolve, reject) => {
      timer = setTimeout(() => {
        settled = true;
        reject(new Error("Host workspace inspection timed out. No creation was requested."));
      }, 20_000);
      void subscribe((value) => {
        if (value.state === "loading") return;
        settled = true;
        if (value.state === "ready") resolve(value);
        else reject(new Error("Host workspace inspection failed."));
      }).then((unsubscribe) => {
        off = unsubscribe;
        if (settled) off();
      }, reject);
    });
  } finally {
    settled = true;
    clearTimeout(timer!);
    off?.();
  }
}

function directoryName(directory: string) {
  const trimmed = directory.replace(/[\\/]+$/, "");
  return trimmed.split(/[\\/]/).filter(Boolean).at(-1) ?? directory;
}

function worktreeLabel(tree: GuestWorktree) {
  return tree.branch || tree.name || directoryName(tree.directory);
}

function fallbackSource(directory: string): ChangeSource {
  return { kind: "checkout", label: directoryName(directory), directory };
}

function listProjectWorktrees(host: HostClient, project: GuestProject) {
  return ready(
    () => host.listWorktrees(project.id),
    (listener) => host.onWorktrees(project.id, listener),
  );
}

export async function resolveChangeSources(
  host: HostClient,
  directory: string,
): Promise<ChangeSource[]> {
  const fallback = () => [fallbackSource(directory)];
  let projects;
  try {
    projects = await ready(
      () => host.listProjects(),
      (listener) => host.onProjects(listener),
    );
  } catch {
    return fallback();
  }
  let owner: GuestProject | undefined;
  let trees: GuestWorktree[] | undefined;
  const direct = projects.projects.filter((project) => project.directory === directory);
  if (direct.length > 1) return fallback();
  if (direct.length === 1) owner = direct[0];
  else {
    let mapped: { project: GuestProject; worktrees: GuestWorktree[] }[];
    try {
      mapped = await Promise.all(
        projects.projects.map(async (project) => ({
          project,
          worktrees: (await listProjectWorktrees(host, project)).worktrees,
        })),
      );
    } catch {
      return fallback();
    }
    const matches = mapped.filter(({ worktrees }) =>
      worktrees.some((tree) => tree.directory === directory),
    );
    if (matches.length !== 1) return fallback();
    owner = matches[0].project;
    trees = matches[0].worktrees;
  }
  if (!owner) return fallback();
  if (!trees) {
    try {
      trees = (await listProjectWorktrees(host, owner)).worktrees;
    } catch {
      if (owner.directory === directory)
        return [
          {
            kind: "project",
            label: owner.name || directoryName(owner.directory),
            directory,
          },
        ];
      return fallback();
    }
  }
  const sources: ChangeSource[] = [];
  const seen = new Set<string>();
  const add = (source: ChangeSource) => {
    if (seen.has(source.directory)) return;
    seen.add(source.directory);
    sources.push(source);
  };
  add({
    kind: "project",
    label: owner.name || directoryName(owner.directory),
    directory: owner.directory,
  });
  const readyTrees = trees
    .filter((tree) => tree.status === "ready")
    .map((tree): ChangeSource => ({
      kind: "worktree",
      label: worktreeLabel(tree),
      directory: tree.directory,
    }))
    .sort(
      (left, right) =>
        (left.label < right.label ? -1 : left.label > right.label ? 1 : 0) ||
        (left.directory < right.directory ? -1 : left.directory > right.directory ? 1 : 0),
    );
  for (const source of readyTrees) add(source);
  if (!seen.has(directory)) {
    const record = trees.find((tree) => tree.directory === directory);
    add({
      kind: record?.status === "ready" ? "worktree" : "checkout",
      label: record ? worktreeLabel(record) : directoryName(directory),
      directory,
    });
  }
  return sources.length ? sources : fallback();
}

export async function inspectChatDestination(host: HostClient, directory: string) {
  const projects = await ready(
    () => host.listProjects(),
    (listener) => host.onProjects(listener),
  );
  const owners = projects.projects.filter((project) => project.directory === directory);
  if (!owners.length) {
    const mappings = await Promise.all(
      projects.projects.map(async (project) => ({
        project,
        trees: await ready(
          () => host.listWorktrees(project.id),
          (listener) => host.onWorktrees(project.id, listener),
        ),
      })),
    );
    owners.push(
      ...mappings
        .filter(({ trees }) => trees.worktrees.some((tree) => tree.directory === directory))
        .map(({ project }) => project),
    );
  }
  if (owners.length !== 1)
    throw new Error(
      "Cannot identify the originating registered project. No worktree was requested.",
    );
  return owners[0]!;
}

export async function inspectWorktreeDestination(
  host: HostClient,
  directory: string,
  name: string,
) {
  const project = await inspectChatDestination(host, directory);
  const [trees, sessions] = await Promise.all([
    ready(
      () => host.listWorktrees(project.id),
      (listener) => host.onWorktrees(project.id, listener),
    ),
    ready(
      () => host.listSessions(project.id),
      (listener) => host.onSessions(project.id, listener),
    ),
  ]);
  if (sessions.coverage.some((item) => item.state !== "ready"))
    throw new Error("Session inspection is incomplete. Inspect the project before trying again.");
  const collision = trees.worktrees.find((tree) => tree.name === name || tree.branch === name);
  const session = sessions.sessions.find(
    (session) => session.worktree?.name === name || session.worktree?.branch === name,
  );
  if (collision || session)
    throw new Error(
      `Worktree or session for ${name} already exists${collision ? ` at ${collision.directory}` : ` (session ${session!.id})`}. Inspect it instead of creating another worktree.`,
    );
  return project;
}
