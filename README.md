# OpenSpec for OpenChamber

A GUI for [OpenSpec](https://openspec.dev) in OpenChamber. Pass changes to an agent and follow them
from an idea to implementation.

This repository is a fork of
[jaythomasonprojects/openchamber-openspec](https://github.com/jaythomasonprojects/openchamber-openspec)
that aggregates the Board across the current project checkout and its registered worktrees.

![The fictional Fart Atlas project, with changes grouped by stage and task progress.](docs/images/board-view.jpg)
![A Fart Atlas change with its goal, labels and proposal open.](docs/images/change-view.jpg)

## Get started

Requires:

- OpenChamber 2.7.3 or later
- OpenSpec CLI 2.0 or later
- Node.js 22.20 or later, for the npm install

1. Install OpenSpec on the machine that runs OpenChamber:

   ```sh
   npm install --global @fission-ai/openspec@latest
   ```

2. In OpenChamber's **Settings > Extensions**, add
   `https://github.com/warani-org/openchamber-openspec.git`.
3. Choose **Allow and enable** if you trust the requested permissions:
   - `prompt`: prepare workflows in the current chat.
   - `sessions`: read session activity and start workflow sessions or worktrees.
   - `model`: generate goals and labels with your Small Model.
   - `service` (`exec: openspec`): run the CLI with your full user access.
4. Open **OpenSpec** in the rail or under **Extension pages**.
5. Open the board's **Settings**, choose your **Workflows** and click **Apply**. These apply to
   every project on this OpenChamber server. Core workflows stay selected; add **Verify change** if
   you want a verification step.
6. Without an OpenSpec root, choose **Set up OpenSpec** in the same Settings dialog. For an existing
   project, use **Sync** on the Project page instead.

## Making a change

1. Create a change with **New change**.
2. Choose **Explore** to think it through, or **Propose** to prepare a plan.
3. Follow the change and its linked session activity on the board.
4. Choose **Apply** to implement the plan. Using **New worktree**? Commit the change first. A new
   worktree only gets files already committed on your base branch.
5. Once complete, choose **Verify**, if enabled, to check the implementation against the plan.
6. Choose **Archive** to finish the change.

A workflow button prepares a draft in the current chat for you to send. Its arrow offers **New
chat**; **Apply** also offers **New worktree**.

## The tour

**Board.** Active changes from the current checkout, the registered project's main checkout and its
ready worktrees are merged into one card per change name. Each card shows the most advanced
occurrence with the task or artefact progress of that occurrence and a neutral source badge naming
the main project or the worktree branch that holds it. A change present in a ready worktree is shown
in **In progress** even when no task is checked yet, unless one occurrence is **Complete**; on equal
progress the worktree occurrence is preferred, so its branch is the source and Change and workflow
actions target that worktree. Active cards are grouped into **To do** (Planning and Ready without a
worktree), **In progress** and **Complete**; **Archived** stays a collapsed section listing only the
current checkout's archived changes. Choose Card view, Compact view or List view beside Search, or
through the view menu on narrow panels. Card shows full previews; Compact omits goals and progress
captions; List keeps each change on one line. Card and Compact show one progress bar, following
required planning artefacts first, then tasks.

Desktop defaults to Card, phones to Compact and tablets to List; resizing does not switch views. An
explicit choice stays across projects on this device when the host supports device storage. Search
includes goals omitted from List. The filter beside Search offers label conditions and a
selection-count badge. In narrow lists, labels then the source badge yield before the name
truncates, while More, the primary action and its destination arrow stay available. When those
action controls cannot fit, scroll their strip horizontally. Open Change for complete names and
labels. Collapse sections, or use **Archive all** for completed changes of the current checkout. Use
**Refresh** after agent edits; worktree additions or removals appear on the next Refresh, context
switch or create/delete load.

**Change view.** Read planning documents and tasks of the selected occurrence (the most advanced one
from a card, or the occurrence linked to the session that opened it). Edit **Goal** and **Labels**,
or generate them with your Small Model. Workflow actions, metadata saves and deletion target that
occurrence's checkout. `New change`, Project/Specs, Settings, skills and `Archive all` stay bound to
the current checkout.

**Project page.** Select the caret beside the project name to see project-wide OpenSpec **Config**
and **Specs**. **Sync** runs `openspec update` for the saved workflows and verifies the installed
skills. With no tools or skills configured, update cannot install missing skills: the panel reports
that limitation and keeps the guidance, without initialising the existing root. Apply and Sync
refresh skills without reloading the board; initial setup loads the new board.

Having trouble? [Raise an issue](https://github.com/warani-org/openchamber-openspec/issues).

## Contribute

Use Node 22.20+, npm and OpenSpec. Run `npm ci`, `npx playwright install chromium`, then
`npm run check`. After extension changes, run `npm run build`, update the installation, then
**Disable** and **Enable** it to restart the service. See [AGENTS.md](AGENTS.md).

### Branches

Development happens on `change/<name>` branches in dedicated worktrees (`../worktrees/<name>`), then
is archived through OpenSpec and merged into `main`. The upstream `dev` → `staging` → `main` release
fast-forward flow is not used by this fork unless explicitly requested.

### Release features

Maintainers select features in [src/release-features.json](src/release-features.json): true makes
the UI available; false hides it. Board filtering is available; Project authoring and Work Status
remain hidden. These are source-controlled release choices, not runtime preferences or automatic
activation at a target version. The board, linked session activity and read-only Project documents
remain available.

Work Status also requires a manual manifest edit. While `workStatus` is false, omit
`openchamber.contributes.statusSection` from `package.json`. To enable it, restore
`{ "entry": "panel/status.html", "title": "OpenSpec", "height": 160, "requiresProject": true }`; the
unconditional manifest test checks consistency with the flag. Retain the status source, HTML, bundle
and build command while hidden.

Before re-enabling any feature, review its implementation, rebuild with `npm run build`, run its
applicable enabled-feature tests and accept its visible behaviour in the development host. Update
the installation and restart the extension as above. Named disabled-feature test skips do not
establish acceptance of the retained implementation.

To try a build beside the released extension on the same host, use a separate copy of the checkout.
In its `package.json`, change `name` and `openchamber.contributes.panel.id` (and the panel's
`name`), for example to `openchamber-openspec-dev` and `openspec-board-dev`. Then run
`npm run build` and install that copy. The panel reads its id from the manifest, so the copy links
its own sessions and opens its own board.
