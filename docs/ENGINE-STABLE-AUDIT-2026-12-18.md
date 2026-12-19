# Engine stable audit — 18 December 2026

Both engines move to their newest stable releases. The release APIs and remote tags were checked on
18 December 2026. Upstream `main` has moved on by 2,800 commits on pi and 63 on Prime; those commits are
unreleased and were not adopted, nor was the Prime `v0.10.9` beta.

## Release identity

| Engine      | Latest stable | Published UTC              | Exact upstream commit                      | Vengeance build      |
| ----------- | ------------- | -------------------------- | ------------------------------------------ | -------------------- |
| pi          | `v1.10.0`     | 11 December 2026, 22:48:19 | `23b38e60d3506a7fefc2b31db65e680f4d7a8350` | `1.10.0+vengeance.1` |
| Prime Agent | `v0.10.8`     | 9 December 2026, 00:25:06  | `821925f705ce9f20ac8a9d5a0ff1ec834d89d01c` | `0.10.8+vengeance.1` |

pi's tag points directly at its commit; Prime's annotated tag `646fb0a6` peels to its commit. Prime's
model catalog moves to `39386892056a676feb7cff071807abb72cbb4e96`, and the helper links the same patched
Prime revision.

Sources: [pi release](https://github.com/earendil-works/pi/releases/tag/v1.10.0) and
[Prime release](https://github.com/PrimeIntellect-ai/prime-agent/releases/tag/v0.10.8).

## pi 1.10.0

1.10.0 is 4,533 commits after 1.5.1. The series goes from 15 patches to 14: `0014` is retired,
`0016` is folded into `0015` and `0017` is new; see the [pi patch guide](../patches/pi/README.md).
1.10.0's pinned catalog has Anthropic's `claude-fable-5-2` with the fields `0014` added, and its
Claude Code identity is already 2.1.322: the retired patch's test and upstream's mid-conversation
effort test pass 18 of 18 on unpatched `v1.10.0`. Unpatched runs show that `0005` and `0008` still fix
40 coding-agent failures, five durable symlink cases and chord's package-boundary test, and upstream
has none of the other patches.

Each conflict keeps the upstream change. `0005` merges four test import lines. `0006`, `0012` and `0015`
follow the API-key map, which now takes a list per provider. `0007` carries upstream's two `/share` crash
fixes ([#12452](https://github.com/earendil-works/pi/pull/12452) and #12025) into its shared
`core/session-sharing.ts`. `0009` sits beside upstream's newly exported `OVERRIDE_KEYS`.

1.10.0 adds a Google AI Ultra sign-in, and `0010` now covers it like the other built-in flows: a
refresh that Google rejects with `invalid_grant` marks the stored credential, so a revoked sign-in no
longer counts as signed in. `unauthorized_client`, which Google also names final, keeps upstream's
"sign in again" message but leaves the credential retryable, as `0010` treats every other code.
Against upstream's file, exactly the two new Google cases of `oauth-refresh-rejection.test.ts` fail.

`node scripts/checks/pi-workspace.mjs check` passed on the first build except its `tsc` step, which fails
five TS2345 errors in upstream ai tests that name `gpt-6.3-astra`, identically on unpatched `v1.10.0`. On
the final series its Biome step stops at an unused suppression in upstream chord's `src/react/hooks.ts`
whenever Biome is spawned from Node, with or without the `0010` change, so the later steps ran directly
and pass with the same five `tsc` errors. 1.10.0's env tests run the `cargo` on PATH, so
`pi-workspace.mjs` now puts the cargo it builds the daemon with there.

The full isolated suite passes scripts (66/66), agent, codemode, evals, mcp, schema (with its nine expected
failures), telemetry and tui. The other workspaces fail only in tests no patch touches:

- ai: 16, the same 16 as unpatched. Five name `gpt-6.3-astra` and eleven test Qwen Token Plan; both need
  catalog data newer than the pinned catalog.
- chord: 96 in 28 files, the same as unpatched: symlink privilege, `D:` paths read as URLs, POSIX file
  modes, file locks, `npm` without `.cmd` and sockets.
- coding-agent: 13, of which 12 also fail unpatched. The progressive session-selector reload failed once
  under load and passed three reruns.
- durable: the memory-proportion test fails in every run on both trees. Its store (557) and workers (42)
  passes run separately and pass.
- env: 2 of 133. The connection-close case fails on both trees; the remote-cancel timeout passed alone twice.

The per-patch tests pass on the final series: 181 ai tests in 20 files, with 48 live image tests
skipped, and 325 coding-agent tests in 16 files. `pi-catalog` passes unchanged.

`0017` fixes a Windows stop that 1.10.0 broke for every command (see the Engine's
[app adaptations](#engine)): pi's `taskkill /T` on Git Bash misses a command whose Windows parent, a
fork, has exited. The patch also stops the shell's process group, which the runtime's process table
still lists: a random token in the shell's script names the group's leader, and a short script in the
same shell runs `taskkill /T` on each live member. Unpatched, an abort in its Git Bash test leaves both
`sleep`s running; patched, abort and shutdown stop them. The other shell and bash tool tests pass, 210
in 10 files, except the grep folder-glob case among the twelve above. On the final series the full
coding-agent suite fails those twelve and the resume-hint case of `5080-signal-shutdown-extension-cleanup`,
which also fails alone with `0017` reversed: the harness's own agent folder makes pi add `--agent-dir`
to the hint. The session selector's reload passed.

## Prime 0.10.8

The series goes from 24 patches to 21; see the [Prime patch guide](../patches/prime-agent/README.md).
Three are retired because upstream now has their fixes, and each one's regression test passes on
unpatched `v0.10.8`:

- `0001`: upstream cancels a hung compaction transport itself, with its own `compaction_transport` test,
  which `scripts/checks/prime-source.mjs` now runs.
- `0018`: upstream #3417 holds the refresh flight through the credential's commit and reload.
- `0020`: upstream #4132 builds the `prompt` dump from the prompt a new daemon session gets,
  `APPEND_SYSTEM.md` included. The app never used the patch: appended instructions still travel in the
  create payload's `appendSystemPrompt`, which replaces `APPEND_SYSTEM.md` discovery when non-empty.

`0012` shrinks to its model metadata fields (upstream #4317), and `0025` drops its `merge_compat` part
(upstream #4381). `0027` stays for the 2.1.322 Claude Code identity, where upstream has 2.1.281; its
catalog half now duplicates the pinned catalog. The catalog still has no OrcaRouter, Audn or SilkCompute
provider, so `0025`, `0026` and `0028` stay. Each conflict keeps the upstream change: `0002` beside
`refinement_signal()`, `0005` on `resolve_request_target`, `0006` on `canonical_session_path`, `0007`
on `read_until`, `0015` inside the billed summary attempt, `0019` on upstream's `goal_tests`, `0021`
across eight new `AcpChild::wrap` sites, and `0024` over upstream's rewritten docs and
`command_breadth.rs`.

Qualification found a production bug in `0005`: under reqwest 0.13, which builds without a default TLS
provider, a plain client builder panics, so its Fast-tier client now uses Prime's own TLS client
builder. No other series code builds a client. Three patches' tests also needed the new base:

- `0002` registers its observer on the worker's resolved API, since upstream #3846 gives each scripted
  provider its own, and runs on a 16 MiB thread, because a debug build overflowed the test stack.
- `0008` sends 28 KB against upstream's 32,000-token window in the threshold compaction test. On Windows
  the seed counts 22,717 tokens and the crossing turn 25,727. Its packaged-layout sandbox also opts out
  of upstream's refusal of the account kernel venv in cargo-launched builds.
- `0024`'s status test declares a stdio server in the global settings, now the only MCP source.

The lock takes catalog `39386892`, which upstream's release workflow resolved for `v0.10.8`, and moves
the darwin-x64 wheel pins to cryptography 51.0.1 and OpenSSL 4.1.1. Rust stays 1.98.1, session files
stay at version 3, and the daemon protocol stays 7.

The helper links the same patched revision with a regenerated `Cargo.lock` (tokio 1.54.1), and its
protocol stays 1. Its system prompt read follows upstream's #4132 API, and its `restart.rs` no longer
accepts `models`, which 0.10.8's restart path does not read. Upstream #4061 moved spend into a usage
ledger that only the supervisor writes and dropped the delete that copied a child's usage onto its
tombstone, so the helper's offline child delete now writes upstream's bare tombstone. A child the new
daemon ran, or whose parent it has opened since, keeps its spend in the ledger. One last run by 0.10.2
and deleted while its parent stays closed drops out of the parent's total in the context view.

`node scripts/checks/prime-workspace.mjs --with-kernel` ran on the series before its final test fixes:
247 test binaries reported 4,282 passing, 18 failing and 4 ignored. Workspace clippy with
`-D warnings` and the formatting check pass on the final tree.

- The final series fixes pa-ai's four service-tier failures and a hang (`0005`'s client), pa-cli's two
  packaged-layout tests and its threshold compaction test (`0008`), the `0024` status test and ten of
  `0002`'s user-bash context tests. Their targets pass on rerun.
- These fail identically on unpatched `v0.10.8`: two `print_runtime_e2e` path assertions that expect
  `\\?\` paths, five pa-core tests (a legacy directory lock, two skill status reports and two factory
  host cases), two daemon spend-invariant tests, pa-perf's `the_same_seed_rebuilds_the_identical_tree`
  and pa-tui's two `@` index tests.
- A print-mode test for a lingering background command took 31 seconds under full load and passes 17
  of 17 on rerun. Two daemon tests hung under four test threads and pass alone on both trees; that
  binary was stopped after 15 minutes, so its later tests had no full-suite result.

The runtime's Python suite gives the same results on both trees, apart from one `test_factory` error
seen only unpatched, and `0024`'s reload tests pass. The helper's tests, clippy and formatting pass.

## App adaptations

### Engine

- 1.6.1 replaced `showCacheMissNotices` with `notices.cacheMisses`, `cacheWarming`, `compactionCosts` and
  `reasoningDrops`. Settings shows the four switches and reads a legacy value as theirs until one is saved.
  Each write migrates the legacy key, as pi's own writes do, so pi's re-read and merge cannot bring it back.
  Validation names the replacements.
- 1.7.0 removed install telemetry, so `enableInstallTelemetry` leaves Settings and `PI_TELEMETRY` leaves
  every script.
- 1.9.0 lowered the default `codemode.inlineBudget` from 3,000 to 0. The schema shows the new default, and
  the codemode QA sets 2,000 itself.
- 1.8.0 files a session reopened without a session folder under its working directory's default folder.
  Branching a saved session now names the session folder of its working directory.
- 1.10.0 creates a session folder only when it writes the folder's first session file; 1.5.1 created it
  with the session. In a new agent folder, the sessions folder therefore did not exist yet when the app
  listed sessions, and the list's watcher, which took only existing folders, never saw sessions that
  another process wrote there. A missing folder is now looked for every second and watched once it is
  there.
- 1.10.0 hands Git Bash a Windows command in the `PI_BASH_COMMAND` variable and runs it with `eval`;
  1.5.1 passed it as an argument. Git Bash forks for the `eval`, so the command's process has no living
  parent, and pi's Windows stop, `taskkill /T` on the shell, misses it: a command that Stop or quitting
  the app should end kept running. 1.5.1 missed only compound commands such as `cd app && npm test`.
  New patch `0017` also stops the shell's process group (see below). `shell/robustness` now finds the
  command by name and checks that it exits on Stop and on quit.
- Since 1.6.1, a stored credential that does not resolve, such as a `!command` key whose command fails,
  reports `configured: false` with source `stored`. Providers shows such a key as a failed key command
  with a prompt to replace it, and the model picker and editors treat it as a credential problem, not as
  a missing credential.
- The mock engine's `get_last_assistant_text` follows 1.10.0's rule
  ([#12119](https://github.com/earendil-works/pi/issues/12119)): a reply without text counts only when its
  turn ended normally, and the text is trimmed.

1.9.1 names the model in the system prompt. Settings' built-in foundation view still leaves runtime
sections out and says the runtime model may differ. Since 1.6.0, Abliteration receives a `system` role
instead of `developer`, which needs live qualification with a key. 1.10.0 adds GPT-6.2 Sol and Astra; the
bridge's OpenAI API Fast prices stay those of the October pricing page, so Fast is not offered for them
with an API key until their rates are checked.

### Engine 2

- 0.10.6 removed scoped models: `enabledModels`, `set_scoped_models` and the create payload's `models`.
  Engine 2 loses `/scoped-models`, its model-cycling setting and its launch model scope, which it would
  have ignored while still restarting a session for it. Stored launch values are dropped on load. The
  Engine keeps all three.
- 0.10.3 stops a project's settings from choosing session storage, executables, packages, MCP servers or
  MCP catalogs, and refuses `package install --local`. Engine 2's session folder now comes from the
  session folder variable, the global `sessionDir` or the default, never the project. Its MCP servers and
  packages are global only; a project's entries are listed as not loaded and can only be removed, which
  offers no restart. Settings marks a global-only value set in a project as ignored, offers no restart for
  it and lets it be removed.
- 0.10.8 uploads agent traces only with the global opt-in, and like telemetry a project can only turn them
  off. In a project, Settings offers only Off for both.
- 0.10.6 adds the agent inbox, on by default. Finished background commands and agent messages collect in
  it, and the engine queues a notice row that the agent reads. Session updates mark those rows
  (`inboxNotice`, beside subagent statuses and injected prompts). The composer shows the engine's rows as
  a count instead of chips of the user's, and restoring the queue on Stop or Edit takes only the user's
  rows, one by one with `mutate_queued_message` as upstream's terminal does, because `clear_queue` returns
  the engine's rows too. A run that leaves only inbox notices queued ends, because the engine wakes the
  agent for them itself: after a 5-second debounce, or up to 30 seconds when only commands that succeeded
  wait. The transcript shows an inbox notice as a quiet line that expands to its text. Settings has the
  inbox switch, the hold for finished commands and the unread reminder interval, all global only as
  upstream reads them.
- 0.10.8 reads `PI_OFFLINE` with boolean rules: `1`, `true`, `yes` and `on` enable it, and `0`, `false`,
  `no`, `off` and empty disable it. The update checker follows, so `PI_OFFLINE=0` no longer counts as
  offline, and it no longer reads `PRIME_AGENT_OFFLINE`, which neither engine reads.
- Engine 2's keybinding list drops `app.model.toggleScope` and `app.heartbeats.openSelected`, adds
  `app.modal.open`, `app.agents.factory` and `app.agents.searchContent`, and no longer calls model cycling
  scoped.
- 0.10.6 saves a submitted prompt only once the session admits it, so a message Engine 2 refuses before
  its turn starts, such as images on a model that cannot read them, leaves no row. The message returns to
  an empty composer with its images, and the refusal shows at the end of the transcript, also in a
  session with no other entry. The card now says Engine 2 didn't send "your message".
- A prompt sent while idle runs without an active action in session updates. With the inbox, a queue edit
  that left only inbox notices queued read like the settle that follows `agent_end`, so the run showed
  idle while it still ran; an edit that emptied the queue had the same fault before this update. The
  adapter now keeps a run open from `agent_start` to its `agent_end`.
- 0.10.8 streams a running `python_repl` cell's output, but its agent loop still settles a stopped call as
  `Tool execution aborted` without that output, and upstream's terminal shows that result too. The
  transcript follows the engine, so the output of a stopped cell is gone once the call settles.
- 0.10.8 fills a `models.json` entry's omitted `contextWindow`, `maxTokens`, `thinkingLevelMap` and
  `compat` from the built-in model with the same provider and id. The speed suite's `gpt-6.1-sol` entries
  take Sol's thinking levels, which have no off, so a session that switches to them at off goes on at low.
  The app reads the levels from the engine's model list, so its picker follows.
- Engine 2 lets a starting kernel finish before it stops a session; 0.10.2's code waits for it too. The
  first start in a new kernel environment installs that environment, about 25 seconds in QA, where uv
  copies its cache from another drive. A Stop in that time waits, and after the daemon's 30-second limit
  the app reports `Session worker timed out` although the stop still completes. `resident-close`,
  `session-recovery` and `bash-queue` wait for the kernel before they stop or replace a session.
- The automatic refine review, on by default after a compaction and every 25 turns at most every 20
  minutes, now runs in a child session that takes a full agent turn with the normal tools: 0.10.4 moved
  it to the background and 0.10.6 gave the child a full turn. Until the child finishes, its parent
  reports running subagents and a runtime restart refuses; while the child leaves, its missing worker
  makes the restart ask to wait for residents to reconnect. The compaction suites turn `autoRefine`
  off, as upstream's own tests do.

0.10.8 also adds `decisionModel`, `bashAwaitTimeoutMs`, `webSearchProvider` and `emojiShortcodes`.
Settings does not show them yet; Raw JSON edits them. Engine 2's image refusals keep their wording, so
the app still names the remedy, and its new single text-only retry follows a provider's own HTTP 400.

## App qualification

The final lock stages pi with payload hash
`f460991431cc1320ff5cb08ab187c4898bcc86d34cf18e9576b2c9a3e6ad2e88` and Prime with
`8321bd09ab3d32bc153ff8bfcf3daf06f7503536ab12ecc0e17f1d9ee3fe6f44`. The helper builds as
`c876880b455267479e1b3b22aa39f6e3f67a775876649e1d0311508a44680e8a` with rustc 1.98.1.

`npm run typecheck` and `npm run build` pass, and the build's prebuild verifies both staged engines and
the helper. `npm run checks` passes 376 checks, typechecks the bridge against the staged pi 1.10.0
types, and passes the native kernel, Mach-O and Intel wheel checks with the new wheel pins.
`npm run shots` passes all 419 screenshots; its one renderer error is the malformed frame that
`transcript-recovery` sends on purpose. The screenshots show Engine 2's inbox settings, its global
MCP servers, its 0.10.8 built-in foundation read through the rebuilt helper, and a refused message
back in the composer under the refusal.

`bundled-engines`, `pi-catalog`, `pi-changelog`, `session-tree-real`, `sdk-host-recovery`,
`prime-source`, `prime-adapter-real`, `prime-native-real`, `prime-restart-native`,
`prime-restart-isolation`, `prime-resident-identity` with and without `--native`,
`prime-auth-native` and `prime-auth-oauth` pass, as do the release workflow's QA runtime checks
(`qa-native-temp`, `qa-daemon-cleanup`, `native-diagnostics`, `process-identity` and
`prime-process-liveness`). `prime-source` runs the user shell, session replacement and upstream
`compaction_transport` tests, then Clippy with `-D warnings`.

Three of those checks had faults that predate this update. `prime-native-real` and
`prime-resident-identity --native` still looked for Engine 2 in `.engine-staging/prime/release`,
where builds stopped going on 13 October; they, and the `live-provider` QA suite with the same
fault, now default to `.engine-staging/bundled/prime`. `prime-native-real` also creates its wire
fixture's folder, which exists only when another check has left it. When a step fails, it now stops
the daemon's whole process tree: stopping the daemon alone left its workers and their kernels
holding the temporary workspace, and the cleanup's `EBUSY` hid the first error. `sdk-host-recovery`
bundles the client into the system temp folder, away from the staged engines, so it now points
`VENGEANCE_BUNDLED_ENGINES` at them itself.

The QA runner's 109 suites ran against the rebuilt app with local fake providers, and 24 failed. Each
failure that the update caused was fixed in the app or the suite, and each of those suites passes when
it runs again:

- `transcript-scroll`, `grouped-tools`, `long-tools`, `deep`, `open-feedback` and `storage` never saw
  sessions in a new agent folder: the session list's watcher.
- `image-refusal` and `silkcompute` expected the refused message's row: Engine 2's admission.
- `speed-mode-engine2` expected off after a switch to a `models.json` model: inherited thinking levels.
- `session-churn` expected a stopped Engine 2 call to keep its output.
- `bash-queue` caught the false idle, `stop-compaction` the engine's own queued rows, and
  `credential-precedence` needed a provider without an environment variable for its failed key command.
- `resident-close`, `session-recovery` and `bash-queue` stopped or replaced a session during its first
  kernel start, and `native-compaction` restarted the runtime while a refine child ran.
- `entry-points` caught a fault from 1.5.1, which stopped naming the Codex sign-in "(legacy)":
  onboarding featured it again. Onboarding now leaves it out by its id.

`engine-switch` and `prime-long-history` failed once under the full run's load, with Engine 2
disconnected during a switch and a switch refused while a session operation ran, and pass alone.
`candidate-controls` and `candidate-transition` need a reviewed candidate executable, which the
release workflow supplies. `model-parity-real` and `real-providers` read the developer's own account,
whose Anthropic and ChatGPT sign-ins were refused at refresh, so the default model was not the
session's; the parity suite now also names a provider called by its bare id as the picker does
("lm-studio" reads "LM Studio"). `shell/robustness` failed on the Windows bash survivor described above.
With `0017` it passes and also checks Stop. One of its four runs read the session file after Restart
engine before the app had stored it, so that step now waits for it.
The run's other 85 suites passed on the build before the final fixes.

`npm run dist:qa -- --dir` builds the unpacked app, and `shell/packaged` and `engines/packaged` pass
on it. Live provider QA was not run: it needs paid keys and explicit approval.

The release PR's CI found three faults that local qualification on Windows could not see:

- dtolnay/rust-toolchain's `v1` tag had moved past the pinned hash, so zizmor failed the workflow
  lint. The workflows now pin the tag's new commit, whose `action.yml` is unchanged.
- Node's libuv aborts the whole process at the first change under a folder written with 8.3 short
  names, as `%TEMP%` is on the Windows runners (`C:\Users\RUNNER~1\...`), so the new
  `sessions-watcher` check crashed the Windows checks. Electron's runtime reports such changes, so
  the app was not affected. Every folder watch now uses the folder's long path, and the new
  `watch-tree` check watches a short-named folder on purpose.
- The macOS runner images ship Homebrew's rustup, which keeps its proxies beside itself rather than
  in `$CARGO_HOME/bin`. The engines build fell back to the bare name `cargo`, and the Engine 2 wheel
  build, which only mac-x64 runs and which puts only cargo's folder on PATH, could not find it. The
  toolchain's own cargo was no substitute: without a proxy, each parallel rustc resolved the
  toolchain itself, and two raced to download a component. The build now finds the proxies beside
  rustup on PATH.

## Known gaps

- Engine 2's stopped `python_repl` cell loses the output its preview showed when the call settles.
- A Stop or session switch during an Engine 2 session's first kernel start waits for the start, and
  past 30 seconds the app reports a timeout; a stop still completes.
- A runtime restart during the refine review refuses, naming "another session" or asking to wait for
  residents to reconnect, although the review belongs to the session that compacted.
- When a stored key command gives no key, pi requests with the provider's environment variable if it
  is set, while Providers still shows the failed key command.
- A child that 0.10.2 ran and the helper deletes while its parent stays closed drops out of the
  parent's spend, as described under Prime 0.10.8.
- Settings does not show 0.10.8's new settings, Fast is not offered for GPT-6.2 with an API key until
  its prices are checked, and Abliteration's `system` role needs a live check.
