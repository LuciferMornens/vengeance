# Vengeance's pi build

Vengeance builds stable `v1.10.0`, commit `23b38e60d3506a7fefc2b31db65e680f4d7a8350`,
as `1.10.0+vengeance.1`. See [UPSTREAM.md](../../UPSTREAM.md) and
[engines.lock.json](../../engines.lock.json) for the source and maintenance contract.

The active series includes distribution policy (0001), extension runtime version identity (0002),
native runtime qualification (0003), Windows native test fixtures (0005), Abliteration (0006),
native session sharing (0007), POSIX shell test paths (0008), MCP host state (0009), OAuth
refresh rejection (0010), the per-request image limit (0011), OrcaRouter (0012), Audn (0013),
SilkCompute (0015) and Windows shell process groups (0017). `0004` and `0014` are retired, and `0016` is
folded into `0015`.
Patch `0005` normalizes the external-editor fixture's temporary path on Windows. Patch `0006`
also supplies Abliteration's native default model, required by the 1.3 provider-selection contract.
Rebasing onto 1.4.0 needed two reviewed resolutions: the chord package-boundary test, where 1.4.0's
allow-list and patch `0005`'s portable separator now combine, and the default-model table, where
`0006` adds Abliteration after 1.4.0's `mimo-v2.6-pro` Xiaomi defaults.
Rebasing onto 1.5.0 kept all eleven patches. `0003` combines with upstream's reported editor failures, so
an empty editor command now fails with a message. Upstream now compares `check:entry-graphs` paths in `/`
form, so `0005` dropped that hunk; `0010` keeps upstream's `./models` forbid list and its 21-file budget.
1.5.0's new JSON Schema suite and preview-package test assumed POSIX paths, so `0005` normalizes the
suite's fixture names and reads the packed tarball by relative path, because GNU tar takes a `D:` prefix
for a remote host.

Rebasing onto 1.5.1 (373 upstream commits) kept all thirteen patches; its resolutions were imports.

## Rebasing onto 1.10.0

1.10.0 (11 December 2026) is 4533 commits after 1.5.1. Each patch was replayed as a commit on `v1.5.1`,
with `0016` squashed into `0015` (an identical tree), rebased onto `v1.10.0` and exported as one
baseline-relative diff under its old name. `0001` and `0011` are unchanged, and `0010` only adds 1.10.0's
new Google AI Ultra flow (see its section below); `0005`, `0006`, `0007`, `0009`, `0012` and `0015`
conflicted, and each resolution keeps the upstream change:

- `0005`: four test imports. 1.10.0's `package-manager`, `session-selector-path-delete` and TUI
  `autocomplete` tests import `chmodSync`, `existsSync` or `readFileSync` beside the `symlinkSync` that
  `0005` moves to `scripts/test-filesystem.ts`; the tools test keeps upstream's new
  `ToolExecutionComponent` and `initTheme` imports beside `normalizeWindowsShellPath`.
- `0006`, `0012`, `0015`: 1.10.0's API-key map takes a list per provider, so Qwen Token Plan reads its
  per-plan variable first. Abliteration, OrcaRouter and SilkCompute keep their single variables.
- `0007`: 1.10.0 hardened the terminal's `/share`: a temporary folder it cannot create is reported as an
  export failure ([#12452](https://github.com/earendil-works/pi/pull/12452)), and the `gh` child keeps an
  `error` listener, so a failed spawn or an abort cannot crash pi
  ([#12025](https://github.com/earendil-works/pi/pull/12025)). The patch moves that code into
  `core/session-sharing.ts`, so both fixes are ported there. Upstream's new test for the folder failure
  gives its fake terminal the two methods the share loader uses, because the patch shows the loader
  before it exports.
- `0009`: `isOAuthServer` joins 1.10.0's exported `OVERRIDE_KEYS` in the MCP `config.ts`. Host actions run
  the manager's reconnect, enable and sign-out paths, so they declare 1.10.0's pending codemode namespaces
  like `/mcp` does.

1.10.0 supplies `0014`'s behavior (see its section below). It supplies none of the others: upstream
still only declares `inputLimits.images.maxPerRequest` (`0011`), has no rejected-refresh recognition
(`0010`), host MCP state (`0009`), RPC or saved-session sharing (`0007`) or distribution policy (`0001`
to `0003`), and its catalog lists none of the four added providers.

1.6.1 counts a stored credential as configured only when it resolves (upstream
[#12164](https://github.com/earendil-works/pi/issues/12164), for a failing `!command` key). A credential
that `0010` marks does not resolve, so `getProviderAuthStatus` now reports
`{ configured: false, source: "stored" }` for it (1.5.1 said `configured: true`). 1.6.0 sends
instructions as `system` to every OpenAI-compatible host but OpenAI's own API. OrcaRouter, Audn and
SilkCompute already declared `supportsDeveloperRole: false`; Abliteration, which declared nothing and
received `developer` on 1.5.1, now receives `system` too.

On Windows, every reproducible failure of the native suite also fails unpatched. The same 16 `ai`
tests fail unpatched: five name `gpt-6.3-astra` and eleven expect Qwen Token Plan thinking data
([#13023](https://github.com/earendil-works/pi/pull/13023)), both added to the catalog generator on
11 December, after the pinned catalog was cut. `check`'s `tsc` step fails on both trees at the same five
`gpt-6.3-astra` uses; its later steps pass when run alone. Chord fails the same 96 tests in the same 28
files unpatched (symlinks without symlink privilege, `D:` paths imported as URLs, POSIX file modes, file
locks, `npm` spawned without `.cmd`, Unix sockets and timeouts), and unpatched it also fails the
package-boundary test that `0005` fixes. Twelve coding-agent tests fail on both trees: 1.5.1's kinds
(a file symlink in `auth-storage`, the grep folder-glob case, `SIGTERM` and Bun's `B:` entry path in three
`subagent-extension` cases, the compaction summary's `1,234`, which an `en-DE` host formats `1.234`, and
the directory `chmod` case in `session-manager/file-operations`) and new 1.10.0 tests that assume POSIX:
`agent-dir-arg` expects `/b` below the current drive where pi reads Git Bash's drive `B:`, two
`format-resume-command` cases expect POSIX paths unquoted, and `extensions-discovery` and
`resource-loader` create file symlinks. In the files `0005` and `0008` touch, unpatched fails 40 more
tests that they fix. The thirteenth patched failure, the session selector's progressive reload after a
delete, failed once under the full run's load and passed in three reruns and unpatched. Durable's
memory-proportion test now fails in every run on both trees; unpatched, durable also fails five symlink
cases that `0005` fixes.

Since [`97096b4`](https://github.com/earendil-works/pi/commit/97096b4) the env tests' global setup
builds their daemon with the `cargo` on `PATH`, so `scripts/checks/pi-workspace.mjs` now puts the cargo
it builds the daemon with on `PATH`; the full run above predates that and ran no env test. Env then failed
two tests: its connection-close case fails on both trees, and a cancelled daemon listing timed out once
under load and passed alone twice and unpatched.

1.10.0 was qualified on 18 December 2026 against the staged `1.10.0+vengeance.1`, payload hash
`bbefccd615350d900b8896c7a185334d884d680675e5044692e3e154b4f52407`. `0010` then gained the Google AI
Ultra flow, so the `check` and per-patch `ai` and `coding-agent` lines below were rerun on a checkout
prepared from the final series and built like the Engine. The other lines ran on the earlier build, which
differs only in `google-ai-ultra.ts` and `oauth-refresh-rejection.test.ts`, and no other test reaches
that flow. The final series stages with payload hash
`f460991431cc1320ff5cb08ab187c4898bcc86d34cf18e9576b2c9a3e6ad2e88`.

Native runs set `QA_TMP_ROOT` outside the repository and `QA_PI_SOURCE` to a short junction to the
staged checkout. From an app worktree the default temporary root lies inside the main
checkout, where `resource-loader.test.ts` finds its `AGENTS.md`, and the long source path wraps a
width-120 render in `tool-execution-component.test.ts`. Unpatched `v1.10.0` was built like the Engine
(`npm ci --ignore-scripts`, the pinned catalog hydrated, `npm run build:offline`) and run through the
same harness.

```text
node scripts/checks/pi-workspace.mjs check
  Biome: no changes and two infos, then a warning that stops the check: the upstream suppression in
  chord's src/react/hooks.ts:57 is unused. No patch touches chord, the series without 0010's Google
  AI Ultra change warns too, the earlier run did not, and Biome started from Git Bash never does
the check's later steps, run directly with temporary HOME, TEMP and PI_CODING_AGENT_DIR
  pinned and runtime dependencies, imports, entry graphs, install lock: pass
  tsc --noEmit: five TS2345 in ai tests that name gpt-6.3-astra (unpatched too)
  examples tsc --noEmit and check-browser-smoke.mjs: pass
node scripts/checks/pi-workspace.mjs
  scripts 66/66, agent 96, codemode 311, evals 54, mcp 203 (3 skipped),
  schema 8744 (9 expected fail, 2 skipped), telemetry 52, tui 1393
  ai 16 failed, 2170 passed (900 skipped); chord 96 failed, 5562 passed (109 skipped)
  coding-agent 13 failed, 3375 passed (78 skipped); durable 1 failed, 2094 passed (11 skipped)
node scripts/checks/pi-workspace.mjs env
  2 failed, 131 passed (85 skipped)
node scripts/checks/pi-workspace.mjs durable --config vitest.store.config.ts
  Tests  557 passed | 5 skipped (562)
node scripts/checks/pi-workspace.mjs durable --config test-workers/vitest.config.ts
  Tests  42 passed (42)
node scripts/checks/pi-workspace.mjs ai <the patches' tests, OAuth flows, runtime and images>
  20 files, 181 passed (48 skipped: live image tests); with upstream's google-ai-ultra.ts,
  oauth-refresh-rejection's two Google AI Ultra cases fail
node scripts/checks/pi-workspace.mjs coding-agent <the patches' tests and MCP, share, model suites>
  16 files, 325 passed (2 skipped)
node scripts/checks/pi-catalog.mjs
  ✓ native catalog: Haiku capabilities, pricing and Off thinking; Sonnet cache price; Fable 5.2; OrcaRouter; Audn; SilkCompute
```

Because `npm test` stops durable at its first failure, the full run skips its later passes. The store and
worker passes ran separately above; the zero-retention pass did not, because the harness strips `PI_`
variables.

Patch `0010` raises the `./models` budget from 20 to 21 files for
`auth/oauth-error.ts`, which rejected-refresh recognition adds to that entry.

Patch `0005` also separates Bun result settlement from process exit in the real-worker fixture.
Upstream [issue 10748](https://github.com/earendil-works/pi/issues/10748) documents that Bun can keep
a non-interruptible worker alive after cancellation settles. The fixture reads Bun's result and
terminates its owned process during cleanup; Node still must exit cleanly. Both runtimes keep the
one-second result bound, and Node keeps the one-second exit bound. No runtime code changes.

Patch `0004` is historical and no longer applied. Upstream's content-addressed catalog
`sha256-ffa3e98626230f378f80200debb736c4a2238b5f2ba246a92cfc7d8e19604678`
supplies Claude Haiku 5.5 with its reasoning, vision, context, output and pricing metadata, and
Claude Sonnet 5.5 with the qualified cache-read price. Upstream commit
[`dc93991`](https://github.com/earendil-works/pi/commit/dc93991) also enables Haiku 5.5's supported
Off thinking level. The native catalog supplies these values directly.

Patch `0006` adds the Abliteration provider through native provider and catalog APIs without changing
the pinned catalog files. It supports native API-key login and `ABLIT_KEY`, all four models (Abliterated Model, Large Flash,
Large v2 and the deprecated Large), session-affinity headers, current prices and model-specific
thinking and image capabilities. Chat Completions accepts every `reasoning_effort` from `none` to
`max` on all four (checked against the live API on 26 October 2026); Large v2 cannot turn reasoning
off. Names, limits, image input and prices follow `GET /v1/models`. Abliterated Model and Large Flash
reject a request with more than four images (`400 media_count_exceeded`), so both declare
`images.maxPerRequest: 4`, which patch `0011` applies.
The native `abliteration.test.ts` and `scripts/qa/auth/abliteration.qa.mjs` qualify the integration;
see `UPSTREAM.md` for the provider documentation and retirement criteria.

Patch `0007` exposes the native sharing implementation to RPC and saved-session callers. The terminal
and Vengeance share the same Radius authentication, native session export, gist upload and destination
preference. Readiness uses read-only native authentication and model stores; uploading refreshes native
authentication only after the user requests a link. Settings are reloaded per operation, and the
expected destination prevents an already reviewed share dialog from silently changing upload targets.
Explicit-path HTML exports support native in-memory sessions, allowing saved gist shares without
opening the source session for writing or requiring a currently available model.

Patch `0008` is test-only. Patch `0005` compares the bash tool's `pwd` with the test directory exactly.
POSIX shells report the physical directory, and macOS keeps `tmpdir()` behind the `/var` symlink, so
the fixture compares against the directory's real path off Windows. The shipped payload is unchanged.

Patch `0009` lets a host extension read and drive the built-in MCP extension over the shared extension
event bus. `mcp:state` publishes each server's state, tool count, sign-in requirement and error, and
`mcp:request` answers a state request or runs reconnect, enable, disable or sign-out like `/mcp` and the
MCP manager. Each server also says where enable and disable save (`saves`: the global or project
`mcp.json`, or the session for registered servers) and, for a global server without a project override
in a trusted project, the project `mcp.json` (`projectConfig`) that the `enable-project` and
`disable-project` actions save an override to, like the manager's _Enable in this project_ and
_Disable in this project_. These additions are optional fields and new actions, so the host state stays
version 1. Vengeance's bridge uses it for the conversation's MCP panel and for Reconnect in Settings;
the panel's on/off switch uses the project actions whenever they are offered, so it never changes the
global `mcp.json` for every folder unannounced. Before it, the app could only send `/mcp reconnect` as a
prompt and had no per-server state. The `/mcp` command, notifications and the `mcp_servers` prompt
section are unchanged; the manager shares the rule that decides when a project override is offered.
The native `agent-session-mcp-host-state.test.ts` qualifies the host channels; `agent-session-mcp.test.ts`,
`agent-session-mcp-oauth.test.ts`, `mcp-extension.test.ts`, `mcp-command.test.ts` and
`mcp-manager-view.test.ts` qualify the unchanged behavior. Retire it when upstream offers an
equivalent host-facing state and action interface and the bridge moves to it.

Patch `0010` stops a dead OAuth sign-in from looking signed in. Upstream keeps a credential whose
refresh failed so a retry can succeed, and so it kept counting a provider as available after its
token endpoint had rejected the refresh token: every request, including extensions' choice of "any
signed-in provider" (for example an auto-title model), picked it and failed with another token
request. A refresh by one of the built-in OAuth flows (OpenAI, OpenAI Codex, Anthropic, xAI, Kimi
Code, Radius and Google AI Ultra) now reports a token endpoint error response with a JSON body as
`OAuthEndpointError`, directly or (Anthropic's) as the thrown error's `cause`, with the HTTP status
and the error code: the RFC 6749 `error` string, or the `code` of the `error` object OpenAI's
authorization server sends. Some flows raise it from login too, which never marks a credential. Only
a rejected refresh token marks the stored credential: `invalid_grant`, or OpenAI's
`refresh_token_expired`, `refresh_token_reused` or `refresh_token_invalidated`, with HTTP 400 or 401.
The credential keeps every field and gains `refreshRejectedAt` (epoch milliseconds) under the
same credential-store lock as the refresh. Timeouts, network errors, server errors, cancellation,
lock failures and other error codes never mark it. A marked credential leaves its provider
unconfigured, since a stored credential owns its provider and environment keys do not replace it:
`checkAuth`, `getAvailable`, the runtime's availability snapshot (the RPC `get_available_models`,
`/model`, scoped models and extensions' `modelRegistry.getAvailable()`) and catalog refreshes skip
it, and requests fail at once with "Sign-in for <provider> expired ... Sign in again." without
calling the token endpoint. A request that fails on a marked credential waits for a full
availability pass to apply before the failure reaches the caller, unless the request is aborted
first, which ends only the wait; the pass replaces any pass in flight and applies every provider's
model filter, and other OAuth failures leave availability alone. Each process keeps its own
snapshot, so another running process lists the provider until it re-reads availability or reaches
the mark itself, and its requests already fail at once. `ModelRegistry.refreshAvailability()` is
that re-read for extensions (the desktop bridge calls it): it reads every stored credential and
every provider's available models again, with their filters, and resolves once such a pass applied,
without reloading models.json or rebuilding providers, so catalog refreshes in flight keep running.
Prompting or selecting a model of that provider names the expired sign-in instead of a missing API
key. A new login replaces the credential, which clears the mark; upstream builds and older Vengeance
builds ignore the field. `getProviderAuthStatus` reports a marked credential as stored but not
configured, so the interactive `/login` selector, which Vengeance does not show, lists it as a stored
key that did not resolve. GitHub Copilot, Meta and OpenRouter have no RFC 6749 refresh grant and are
unchanged. Google AI Ultra, new in 1.10.0, still answers `invalid_grant` and `unauthorized_client`, the
two refresh errors Google documents as final, with its own "sign in again" message; only `invalid_grant`
marks the credential, because `unauthorized_client` is not one of the rejection codes above. A stored
Google credential without a usable DPoP key fails with the same message before any token request and is
not marked. Lazily loaded OAuth flows are bundled with their own copy of the error module, so
recognition uses a registered symbol, not `instanceof`. The native `oauth-refresh-rejection.test.ts`
(pi-ai, including Google AI Ultra's DPoP-signed refresh), `model-runtime-oauth-rejection.test.ts` and
the expired sign-in case of `suite/agent-session-prompt.test.ts` qualify it, with the existing OAuth
flow suites (`google-ai-ultra-oauth.test.ts` keeps upstream's message), `models-runtime`, model runtime
and model registry suites for the unchanged behavior. Retire it when upstream recognizes rejected
refresh tokens and stops offering their providers.

Patch `0011` applies `inputLimits.images.maxPerRequest`, which upstream only declares. Before each
request `transformMessages` keeps the newest images up to the limit and replaces each run of older
ones in user messages and tool results with "(older image omitted: the model accepts at most N
images per request)". The session history is unchanged. It also updates `docs/models.md`, which said
the limits were not applied. The native `transform-messages-image-limit.test.ts` qualifies it with
the existing image and transform suites. Retire it when upstream applies the limit.

The distribution patch refuses native self-updates and suppresses upstream release notifications.
Extension/package updates and model catalog refreshes remain native operations. Built-in extensions,
the CLI, RPC entry and the SDK all come from our source checkout. Internal runtime packages are
packed locally and substituted into upstream's installation lock; external dependencies stay pinned.

The compatibility patch keeps the native package version and SDK `VERSION` at `1.10.0`.
Some extensions require a dotted upstream release and reject SemVer build metadata. Distribution
identity lives in `package.json`'s `vengeance.version`, the engine manifest and CLI `--version`.
Install-change detection compares the distribution identity, including builds on the same upstream base.

Run `npm run engines:prepare`, export reviewed native edits into the ordered patch series, then
run `npm run build:engines -- --engine=pi`. Source and payload fingerprints prevent accidental
shipping of unexported checkout edits or stale build output. Model data is hydrated from upstream's
content-addressed catalog before the offline build. The complete runtime and MIT license ship
outside ASAR, and Vengeance runs it with Electron's Node runtime.

Requalify package commands, RPC, SDK imports, bridge capabilities, provider behavior and saved
sessions on every upstream upgrade. Native package self-update tests use temporary directories;
app QA uses local providers and separate configuration stores. Never test against real account files.

Patch `0012` adds OrcaRouter's `orca/orcacyber-k3.1-pro` as a native provider with API-key login,
`ORCAROUTER_API_KEY` discovery and a default model. Its ladder is Off, Low, High and Max, the efforts
OrcaRouter documents, so a saved Minimal, Medium or Extra high moves to Low, High or Max. The API
rejects the `developer` role, so instructions stay in `system`. Video input has no Engine input type
and is not declared. Images use the same conservative resize profile as every other vision model.

Patch `0013` adds Audn's `necromicon` as a native provider with API-key login, `AUDN_API_KEY`
discovery and a default model. Its ladder is Low, High and Max, the efforts Audn documents. Reasoning
cannot be turned off, so a saved Off or Minimal moves to Low, Medium to High and Extra high to Max.
The API accepts images but the model ignores them, so the model is declared text-only and the composer
says so. Instructions stay in `system` and the output limit travels as `max_tokens`.

Patch `0014` is retired. It made Claude Fable 5.2 (`claude-fable-5-2`) available on 1.5.1, whose pinned
catalog lacked it, and raised the Claude Code OAuth identity to 2.1.322, because the subscription refuses
Fable 5.2 to identities older than 2.1.290 (upstream issues
[11969](https://github.com/earendil-works/pi/issues/11969) and
[11989](https://github.com/earendil-works/pi/issues/11989)). Both retirement criteria hold on 1.10.0: its
pinned catalog `sha256-06f4aa900bf508b51715f729198d49f942a0f4e07cfb4b628bf28c00d32b371b` lists Anthropic's
`claude-fable-5-2` with the patch's fields (prices, limits, thinking levels, compatibility flags, the Opus 5
fallback, prompt-cache and image limits) and OpenRouter's `anthropic/claude-fable-5.2`, and
`anthropic-messages.ts` claims 2.1.322. On 18 December 2026 the retired `anthropic-fable-5-2.test.ts` and
upstream's `anthropic-mid-conversation-effort.test.ts`, with the OpenRouter assertion `0014` had to drop on
1.5.1, passed 18 tests against unpatched `v1.10.0` through the harness. `scripts/checks/pi-catalog.mjs`
still checks the staged Fable 5.2 entry.

Patch `0015` adds SilkCompute's six abliterated models as a native provider with API-key login,
`SILK_API_KEY` discovery and Kimi K3.1 Pro Uncensored as the default model: `kimi-k3.1-pro-uncensored`,
`deepseek-v4.1-flash-1214-uncensored`, `deepseek-v4.1-flash-1017-uncensored`, `glm-5.3-uncensored`,
`glm-5.3-flash-uncensored` and `hy4-uncensored`. SilkCompute's standard models are not included. The 1214
model, formerly patch `0016`, has a 1048576 context, 131072 output, text and image input, and costs $0.24
input, $0.90 output and $0.038 cached input per million tokens, from SilkCompute's public models page and
docs on 14 December 2026. Limits come from
`GET https://api.silkcompute.com/v1/models` and prices from silkcompute.com/models, which lists no cache
write price, so writes cost the input price. The ladder is Off, Low, High and Max. Off sends `none`, which
stopped every model from reasoning on 12 November 2026, and SilkCompute answers `minimal`, `medium` and
`xhigh` as Low, High and Max, so a saved Minimal, Medium or Extra high moves to them. GLM-5.3 accepts
images but answers that it cannot see them, so it is declared text-only; the other four carry the
conservative resize profile every vision model shares. Each model records SilkCompute's 64 MiB request
cap. Instructions stay in `system` and the output limit travels as
`max_tokens`. The native `silkcompute.test.ts` qualifies login, environment discovery, the ladder and each
model's limits, inputs and prices; `scripts/checks/pi-catalog.mjs` checks the staged entries. Retire it
when upstream supplies qualified support.

Patch `0017` stops what a Windows shell command started when pi aborts it, times it out or exits. Git
Bash, MSYS2 and Cygwin fork through the Cygwin runtime to run a command, and the fork exits once the
command starts, so the command's Windows parent is gone: `taskkill /T` on the shell, upstream's only
Windows stop, misses it. Since 1.10.0's environment transport
([#12340](https://github.com/earendil-works/pi/issues/12340)) runs each command with `eval`, that
includes a plain `sleep 120`; 1.5.1 missed only the commands Git Bash forked for, such as
`cd app && npm test`. The runtime's process table still lists every such process in the shell's
process group. `createLocalShellOperations` puts a random token on the first line of the shell's script
as a no-op (`: pi-shell-group-<uuid>;`), so `$LINENO` and error line numbers do not move, and tracks it
with the shell. To stop the command, `killProcessTree` runs a short script in the same shell: it finds the group's
leader by the token in `/proc/<pid>/cmdline` (a process whose parent is outside the runtime), runs
`taskkill /F /T` on the shell pi started and on each live member with its Windows children, and repeats
for members forked meanwhile. Zombies are skipped, because their Windows PIDs may be reused. The script
takes about 0.4 seconds; shutdown waits for it as it waits for `taskkill`, and a shell that cannot run
falls back to `taskkill`. Against Git Bash, `windows-shell-process-group.test.ts` checks that abort and
shutdown stop two background jobs and the `sleep` each runs; unpatched, the abort leaves both `sleep`s
running. `shell-kill-process-tree.test.ts` covers the token, the fallback and the shutdown order.
`packages/durable`'s `NodeExecutionEnv` keeps upstream's stop, because the Engine does not use it. Retire
the patch when upstream stops a Cygwin-family command's process group.
