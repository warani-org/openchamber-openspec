# OpenChamber – OpenSpec extension (fork Warani)

Fork of `jaythomasonprojects/openchamber-openspec` with an aggregated Board for the current project
and its registered worktrees.

## OpenSpec (obligatoire)

**Tout changement du code doit passer par le workflow OpenSpec.**

Pas de modification directe du code sans une change OpenSpec au préalable.

Les étapes utilisent les skills OpenSpec : `openspec-explore`, `openspec-propose`, `openspec-apply-change`, `openspec-archive-change`.

### Fichiers d'une change

```
openspec/changes/<name>/
├── .openspec.yaml
├── proposal.md      # Why and What
├── design.md        # How (architecture)
├── tasks.md         # Checklist d'implémentation
└── specs/           # Spécifications (behavior contract)
```

### Validation

```
openspec validate <name>
```

## Workflow agentique

**La spécification est l'autorité.** Le thread principal orchestre et décide dans le cadre des specs ; les sous-agents exécutent.

### Pipeline

**Étape**	**Responsable**	**Sortie / vérification**
1. Explore	Thread principal + utilisateur	Approche validée
2. Propose	Thread principal	Change complète + `openspec validate <name>` OK
3. Apply	Sous-agent	Code + tests dans son worktree/branch
4. Checks locaux	Sous-agent	`npm run check` OK (lint, format, typecheck, tests, build)
5. Ponytail review	Sous-agent vierge	Retours Must/Should/Nice
6. Fix retours review	Sous-agent d'implémentation original (même session)	Must/Should fix = 0 ; Nice to have → issue GitHub
7. Contrôle CI + fix CI	Sous-agent	CI verte
8. Archive	Thread principal	`tasks.md` coché, `openspec archive <name>` (specs mises à jour), commité
9. Merge	Thread principal	Definition of Done OK → merge dans `main`
10. Cleanup	Thread principal	worktree et branche supprimés

**L'archivage (`openspec archive <name>`) est fait avant le merge dans `main`** : la change archivée et les specs mises à jour sont ainsi incluses dans le merge.

### Délégation par défaut

**Toute modification de code est déléguée à un sous-agent**, même pour une petite tâche : le thread principal ne modifie jamais directement `src/`, `panel/`, `test/`, `scripts/`, les Dockerfiles ou la CI.

- Créer une change OpenSpec même pour une petite tâche, puis déléguer l'apply.
- Découper le travail par périmètre disjoint (ex. modèle / panel / tests / docs) et lancer un sous-agent par périmètre en parallèle quand c'est utile.
- Un sous-agent par unité de travail : une change OpenSpec, un bloc de findings de review, un module dans une correction transverse.
- Le thread principal garde : planification, briefs, vérification des diffs et des tests, archivage, merge et cleanup.
- Les artefacts OpenSpec et la documentation (`AGENTS.md`, `README.md`) restent édités par le thread principal.

### Modèle de brief de sous-agent

```
Contexte : dépôt, branche/worktree, état existant.
Objectif : ce qui doit être fait et résultat attendu.
Périmètre : fichiers/dossiers autorisés, fichiers interdits.
Contraintes : règles AGENTS.md, conventions, éléments à ne pas toucher.
Vérification : commandes exactes à exécuter (tests, npm run check, build, fmt).
Livraison : commit/push sur la branche ou ne pas commit/push ; résultat attendu dans la réponse.
```

### Autonomie

- **La spec couvre la décision** → le thread principal décide et exécute seul (y compris merge, architecture, décisions irréversibles).
- **La spec est muette ou ambiguë** → poser la question à l'utilisateur (une question à la fois, outil question), puis reporter la décision dans `design.md` / `specs/`.
- **Ne rien présumer.**

### Interdits

- Merger avec une CI rouge ou une review non traitée
- Modifier du code hors d'une change OpenSpec
- Modifier du code directement dans le thread principal (toute modification de code est déléguée à un sous-agent)
- Force push

### Definition of Done

Une change est prête à être mergée quand :

- `openspec validate <name>` passe
- `npm run check` passe : lint, `format:check`, typecheck, tests complets et build
- Chaque nouveau scénario de spec est couvert par un test unitaire ou d'intégration (seams existants : `test/model.test.mjs`, `test/resources.test.mjs`, `test/contracts.test.mjs`, `test/service.test.mjs`, `test/panel.test.mjs`, `test/integration.test.mjs`)
- Chaque parcours utilisateur ajouté/modifié est couvert par les tests navigateur Playwright de `test/panel.test.mjs` / `test/integration.test.mjs`
- Les bundles suivis `panel/main.js`, `panel/status.js` et `service/main.js` sont reconstruits (`npm run build`) et commités
- Code formaté (`prettier`, `gofmt` n'est pas applicable ici)
- Ponytail review passée, Must fix / Should fix traités, Nice to have tracés en issue GitHub
- CI verte sur la branche
- `tasks.md` coché et change archivée (`openspec archive <name>`) — **avant le merge**

La couverture ≥ 90 % reste l'objectif de qualité ; ce fork n'a pas encore de commande de couverture dédiée (aucun `test:coverage` dans `package.json`) : le signaler explicitement dans le rapport de vérification tant qu'un change dédié ne l'a pas ajoutée.

Après le merge : supprimer le worktree et la branche (voir Nettoyage des worktrees).

## Branches et worktrees

**Chaque change est faite dans sa propre branch et son propre worktree par un sous-agent.**

Cela permet de paralléliser le travail et d'éviter les conflits.

1. **Créer la branch** depuis `main` : `git checkout -b change/<name>`
2. **Créer le worktree** : `git worktree add ../worktrees/<name> change/<name>`
3. **Lier les dépendances** : `python3 scripts/setup_worktree.py` (ou `uv run --no-project scripts/setup_worktree.py`) dans le worktree
4. **Travailler dans le worktree** : `cd /home/lpu/workspace/worktrees/<name>`
5. **Commit et push** : le sous-agent commit dans sa branch et la pousse (`git push -u origin change/<name>`)

### Nettoyage des worktrees

Après le merge dans `main`, le worktree doit être supprimé :

```
git checkout main
git worktree remove ../worktrees/<name>
git branch -d change/<name>
git push origin --delete change/<name>   # optionnel
```

**Pourquoi ?**

- Évite d'accumuler des worktrees inutiles
- Garde le repository propre
- Évite les conflits de ports entre les worktrees

### Conventions git

- **Commits** : conventionnels (`feat:`, `fix:`, `test:`, `docs:`, `chore:`)
- **Branches** : `change/<name>`
- **Branche principale** : `main` (le fork n'utilise pas `master`)
- **Remotes** : `origin` = `https://github.com/warani-org/openchamber-openspec.git`, `upstream` = `https://github.com/jaythomasonprojects/openchamber-openspec.git`

## Setup and verification

- Use Node 22.20+, npm, and `openspec` on `PATH`. After `npm ci`, install test Chromium with
  `npx playwright install chromium`.
- `npm run check` runs lint → format:check → typecheck → test → build. Lint and typecheck exclude
  the JavaScript tests and Python worktree helper. `npm run format` does not include this file.
- Focused tests read generated bundles: run `npm run build:panel` before
  `node --test test/panel.test.mjs`, `npm run build:service` before
  `node --test test/service.test.mjs`, or `npm run build` before integration or harness tests.
- Work Status panel tests also need `npm run build:status`. `panel/status.js` is a tracked
  installable bundle alongside `panel/main.js` and `service/main.js`.
- With linked `node_modules`, rebuild canonical bundles with
  `npm run build:panel -- --preserve-symlinks` (likewise `build:status` and `build:service`) to
  avoid dependency-path churn in the tracked bundles.
- Contracts and document tests bundle their own source: `node --test test/contracts.test.mjs` or
  `node --test test/document.test.mjs`. Document tests still require Chromium.
- Filter with `node --test --test-name-pattern='pattern' test/panel.test.mjs`, after building the
  required bundle. Do not pass test flags through `npm test`, which chains builds and the test
  runner.
- Set `OPENSPEC_TEST_BROWSER` to `chromium`, `firefox` or `webkit` for the existing panel,
  integration and document suites. Install their browsers with
  `npx playwright install chromium firefox webkit`; Linux may also need Playwright's system
  dependencies. Keep the default Chromium run in `npm run check`.
- WebKit Docker: use a checkout copy in
  `mcr.microsoft.com/playwright:v<locked-playwright-version>-noble`, isolate `HOME`, install
  dependencies/OpenSpec with network access, build, then run the test container with
  `--network none` and `OPENSPEC_TEST_BROWSER=webkit`. Fixtures need only loopback; connected CLI
  telemetry can stall the metadata integration cases. Set
  `GSETTINGS_SCHEMA_DIR=/usr/share/glib-2.0/schemas`: fixture home isolation redirects
  `XDG_DATA_DIRS`, but WebKit still needs the image's GLib schemas. Keep CLI home isolation intact.
- Pure model test: `npm run build:model:test && node --test test/model.test.mjs`. Resource test:
  `npm run build:resources:test && node --test test/resources.test.mjs`.
- Browser tests use a fake SDK host for deterministic races. Service and integration tests also
  invoke the real CLI against disposable OpenSpec roots, not an installed extension or live project.
  Both run the real CLI under a disposable home (`isolateHome()` in `test/helpers/openspec.mjs`),
  because OpenSpec init and update otherwise register projects and rewrite `~/.agents/skills`. Any
  new test file that runs the real CLI calls it too. For automated local investigation and
  verification, give every ad hoc OpenSpec command disposable `HOME`, `USERPROFILE` and `XDG_*`
  directories. Even version, list, status and validation queries can write telemetry settings.
- For release CLI-floor checks, use those disposable home variables and install
  `@fission-ai/openspec@2.0.0` with
  `npm install --global --prefix <disposable-prefix> --no-audit --no-fund @fission-ai/openspec@2.0.0`.
  Put that prefix's executable directory first on `PATH` (`bin` on Unix, the prefix on Windows) and
  confirm `openspec version --json` reports 2.0.0 and a global npm install. After `npm run build`,
  run
  `OPENSPEC_TEST_INSTALL=npm node --test test/service.test.mjs test/integration.test.mjs test/harness.test.mjs`
  (set the environment variable separately in PowerShell).
- Theme tests check applied root tokens and visible views, then reveal retained views before
  checking their computed colours. WebKit can retain stale computed styles while a view is hidden.
- Panel tests that change the viewport wait for the panel frame's own `resize` at each size before
  measuring or opening menus, with the listener registered before the first change. Native macOS can
  deliver it after `setViewportSize` returns, and SDK menus close on window resize. The event
  synchronises the frame's dimensions and resize handling only, not touch media or coarse styling.
- `.github/workflows/verify.yml` defines the CI suite, versions and installation checks. Inspect
  failures with `gh run view <run-id> --log-failed` and verify fixes before merging into `main`.
- **Setup: worktree** runs `python3 scripts/setup_worktree.py` (or
  `uv run --no-project scripts/setup_worktree.py`, Python 3.12+) and links only `node_modules` from
  the main checkout. Installs affect every linked worktree; use separate dependencies when branches
  differ.
- Commit `openspec/` so worktrees pick up planning through Git. **New worktree** uses the host's
  default base, so commit the change on that base branch first.
- To share uncommitted planning, use the project's setup hook to link each worktree's `openspec/` to
  the main checkout's. The board follows the link but does not create or repair it.

## Runtime boundaries

- `src/panel.ts` applies the SDK theme before showing the panel. `src/panel/client.ts` uses the SDK
  service bridge, never direct CLI execution or browser HTTP. `src/panel/controller.ts` owns
  context, selection, read scheduling, and workflow actions; `src/panel/resources.ts` retains reads
  scoped by directory/root/planning target/change. The Board aggregates the current checkout, the
  registered project's main checkout and its ready registered worktrees, merging occurrences by
  change name (`src/model.ts`); a non-complete change with an occurrence in a ready worktree
  displays `In progress` and prefers that worktree on equal progress. Detail, workflows and delete
  target the selected occurrence while `New change`, Project/Specs, Settings, skills, Archived
  listing and `Archive all` stay on the current checkout.
- Current-chat workflow actions prepare unsent drafts. **Run in new worktree** and confirmed
  **archive all** create sessions and submit their prompts through the SDK.
- Views own mounted DOM and SDK UI handles. Dispose their handles; theme changes and ordinary
  refreshes must not replace the search or detail shells and lose focus, caret, or scroll position.
- `src/contracts.ts` validates the private protocol; `src/model.ts` derives stages and merges
  occurrences. `src/service.ts` starts the host-managed service. `src/service/http.ts` owns
  authentication and request bounds; `src/service/openspec.ts` owns scoped CLI translation and safe
  paths; `src/service/cli.ts` runs processes.
- The extension manifest is `package.json`'s `openchamber` field. `service/package.json` only keeps
  the generated service CommonJS inside this ESM repository.
- `panel/main.js` and `service/main.js` are tracked, generated installable bundles. Rebuild both
  after private-protocol changes; installation does not build them. `npm run clean` removes these
  bundles, not the ignored `build/` test outputs.

## Behaviour constraints

- Load the board only on initial/context loads, explicit Refresh, and after the panel's own create
  or delete. Apply, Sync and setup re-read skills and discard Project's dry-run check without
  reloading the listing (initial setup still loads the new board). Do not add polling, visibility
  revalidation, TTL, or board-wide document prefetch.
- Retained reads do not authorise writes or recovery. Reconcile uncertain writes with a fresh
  listing in the original context; do not retry the mutation automatically.
- Deletion checks the active parent and target after its final CLI context check. These checks and
  removal are not atomic; do not claim protection against every filesystem race.

## Development host

- Keep the Dockerfile's OpenChamber pin matched to the extension SDK version. This is a matched
  version check, not evidence that earlier host versions support the extension.
- From `dev-host/`, run `mkdir -p workspace` and
  `export DEV_HOST_UID=$(id -u) DEV_HOST_GID=$(id -g)` so the container can write the workspace,
  then `docker compose up --build -d`. The default host is `http://127.0.0.1:57124`, isolated from
  the installed host with its own config and data volumes. Create disposable projects under
  `dev-host/workspace/` (mounted at `/workspace`); the checkout is mounted read-only at
  `/extension`.
- In **Settings > Extensions**, install the local folder `/extension`. Rebuild the checkout's
  bundles before updating/reinstalling the extension; Docker does not build them.
- After changing the Dockerfile or its pinned versions, run `docker compose up --build -d`.
- For local credentials or private phone access, follow `dev-host/README.md`. Collect secrets
  through the secret tool; keep `dev-host/.env` user-readable only. Never print expanded Compose
  configuration or container environments. Keep Docker loopback-only for Tailscale Serve and
  preserve existing routes.
- For direct LAN publication, use the LAN overlay. Obtain `DEV_HOST_UI_PASSWORD` from the user
  through the secret tool, then run
  `docker compose -f compose.yaml -f compose.lan.yaml up --build -d` with it in the environment.
  Sign in at `http://<host-LAN-address>:57124`. The overlay replaces the loopback port and unsafe
  bind override, and refuses to start without a non-empty password. LAN mode uses plain HTTP; use it
  only on a trusted network.
- Stop with `docker compose down` (use both `-f` flags in LAN mode). Config and data survive;
  `down -v` removes this host's volumes when the disposable checks are finished.

## Live-host checks

- Use the loopback-only **Development host** for local live checks, including Small Model
  generation. It is passwordless unless local credentials configure sign-in. Treat external-device
  acceptance separately.
- Update/reinstall the extension to pick up checkout changes, then **Disable** and **Enable** it in
  **Settings > Extensions**; confirm **Enabled**. Reloading the iframe does not restart the service.
- The OpenChamber browser tool cannot inspect the extension iframe. Use Playwright in its own
  browser against the running host, for example `uv run --with playwright python <script>`.
- Observe the existing SDK stream passively during inspection. A second `connectHost()` in the same
  iframe reuses request/subscription IDs and can disrupt the panel's live session updates.
- Coarse-pointer host resizes can reload the page at its mobile boundary. Await native navigation
  and reopen OpenSpec through the mobile Workspace panel. After Appearance changes, recheck panel
  visibility and actual iframe font size; mobile typography can differ from desktop.
- Ask the user before a check creates real sessions or worktrees.
- Before an activity-check prompt, verify a fresh SDK session snapshot contains the intended
  session's exact change item: directory, root, planning, change and active collection. Stop before
  Send if it does not match.
- For composer-based linkage, retain the reference URL in submitted text; a visible chip alone is
  not persisted-linkage proof. An independently authorised public `host.sessionLink` can link the
  current existing session without a prompt. Verify the current session before that call and read
  back the item before Send. Contract: `node_modules/@openchamber/sdk/API.md`, Actions.

## Releasing

- The fork's mainline is `main`; changes land there only after archive and green checks.
- Ask before tagging, pushing a tag or creating a GitHub Release. Upstream uses `dev` → `staging` →
  `main` fast-forward releases; the fork does not follow those upstream branches unless asked.
- When a release is approved, use locked dependencies and run the upstream Verify workflow checks
  (`.github/workflows/verify.yml`) on the exact commit, rebuild tracked bundles, update the version
  with `npm version <approved-version> --no-git-tag-version`, commit version files and bundles, and
  create the annotated tag only after the final commit passes.
