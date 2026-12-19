import {
  mountBadge,
  mountButton,
  mountMenu,
  mountProgress,
  mountSearchField,
} from "@openchamber/sdk/ui";
import type { ChangeSource, DerivedChange } from "../model.js";
import { boardSections, type Workflow } from "./workflow.js";
import { mountPrimaryAction } from "./primary-action.js";
import { mountHelpButton } from "./help-button.js";
import { addButtonIcon } from "./button-icon.js";
import { mountAreaBadges } from "./area-badges.js";
import { mountLayout } from "./layout.js";
import { tooltip } from "./tooltips.js";
import releaseFeatures from "../release-features.json";
import type { CollapseState } from "./collapse.js";
import type { PrimaryIntent } from "./primary-action.js";
import { mountActivity, type Activity } from "./activity.js";
import { mountAlert, mountIconButton, mountRefreshTime } from "./presentation.js";
import { mountLabelFilter, type LabelFilter } from "./label-filter.js";

export type BoardCard = {
  change: DerivedChange;
  source?: ChangeSource;
  stale: boolean;
  unavailable: boolean;
  open: () => void;
  pending?: boolean;
  archived?: boolean;
  activity?: Activity | null;
  openSession?: (id: string) => void;
  action: (intent: PrimaryIntent) => void;
};
export type BoardState = {
  presentation: "board" | "list" | "compact";
  directory: string | null;
  canCreate: boolean;
  canSetup?: boolean;
  canArchive: boolean;
  archivePending: boolean;
  search: string;
  labelFilter: LabelFilter;
  filterContext: string | null;
  listedCount: number;
  completedTasks: number;
  totalTasks: number;
  pendingSummaries: number;
  loading: boolean;
  settled: boolean;
  refreshedAt: number | null;
  cards: BoardCard[];
  collapsed?: CollapseState;
  archived?: BoardCard[];
  archiveError?: string | null;
  available?: ReadonlySet<Workflow> | null;
};

export function mountBoardView(
  root: HTMLElement,
  callbacks: {
    create: () => void;
    archive: () => void;
    retry: () => void;
    search: (value: string) => void;
    filter: (value: LabelFilter) => void;
    help: () => void;
    settings?: () => void;
    collapse?: (section?: string, collapsed?: boolean) => void;
    project?: () => void;
    presentation: (value: BoardState["presentation"]) => void;
  },
) {
  const layout = mountLayout(root, "board-shell");
  const { shell: main, header, content: body } = layout;
  header.classList.add("board-header");
  body.classList.add("board-body");
  const heading = document.createElement("div");
  heading.className = "heading";
  const project = document.createElement("h1");
  const projectName = document.createElement("span");
  const projectRoot = document.createElement("span");
  const projectButton = mountIconButton(projectRoot, "chevron", "Project and specs", () =>
    callbacks.project?.(),
  );
  project.append(projectName, projectRoot);
  const headingActions = document.createElement("div");
  headingActions.className = "heading-actions toolbar-button-group";
  headingActions.setAttribute("role", "group");
  headingActions.setAttribute("aria-label", "Section actions");
  const newChangeRoot = document.createElement("span");
  const newChange = mountButton(newChangeRoot, {
    label: "New change",
    variant: "default",
    size: "sm",
    disabled: true,
    onClick: callbacks.create,
  });
  addButtonIcon(newChangeRoot, "create");
  const archiveRoot = document.createElement("span");
  const archive = mountButton(archiveRoot, {
    label: "Archive all",
    variant: "secondary",
    size: "sm",
    disabled: true,
    onClick: callbacks.archive,
  });
  addButtonIcon(archiveRoot, "archive");
  archiveRoot.querySelector("button")!.setAttribute("aria-label", "Archive all");
  tooltip(archiveRoot.querySelector("button")!, "Archive all");
  const toolbar = document.createElement("div");
  toolbar.className = "toolbar";
  const presentations = document.createElement("span");
  presentations.className = "presentation-choice toolbar-button-group";
  presentations.setAttribute("role", "group");
  presentations.setAttribute("aria-label", "Change presentation");
  const presentationControls = (["board", "compact", "list"] as const).map((value) => {
    const target = document.createElement("span");
    presentations.append(target);
    const label =
      value === "board" ? "Card view" : value === "compact" ? "Compact view" : "List view";
    const handle = mountButton(target, {
      label: "",
      variant: "outline",
      onClick: () => callbacks.presentation(value),
    });
    addButtonIcon(target, value);
    target.querySelector("button")!.setAttribute("aria-label", label);
    tooltip(target.querySelector("button")!, label);
    return { value, handle, button: target.querySelector("button")! };
  });
  const tally = document.createElement("span");
  tally.className = "board-tally";
  const tallyGroup = document.createElement("span");
  tallyGroup.className = "board-tally-group";
  const refreshRoot = document.createElement("span");
  refreshRoot.className = "refresh-control";
  const refresh = mountButton(refreshRoot, {
    label: "",
    variant: "ghost",
    size: "sm",
    onClick: callbacks.retry,
  });
  addButtonIcon(refreshRoot, "refresh");
  refreshRoot.querySelector("button")!.setAttribute("aria-label", "Refresh");
  tooltip(refreshRoot.querySelector("button")!, "Refresh");
  const helpRoot = document.createElement("span");
  const help = mountHelpButton(helpRoot, callbacks.help);
  const settingsRoot = document.createElement("span");
  const settings = mountButton(settingsRoot, {
    label: "",
    variant: "ghost",
    size: "sm",
    onClick: () => callbacks.settings?.(),
  });
  addButtonIcon(settingsRoot, "settings");
  settingsRoot.querySelector("button")!.setAttribute("aria-label", "Settings");
  tooltip(settingsRoot.querySelector("button")!, "Settings");
  const controls = ["Collapse all", "Expand all"].map((label, index) => {
    const target = document.createElement("span");
    const handle = mountButton(target, {
      label: "",
      variant: "outline",
      onClick: () => callbacks.collapse?.(undefined, index === 0),
    });
    addButtonIcon(target, (["collapse", "expand"] as const)[index]!);
    target.querySelector("button")!.setAttribute("aria-label", label);
    tooltip(target.querySelector("button")!, label);
    headingActions.append(target);
    return handle;
  });
  layout.utilities.append(settingsRoot, helpRoot, refreshRoot);
  const refreshTime = mountRefreshTime(layout.utilities);
  layout.actions.append(archiveRoot, newChangeRoot);
  const searchRoot = document.createElement("span");
  searchRoot.className = "board-search";
  let searchValue = "";
  const search = mountSearchField(searchRoot, {
    value: "",
    placeholder: innerWidth <= 640 ? "Search" : "Search changes",
    label: "Search changes",
    onChange: (value) => {
      searchValue = value;
      callbacks.search(value);
    },
  });
  tallyGroup.append(tally);
  heading.append(project, tallyGroup);
  const labelFilterRoot = document.createElement("span");
  labelFilterRoot.className = "board-label-filter";
  const labelFilter = releaseFeatures.boardFiltering
    ? mountLabelFilter(labelFilterRoot, callbacks.filter)
    : null;
  const overflowRoot = document.createElement("span");
  overflowRoot.className = "toolbar-overflow";
  let presentation: BoardState["presentation"] = "board";
  const overflow = mountMenu(overflowRoot, {
    label: "",
    variant: "outline",
    items: [],
    onSelect: (id) => {
      if (!overflowButton.getClientRects().length) return;
      if (id === "board" || id === "list" || id === "compact") callbacks.presentation(id);
      else if (id === "collapse" || id === "expand")
        callbacks.collapse?.(undefined, id === "collapse");
    },
  });
  addButtonIcon(overflowRoot, "more");
  const overflowButton = overflowRoot.querySelector("button")!;
  overflowButton.setAttribute("aria-label", "View and section options");
  tooltip(overflowButton, "View and section options");
  toolbar.append(searchRoot, labelFilterRoot, presentations, headingActions, overflowRoot);
  const notices = document.createElement("div");
  const setupNotice = mountAlert(notices);
  header.append(notices, heading, toolbar);
  const contextNotice = document.createElement("p");
  contextNotice.className = "notice";
  contextNotice.textContent =
    "Select an OpenChamber project or worktree to view its OpenSpec changes.";
  const board = document.createElement("section");
  board.className = "board";
  const sections = boardSections.map((stage) => {
    const section = document.createElement("section");
    section.className = "stage";
    const label = document.createElement("h2");
    const disclosureRoot = document.createElement("span");
    const disclosureHandle = mountButton(disclosureRoot, {
      label: "",
      variant: "ghost",
      size: "sm",
      onClick: () => callbacks.collapse?.(stage.id),
    });
    addButtonIcon(disclosureRoot, "chevron");
    const disclosure = disclosureRoot.querySelector("button")!;
    label.append(disclosureRoot);
    const grid = document.createElement("div");
    grid.className = "card-grid";
    const empty = document.createElement("p");
    empty.className = "empty-stage";
    section.append(label, grid);
    board.append(section);
    return { stage, disclosure, disclosureHandle, grid, empty };
  });
  body.append(contextNotice, board);
  const cards = new Map<
    string,
    {
      node: HTMLElement;
      titleRow: HTMLElement;
      identity: HTMLElement;
      preview: HTMLElement;
      sourceRoot: HTMLElement;
      sourceBadge: ReturnType<typeof mountBadge>;
      sourceLabel: string;
      tooltipText: string;
      areasGroup: HTMLElement;
      title: HTMLButtonElement;
      titleText: HTMLElement;
      taskCount: HTMLElement;
      areas: ReturnType<typeof mountAreaBadges>;
      goal: HTMLElement;
      footer: HTMLElement;
      lower: HTMLElement;
      actionRoot: HTMLElement;
      progressRoot: HTMLElement;
      progress: ReturnType<typeof mountProgress>;
      action: ReturnType<typeof mountPrimaryAction>;
      status: HTMLElement;
      current: BoardCard;
      activity: ReturnType<typeof mountActivity>;
    }
  >();
  let disposed = false;
  let badgeFrame = 0;
  function paintProgress(entry: typeof cards extends Map<string, infer Entry> ? Entry : never) {
    const change = entry.current.change;
    const artifacts =
      change.totalArtifacts > 0 &&
      (change.completedArtifacts < change.totalArtifacts || !change.totalTasks);
    const total = artifacts ? change.totalArtifacts : change.totalTasks;
    const completed = artifacts ? change.completedArtifacts : change.completedTasks;
    const label = total
      ? `${completed} of ${total} ${artifacts ? "artefacts" : "tasks"} complete`
      : undefined;
    entry.progressRoot.hidden = !total;
    entry.progressRoot.dataset.phase = artifacts ? "artifacts" : "tasks";
    entry.progress.update({
      value: total ? Math.round((100 * completed) / total) : 0,
      tone: artifacts ? "primary" : undefined,
      label: presentation === "board" ? label : undefined,
    });
    // Omitting the SDK caption also removes its bar name, so retain metric semantics explicitly.
    const bar = entry.progressRoot.querySelector('[role="progressbar"]')!;
    if (label) bar.setAttribute("aria-label", label);
    else bar.removeAttribute("aria-label");
  }
  let focusedControl: HTMLElement | null = null;
  const rememberFocus = (event: FocusEvent) => {
    const target = event.target instanceof HTMLElement ? event.target : null;
    // The SDK can remove its focused popup before the board receives a resize.
    focusedControl = target && overflowRoot.contains(target) ? overflowButton : target;
  };
  const forgetFocus = (event: FocusEvent) => {
    if (
      event.relatedTarget ||
      (event.target instanceof HTMLElement && event.target.getClientRects().length)
    )
      focusedControl = null;
  };
  const restoreVisibleFocus = (candidate = focusedControl) => {
    if (
      !candidate ||
      !main.contains(candidate) ||
      (candidate.getClientRects().length && !candidate.matches(".session-activity button:disabled"))
    )
      return;
    if (toolbar.contains(candidate)) {
      if (overflowButton.getClientRects().length) overflowButton.focus();
      else presentationControls.find(({ value }) => value === presentation)?.button.focus();
    } else
      candidate.closest(".change-card")?.querySelector<HTMLButtonElement>(".card-main")?.focus();
  };
  function paintTitleDescription(
    entry: typeof cards extends Map<string, infer Entry> ? Entry : never,
  ) {
    const change = entry.current.change;
    const completion = change.totalTasks
      ? `${change.completedTasks} of ${change.totalTasks} tasks complete`
      : "No tasks";
    const source = entry.current.archived ? null : (entry.current.source ?? null);
    let description = completion;
    if (source && entry.sourceRoot.hidden) description += `. Source: ${source.label}`;
    if (!entry.status.hidden) description += `. ${entry.status.textContent}`;
    if (entry.title.getAttribute("aria-description") !== description)
      entry.title.setAttribute("aria-description", description);
    const tip = source && entry.sourceRoot.hidden ? `Source: ${source.label}` : "";
    if (entry.tooltipText !== tip) {
      entry.tooltipText = tip;
      if (tip) tooltip(entry.title, tip);
      else {
        entry.title.removeAttribute("data-tooltip");
        entry.title.removeAttribute("title");
      }
    }
  }
  function reconcileSource(entry: typeof cards extends Map<string, infer Entry> ? Entry : never) {
    const source = entry.current.archived ? null : (entry.current.source ?? null);
    const labelsExist = entry.current.change.affectedAreas.length > 0;
    if (!source) {
      entry.sourceRoot.hidden = true;
    } else {
      if (entry.sourceLabel !== source.label) {
        entry.sourceLabel = source.label;
        entry.sourceBadge.update({ label: source.label, tone: "neutral" });
      }
      if (presentation === "list") {
        entry.preview.hidden = false;
        entry.sourceRoot.hidden = false;
        const width = entry.sourceRoot.getBoundingClientRect().width;
        const available = entry.preview.getBoundingClientRect().width;
        entry.sourceRoot.hidden = available <= 0 || width > available;
      } else entry.sourceRoot.hidden = false;
    }
    if (presentation === "list") {
      const sourceVisible = !!source && !entry.sourceRoot.hidden;
      entry.preview.hidden = !sourceVisible && (source ? true : !labelsExist);
    } else {
      entry.preview.hidden = true;
    }
    paintTitleDescription(entry);
  }
  const reconcileBadges = () => {
    for (const entry of cards.values()) reconcileSource(entry);
  };
  const scheduleBadges = () => {
    if (badgeFrame || disposed) return;
    badgeFrame = requestAnimationFrame(() => {
      badgeFrame = 0;
      if (!disposed) reconcileBadges();
    });
  };
  const typography = new MutationObserver(scheduleBadges);
  typography.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["style", "class"],
  });
  const fontsChanged = () => scheduleBadges();
  void document.fonts.ready.then(fontsChanged);
  document.fonts.addEventListener("loadingdone", fontsChanged);
  const resized = () => {
    for (const entry of cards.values()) {
      paintProgress(entry);
      entry.action.reconcileLayout();
      reconcileSource(entry);
    }
    search.update({
      value: searchValue,
      placeholder: innerWidth <= 640 ? "Search" : "Search changes",
    });
    const menuFocused = overflowButton.getAttribute("aria-expanded") === "true";
    if (menuFocused && overflowButton.getClientRects().length) overflowButton.focus();
    else restoreVisibleFocus(menuFocused ? overflowButton : focusedControl);
  };
  main.addEventListener("focusin", rememberFocus);
  main.addEventListener("focusout", forgetFocus);
  window.addEventListener("resize", resized);
  function cardFor(item: BoardCard) {
    const cardKey = `${item.archived ? "archived:" : "active:"}${item.change.id}`;
    let entry = cards.get(cardKey);
    if (!entry) {
      const node = document.createElement("article");
      node.className = "change-card";
      const title = document.createElement("button");
      title.className = "card-main";
      title.type = "button";
      const titleText = document.createElement("span");
      titleText.className = "card-title-text";
      title.append(titleText);
      const taskCount = document.createElement("span");
      taskCount.className = "list-task-count";
      title.append(taskCount);
      const progressRoot = document.createElement("div");
      progressRoot.className = "card-phase-progress";
      const progress = mountProgress(progressRoot, { value: 0, label: "Task completion" });
      const actionRoot = document.createElement("span");
      actionRoot.className = "card-actions";
      const action = mountPrimaryAction(actionRoot);
      title.addEventListener("click", () => cards.get(cardKey)?.current.open());
      const status = document.createElement("span");
      status.className = "stale-label";
      const sourceRoot = document.createElement("span");
      sourceRoot.className = "source-badge";
      sourceRoot.hidden = true;
      const sourceBadge = mountBadge(sourceRoot, { label: "", tone: "neutral" });
      const titleRow = document.createElement("div");
      titleRow.className = "card-title-row title-name-row";
      titleRow.append(title, sourceRoot);
      const activity = mountActivity(
        titleRow,
        (id) => cards.get(cardKey)?.current.openSession?.(id),
        { passive: !item.archived },
      );
      titleRow.prepend(titleRow.querySelector(".session-activity")!);
      const identity = document.createElement("div");
      identity.className = "list-identity";
      const preview = document.createElement("div");
      preview.className = "list-preview";
      preview.hidden = true;
      node.append(titleRow, identity);
      const goal = document.createElement("p");
      goal.className = "card-goal";
      node.append(goal);
      const lower = document.createElement("div");
      lower.className = "card-lower";
      node.append(lower);
      const areas = mountAreaBadges(lower, { compact: true });
      const areasGroup = lower.querySelector<HTMLElement>(".affected-areas")!;
      const footer = document.createElement("div");
      footer.className = "card-footer";
      footer.append(progressRoot, actionRoot);
      lower.append(footer);
      entry = {
        node,
        titleRow,
        identity,
        preview,
        sourceRoot,
        sourceBadge,
        sourceLabel: "",
        tooltipText: "",
        areasGroup,
        title,
        titleText,
        taskCount,
        areas,
        goal,
        footer,
        lower,
        actionRoot,
        progressRoot,
        progress,
        action,
        status,
        current: item,
        activity,
      };
      cards.set(cardKey, entry);
    }
    entry.current = item;
    if (presentation === "list") {
      if (entry.title.parentElement !== entry.identity) entry.identity.append(entry.title);
      if (entry.preview.parentElement !== entry.identity) entry.identity.append(entry.preview);
      if (entry.sourceRoot.parentElement !== entry.preview) entry.preview.append(entry.sourceRoot);
      if (entry.areasGroup.parentElement !== entry.preview) entry.preview.append(entry.areasGroup);
      entry.preview.hidden =
        !(item.archived ? false : item.source) && !item.change.affectedAreas.length;
    } else {
      if (entry.title.parentElement !== entry.titleRow) entry.titleRow.append(entry.title);
      if (entry.sourceRoot.parentElement !== entry.titleRow)
        entry.titleRow.append(entry.sourceRoot);
      if (entry.areasGroup.parentElement !== entry.lower) entry.lower.prepend(entry.areasGroup);
      entry.preview.hidden = true;
    }
    entry.node.classList.toggle("archived", !!item.archived);
    entry.node.classList.toggle("has-labels", !!item.change.affectedAreas.length);
    entry.activity.update(item.archived ? null : (item.activity ?? null));
    const change = item.change;
    entry.title.setAttribute("aria-label", change.id);
    const completion = change.totalTasks
      ? `${change.completedTasks} of ${change.totalTasks}`
      : "No tasks";
    entry.taskCount.textContent = completion;
    if (entry.titleText.textContent !== change.id) entry.titleText.textContent = change.id;
    entry.areas.update(change.affectedAreas);
    entry.goal.textContent = change.goal ?? "";
    entry.goal.hidden = !change.goal;
    paintProgress(entry);
    if (item.archived) entry.action.dispose();
    else
      entry.action.update({
        id: change.id,
        stage: change.stage,
        disabled: item.unavailable,
        pending: item.pending,
        action: item.action,
        available: currentAvailable,
      });
    entry.actionRoot.hidden = !!item.archived;
    entry.status.hidden = !item.stale && !item.unavailable;
    const statusParent = presentation === "list" ? entry.title : entry.node;
    if (entry.status.parentElement !== statusParent)
      statusParent.insertBefore(entry.status, presentation === "list" ? null : entry.goal);
    entry.footer.hidden = !!item.archived && entry.progressRoot.hidden;
    entry.lower.hidden =
      !!item.archived && !change.affectedAreas.length && entry.progressRoot.hidden;
    if (item.unavailable) entry.status.textContent = `${change.id} is no longer available.`;
    else if (item.stale)
      entry.status.textContent = `${change.id} is stale; latest summary unavailable.`;
    const source = item.archived ? null : (item.source ?? null);
    if (!source) {
      entry.sourceLabel = "";
      entry.sourceRoot.hidden = true;
    } else {
      if (entry.sourceLabel !== source.label) {
        entry.sourceLabel = source.label;
        entry.sourceBadge.update({ label: source.label, tone: "neutral" });
      }
      if (presentation !== "list") entry.sourceRoot.hidden = false;
    }
    paintTitleDescription(entry);
    return entry.node;
  }
  let currentAvailable: ReadonlySet<Workflow> | null = null;
  return {
    get scrollTop() {
      return body.scrollTop;
    },
    set scrollTop(value: number) {
      body.scrollTop = value;
    },
    setVisible(visible: boolean) {
      if (!visible) labelFilter?.close();
      main.hidden = !visible;
    },
    update(state: BoardState) {
      const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      main.dataset.presentation = state.presentation;
      presentation = state.presentation;
      overflow.update({
        items: [
          { id: "board", label: "Card view" },
          { id: "compact", label: "Compact view" },
          { id: "list", label: "List view" },
          { separator: true },
          { id: "collapse", label: "Collapse all" },
          { id: "expand", label: "Expand all" },
        ],
      });
      for (const { value, button } of presentationControls)
        button.setAttribute("aria-pressed", String(value === state.presentation));
      projectName.textContent =
        state.directory?.split("/").filter(Boolean).at(-1) ?? "No project selected";
      projectRoot.hidden = !state.canCreate;
      currentAvailable = state.available ?? null;
      newChange.update({ disabled: !state.canCreate });
      archive.update({ disabled: !state.canArchive, loading: state.archivePending });
      if (searchValue !== state.search) {
        searchValue = state.search;
        search.update({ value: searchValue });
      }
      tally.textContent = `${state.listedCount} changes · ${state.completedTasks} of ${state.totalTasks} tasks complete`;
      refresh.update({ disabled: !state.directory, loading: state.loading });
      refreshTime.update(state.refreshedAt);
      contextNotice.hidden = !!state.directory;
      setupNotice.update(
        state.canSetup
          ? {
              tone: "warning",
              title: "OpenSpec is not set up",
              body: "Open Settings to set up OpenSpec for this project.",
            }
          : null,
      );
      const allCards = [...state.cards, ...(state.archived ?? [])];
      labelFilter?.update(
        state.labelFilter,
        [...new Set(allCards.flatMap(({ change }) => change.affectedAreas))].sort(),
        state.filterContext,
      );
      const ids = new Set(
        allCards.map((item) => `${item.archived ? "archived:" : "active:"}${item.change.id}`),
      );
      for (const [id, entry] of cards) {
        if (ids.has(id)) continue;
        entry.action.dispose();
        entry.progress.dispose();
        entry.areas.dispose();
        entry.sourceBadge.dispose();
        entry.activity.dispose();
        entry.node.remove();
        cards.delete(id);
      }
      const query = state.search.trim().toLocaleLowerCase();
      const filter = state.labelFilter;
      const filtered = Boolean(
        query ||
        (labelFilter &&
          (filter.condition === "empty" ||
            filter.condition === "nonempty" ||
            filter.selected.length)),
      );
      const matches = ({ change }: BoardCard) => {
        if (
          !`${change.id} ${change.goal ?? ""} ${change.affectedAreas.join(" ")}`
            .toLocaleLowerCase()
            .includes(query)
        )
          return false;
        if (!labelFilter) return true;
        if (filter.condition === "empty") return change.affectedAreas.length === 0;
        if (filter.condition === "nonempty") return change.affectedAreas.length > 0;
        if (!filter.selected.length) return true;
        const includes = filter.selected.some((label) => change.affectedAreas.includes(label));
        return filter.condition === "contains" ? includes : !includes;
      };
      for (const entry of cards.values()) {
        if (!matches(entry.current)) entry.node.remove();
      }
      for (const { stage, disclosure, disclosureHandle, grid, empty } of sections) {
        const matching = (
          stage.id === "archived" ? (state.archiveError ? [] : (state.archived ?? [])) : state.cards
        )
          .filter(
            (item) =>
              (stage.id === "archived" || stage.stages.includes(item.change.stage)) &&
              matches(item),
          )
          .sort((a, b) => (a.change.id < b.change.id ? -1 : a.change.id > b.change.id ? 1 : 0));
        disclosureHandle.update({ label: `${stage.label} ${matching.length}` });
        const collapsed = filtered
          ? matching.length === 0
          : (state.collapsed?.[stage.id] ?? stage.id === "archived");
        disclosure.setAttribute("aria-expanded", String(!collapsed));
        grid.hidden = collapsed;
        for (const child of [...grid.children]) {
          if (
            child !== empty &&
            !matching.some(
              (item) =>
                cards.get(`${item.archived ? "archived:" : "active:"}${item.change.id}`)?.node ===
                child,
            )
          )
            child.remove();
        }
        empty.textContent =
          state.loading && !state.settled && state.pendingSummaries
            ? "Loading…"
            : filtered
              ? "No matching changes"
              : "No changes here";
        const archiveError = stage.id === "archived" ? state.archiveError : null;
        if (!matching.length && !archiveError) {
          if (empty.parentElement !== grid) grid.append(empty);
        } else empty.remove();
        matching.forEach((item, index) => {
          const node = cardFor(item);
          const before = grid.children[index] ?? null;
          if (before !== node) grid.insertBefore(node, before);
        });
      }
      if (
        focused?.matches(".card-main") &&
        main.contains(focused) &&
        focused.getClientRects().length &&
        document.activeElement !== focused
      )
        focused.focus({ preventScroll: true });
      restoreVisibleFocus(focused);
      for (const entry of cards.values()) entry.action.reconcileLayout();
      scheduleBadges();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(badgeFrame);
      typography.disconnect();
      document.fonts.removeEventListener("loadingdone", fontsChanged);
      main.removeEventListener("focusin", rememberFocus);
      main.removeEventListener("focusout", forgetFocus);
      window.removeEventListener("resize", resized);
      setupNotice.dispose();
      for (const entry of cards.values()) {
        entry.action.dispose();
        entry.progress.dispose();
        entry.areas.dispose();
        entry.sourceBadge.dispose();
        entry.activity.dispose();
      }
      cards.clear();
      newChange.dispose();
      archive.dispose();
      refresh.dispose();
      help.dispose();
      search.dispose();
      settings.dispose();
      presentationControls.forEach(({ handle }) => handle.dispose());
      controls.forEach((handle) => handle.dispose());
      overflow.dispose();
      labelFilter?.dispose();
      projectButton.dispose();
      sections.forEach((section) => {
        section.disclosureHandle.dispose();
      });
      main.remove();
    },
  };
}
