# Vengeance's Prime Agent build

Follow [UPSTREAM.md](../../UPSTREAM.md) for reconstruction and qualification.

Vengeance ships a source build of stable `v0.10.8`, upstream commit
`821925f705ce9f20ac8a9d5a0ff1ec834d89d01c`, identified as `0.10.8+vengeance.1`.
The exact source, catalog revision, toolchain and patch order live in
[engines.lock.json](../../engines.lock.json). The native helper links this same stable base.
The catalog revision is the `prime-agent-catalog` commit upstream's release run bundled for the tag
(its "Resolve the bundled catalog commit" job): `39386892056a676feb7cff071807abb72cbb4e96` for `v0.10.8`.

| Patch | Purpose                                                                                                   |
| ----- | --------------------------------------------------------------------------------------------------------- |
| 0002  | Synchronize durable user-shell output with live model context and guard replacement admission.            |
| 0003  | Compare release archive paths portably on Windows.                                                        |
| 0004  | Identify the Vengeance build and refuse independent native self-updates, including CLI and TUI paths.     |
| 0005  | Preserve Fast/Ultrafast preferences and enforce native account tier eligibility at the provider boundary. |
| 0006  | Qualify Windows session caches and file leases.                                                           |
| 0007  | Preserve fragmented daemon commands; keep a cancellation-safe two-instance named-pipe backlog.            |
| 0008  | Isolate and qualify native test fixtures on Windows.                                                      |
| 0009  | Launch npm package operations correctly on Windows.                                                       |
| 0011  | Rotate Windows incident logs without retaining an open file handle.                                       |
| 0012  | Report the live model's input, cost, limits and effort map in session state after changing models.        |
| 0013  | Pin the resolved creation model to its session so another worker's default changes cannot alter it.       |
| 0015  | Carry validated OpenAI native compaction checkpoints through transport and saved-session replay.          |
| 0016  | Read native lineage without legacy migration; resolve endpoints and tombstones from one ledger snapshot.  |
| 0019  | Coordinate native timing/lifecycle fixtures and expose a private receive seam for piped-input tests.      |
| 0021  | Bound ACP fixture shutdown and collect stderr without waiting for inherited Windows pipe handles.         |
| 0023  | Verify and explicitly install the bundled Intel macOS cryptography wheel; refresh kernel identity.        |
| 0024  | Report each open session's live MCP server state from its kernel and reconnect one server on request.     |
| 0025  | Add OrcaRouter as a compiled provider that survives every catalog layer.                                  |
| 0026  | Add Audn as a compiled provider that survives every catalog layer.                                        |
| 0027  | Add Claude Fable 5.2 to every catalog layer and claim a Claude Code identity that may use it.             |
| 0028  | Add SilkCompute's abliterated models as a compiled provider that survives every catalog layer.            |

`v0.10.8` retires three patches. Each one's regression passes on the unpatched tag through
`scripts/checks/prime-workspace.mjs`: 0001's two `compaction_http_abort` tests; 0018's
`a_refresh_flight_covers_credential_persistence`, because upstream
[#3417](https://github.com/PrimeIntellect-ai/prime-agent/pull/3417) holds the refresh flight through
credential commit and reload with its own `the_refresh_flight_stays_held_through_credential_commit`;
and 0020's raw-text `prompt_dump_includes_raw_project_append_system`, because the dump now builds the
prompt a fresh daemon root session gets, discovered `APPEND_SYSTEM.md` included
([#4132](https://github.com/PrimeIntellect-ai/prime-agent/pull/4132)). `scripts/checks/prime-source.mjs`
now runs upstream's own `compaction_transport` regression in place of 0001's.

Four patches shrink. Upstream rebuilds the system prompt on every model switch
([#4317](https://github.com/PrimeIntellect-ai/prime-agent/pull/4317)), so 0012 keeps only the model
fields it adds to session state and its `model_capabilities` daemon regression. Upstream's deterministic
input-pause goal test ([#4077](https://github.com/PrimeIntellect-ai/prime-agent/pull/4077)) replaces
0019's admission barrier, and 0019's telemetry expiry fixture stays inline in `client.rs`. Upstream keeps
the base compat when a model override has none
([#4381](https://github.com/PrimeIntellect-ai/prime-agent/pull/4381)), so 0025 drops its `merge_compat`
change; its OrcaRouter cache rule joins upstream's counter evidence
([#4454](https://github.com/PrimeIntellect-ai/prime-agent/pull/4454)). 0006 takes upstream's
nearest-existing-ancestor lease path ([#3871](https://github.com/PrimeIntellect-ai/prime-agent/pull/3871)),
0007 takes upstream's cancellation-safe client reads
([#4202](https://github.com/PrimeIntellect-ai/prime-agent/pull/4202)) and keeps its fragmented-command
test beside upstream's burst test, and 0008 drops its edits to a fixture upstream deleted. Upstream
refuses to bootstrap the account's kernel venv from cargo-launched builds, and Windows takes that
account home from `USERPROFILE`, which 0008's packaged-layout sandbox points at its own home; the
sandbox therefore sets `PRIME_AGENT_REFUSE_ACCOUNT_KERNEL_VENV=0` on Windows. The larger v0.10.8 system
prompt puts the threshold compaction test's seed turn above the old 27,000 window's ceiling, so 0008 keeps
upstream's 32,000 window there and shortens only the Windows crossing turn, to 28 KB.

0002 keeps upstream's refinement signal beside its persisted-shell ingestion. Its shell-context tests
observe the worker's scripted faux provider under that provider's own api, which upstream now makes
unique per script ([#3846](https://github.com/PrimeIntellect-ai/prime-agent/pull/3846)), and run on a
16 MiB thread because debug builds hold more dispatch futures than a 2 MiB test thread has room for.
0005 resolves the request model and key through upstream's `resolve_request_target`, and builds its tier
catalog client from upstream's shared TLS configuration: reqwest 0.13 is built with `rustls-no-provider`,
so a plain client builder panics. 0015 runs the native checkpoint request beside the summary inside
upstream's abortable compaction attempt and bills it through the attempt's `SummaryBill`, so failed and
aborted attempts record its usage; with refinements disabled the native input also drops refinement
messages. 0021 moves upstream's new ACP tests to its `spawn_command` fixture. 0024's status test enables
a stdio generic server through settings, because upstream derives enabled servers from MCP gating, which
also requires a usable credential for an HTTP server. 0005 and 0023 hex-encode digests for RustCrypto
0.11.

`v0.10.2` retires patch 0010, which reported Windows edit failures. Upstream deleted the dead built-in
bash and edit tools it changed ([#3823](https://github.com/PrimeIntellect-ai/prime-agent/pull/3823)), so
nothing remains to patch. The same removal took the bash and edit hunks out of patch 0008.
On this base the faux cache counts an 8 KB crossing turn below the seed turn, so patch 0008 sends 24 KB
against a 27,000 window in the threshold compaction test. Two more of its fixtures compare canonical
paths, which carry the `\\?\` prefix on Windows.

`v0.10.1` retires four patches. Its source contains the upstream commits our backports came from:
settings/MCP save preservation [`7b89c111`](https://github.com/PrimeIntellect-ai/prime-agent/commit/7b89c111da0f1d9e67849b34f10552bbb4bd1bd1)
(0014; its `Ultrafast` service-tier mapping now comes from patch 0005 alone), rustls 0.23.46
[`d4b36cc2`](https://github.com/PrimeIntellect-ai/prime-agent/commit/d4b36cc27) (0017) and the
bounded-lock fixture [`f0d9c096`](https://github.com/PrimeIntellect-ai/prime-agent/commit/f0d9c09676a1e6bb2782ad73eb3025ffdf2061d4)
(0022). Upstream [`7e86390e`](https://github.com/PrimeIntellect-ai/prime-agent/commit/7e86390ea99550f04fc706fac54c8f9ce0161327)
cancels summary provider streams when compaction is dropped, so 0001 keeps only its
`compaction_http_abort` regression; retire it once that passes on the next base. Upstream's
rewrite of the user shell ([`53e13b89`](https://github.com/PrimeIntellect-ai/prime-agent/commit/53e13b89e))
keeps its own layout: patch 0002 no longer moves output handling or tests into modules, and only
adds the live-context persistence, the replacement gate and its context tests. Patch 0013 has a native
session/default isolation regression and app coverage in `scripts/qa/engines/model-isolation.qa.mjs`.
See [the October 2026 audit](../../docs/ENGINE-AUDIT-2026-10-14.md) for selection and qualification evidence.

The [16 October stable audit](../../docs/PRIME-STABLE-AUDIT-2026-10-16.md) records the latest release
and tag checks, patch retirement candidates and helper qualification boundaries. Patch 0015's protocol,
persistence and transport evidence is in [OpenAI native compaction](../../docs/openai-native-compaction.md).
Patch 0016 adds a read-only ledger constructor and an endpoint-resolution snapshot; ordinary native
ledger construction and migration keep their upstream behavior. The helper uses bounded native headers
for topology and leaves transcript summaries to the app's cached session index.
Patch 0019 primarily changes fixtures: virtual timer ticks verify coalescing and retry expiry. The
retry-broadcast fixture shuts down its native worker before dropping its runtime, closing subprocess
pipe readers.
Piped-input collection accepts a private receive function so its reset test can script arrivals;
production still calls the standard receiver's `recv_timeout` with the full idle window on every read.
Assertions keep their behavioral contracts rather than relying on provider speed or scheduler timing.

Patch 0021 is test-only. The ACP fixture captures stderr in an anonymous temporary file, so
descendants holding inherited Windows handles cannot stall its diagnostic reader. Cleanup requires
the fixture socket's native shutdown acknowledgement, connection closure and supervisor process exit
within a bounded asynchronous operation. Its child cleanup is also bounded. Cleanup errors fail the
test visibly, or print alongside an active assertion failure without causing a second panic. The
session/new and successful ACP EOF-exit assertions remain intact. The regression must pass without
external process intervention before this fixture is qualified on a new upstream base.

Patch 0023 supports the source-built Intel macOS cryptography wheel shipped by Vengeance. Current
cryptography releases no longer publish Intel macOS wheels; installing the kernel must not require
an end-user Rust/OpenSSL build or select an older security release. The builder pins cryptography,
OpenSSL, the build Python and build dependencies in `prime.runtimeWheels` in the engine lock:
cryptography `51.0.1` with static OpenSSL `4.1.1`, the OpenSSL its official wheels use, which also
carries the 1 December 2026 OpenSSL security fixes. It
stages the wheel, provenance receipt and license notices under `prime-agent-runtime/wheels` before
the outer payload inventory is recorded.

The native manifest is `wheels/manifest.json`, with `schemaVersion: 1`, `platform: "darwin-x64"`
and one `wheels` entry containing `distribution`, `version`, `file` and `sha256`. The native bootstrap
checks the manifest, a safe wheel basename matching its version and the wheel's SHA-256 before
accepting kernel readiness or running uv. It supplies the verified wheel file as an explicit install
requirement, so a future index source distribution cannot replace it during bootstrap. Missing or
corrupt files fail visibly. All wheel-directory content participates in runtime identity, forcing an
environment created by an earlier payload to refresh. Vengeance Intel macOS packages enforce this
contract; source checkouts, upstream developer builds and other platforms keep native resolution.

Requalify the source build, wheel metadata/RECORD, Mach-O architecture, deployment target, system-only
dependencies, notices, actual loaded cryptography/OpenSSL versions and isolated cached-kernel upgrade
on every new base or dependency update. Retire the native patch when upstream supports an equivalent
verified bundled-wheel bootstrap, or Intel macOS is again covered by current official wheels and the
packaged kernel and old-to-new environment regressions pass without it. No native account, session or
helper protocol format changes.

Patch 0024 adds the session-plane commands `get_mcp_status` and `reconnect_mcp_server`. The first
asks the running kernel for each enabled MCP server's tools or error over the existing MCP status lane;
it is read-only and never builds a session or starts a kernel, answering `kernelRunning: false`
instead. The second reloads one server in the kernel and lists it again. The kernel's `mcp_status`
frame gains an optional `reload` list. Before this patch, `get_mcp_connections` reported only what
configuration and credentials declare, so a broken server still read as connected and nothing could
reconnect it. `mcp_tool_listing` keeps its public signature for the native helper. The native
`mcp_status` unit tests of `pa-core` and `pa-daemon`, the `pa-daemon` protocol and `pa-types` command
tests, `mcp_status_answers_without_building_the_session`, `command_breadth` and the runtime's
`test_repl.py` qualify it. `kernel_mcp_reconnect` runs against a real kernel and skips without one: point
`PA_CORE_KERNEL_PYTHON` at an isolated kernel interpreter, never the user's own install, so it runs.
Retire the patch when upstream offers live per-server MCP status and reconnect for hosts and Vengeance
moves to them.

The first three patches originated on development commit
`fa20be8e487b1889c2395ea33906149aef983ca0`. Patch 0002 was rebased onto each stable source since;
on `v0.10.1` its context tests sit beside upstream's in-file user-shell tests.
Historical verification for the development build does not qualify this stable build.

Run `npm run engines:prepare` or `npm run build:engines -- --engine=prime` from Vengeance.
The builder checks the tag's commit, applies each patch with `git apply`, and refuses an edited
checkout unless its changes have been exported into the patch series. These patches include
plain diffs, so `git am` is not the reconstruction command.

Each platform builds natively with Rust/Cargo 1.98.1 (`rust-toolchain.toml`), the host's Rust
target from the engine lock, the upstream Cargo lock and `VENGEANCE_ENGINE_BUILD` from the engine
lock. Checkouts use LF line endings on every host, so compiled-in prompts and shipped text match.
Windows (`x86_64-pc-windows-gnu`) strips debug information with the toolchain's `rust-objcopy` and
rejects external GNU runtime DLL imports found by GNU objdump. Linux uses upstream's
`split_debug.py` and passes the decoder to the packer; the decoder never ships. Its executable may
link only the C runtime and no symbol newer than GLIBC 2.35, so Linux builds run in Ubuntu 22.04.
macOS builds target macOS 13.0, keep the linked Mach-O, may link only system libraries and
frameworks, and receive a reproducible ad-hoc signature before packaging. Every platform then
invokes upstream's release packager. It ships the complete kernel package, skills, catalogs,
Cargo lock and MIT license. An executable alone is not a deployable package.

The app copies this package to an immutable runtime directory keyed by the payload hash.
Resident processes can survive app upgrades without locking installer resources. Engine files
are separate from native account/session stores; the builder does not modify global installations.

Native regression tests use temporary account, session and kernel directories outside the user's
home and repository. The HTTP cancellation tests use held local provider streams. The user-shell
tests exercise completed shell output reaching a subsequent provider request, replacement races,
durable-history consistency and compaction. Re-run them and the public app suites on each new base.

Before shipping, run formatting, native regressions, clippy, app checks, both-engine integration,
Stop/compaction, shell/queue, controls/restart, saved history, executable transition and packaged
app QA. Exact release evidence belongs in the release verification record, with each platform's
manifest payload hashes and package hashes. Never substitute historical passing counts.

Patch 0025 adds OrcaRouter with API-key login, `ORCAROUTER_API_KEY` discovery and a default model. Only
`ModelCatalog::resolve()` chooses between the remote cache, the bundled snapshot and the compiled
fallback, and neither of the first two carries this provider, so `join_compiled_only_entries` adds it to
whichever layer won. Off maps to `none` because the app lists the levels the map names. OrcaRouter
reports `cached_tokens` and `cache_write_tokens` apart, so the usage parser keeps them apart for it.
Upstream now keeps a built-in model's compat under a `modelOverrides` entry without `compat`, so such an
entry no longer brings back the `developer` role OrcaRouter rejects.

Patch 0026 adds Audn with API-key login, `AUDN_API_KEY` discovery and a default model, joined to every
catalog layer through `COMPILED_ONLY_PROVIDERS` like OrcaRouter. Its map names Low, High and Max and
leaves Off unmapped, since `none` still reasons, so a saved Off clamps up to Low. Audn reports cached
input inside `prompt_tokens` and no writes, which the default usage parser already reads correctly.

Patch 0027 makes Claude Fable 5.2 (`claude-fable-5-2`, released 9 November 2026) available. The remote
catalog and the bundled snapshot do not list it yet, so the patch adds a compiled entry, with Fable 5.1's
shape at Fable 5.2's prices, and `COMPILED_ONLY_MODELS` joins it to whichever layer resolves. Once a layer
lists the model, that layer's entry wins. The subscription refuses Fable 5.2 to a Claude Code identity
older than 2.1.290 with `claude_code_version_too_old`, so the OAuth identity moves from 2.1.281 to 2.1.322,
and the subscription identity test now asserts that minimum. The `fable-5` id rule already sends Fable 5.2
adaptive, always-on thinking, and the agent never forces a tool choice, which Fable 5.2 rejects.
Retire it when the catalog lists Fable 5.2 and upstream claims 2.1.290 or newer. Catalog
`39386892` lists `claude-fable-5-2` with the compiled entry's limits and prices, so its layer entry wins
there; `v0.10.8` still claims 2.1.281.

Patch 0028 adds SilkCompute's five abliterated models with API-key login, `SILK_API_KEY` discovery and
Kimi K3.1 Pro Uncensored as the default model, joined to every catalog layer through
`COMPILED_ONLY_PROVIDERS` like OrcaRouter and Audn. Off maps to `none`, which stops each model from
reasoning, and SilkCompute's own aliases for Minimal, Medium and Extra high would only repeat Low, High
and Max, so those three clamp up. SilkCompute reports cached input in `cached_tokens` and no writes,
which the default usage parser already reads correctly.

When upstream incorporates a local fix, demonstrate the regression passing on that upstream base,
then remove the redundant patch. Do not blindly carry patches or the helper across releases.
