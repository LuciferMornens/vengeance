# Vengeance 0.4.3

Vengeance 0.4.3 moves the Engine to pi 1.10.0 and Engine 2 to Prime Agent 0.10.8, ends Windows bash
commands on Stop and quit, and adds SilkCompute's DeepSeek V4.1 Flash 1214 Uncensored to the Engine.

## Downloads and updating

| Platform            | Files                                     |
| ------------------- | ----------------------------------------- |
| Windows x64         | `Vengeance-Setup-0.4.3.exe`               |
| macOS Apple silicon | `Vengeance-0.4.3-mac-arm64.dmg` or `.zip` |
| macOS Intel         | `Vengeance-0.4.3-mac-x64.dmg` or `.zip`   |
| Linux x64           | AppImage, deb, rpm, pacman and tar.gz     |
| Linux arm64         | AppImage, deb, rpm and tar.gz             |

Use the [GitHub release page](https://github.com/LuciferMornens/vengeance/releases) and the
[install guide](https://github.com/LuciferMornens/vengeance/blob/v0.4.3/README.md#install).
Verify downloads against `SHA256SUMS`, or check build provenance with
`gh attestation verify <file> --repo LuciferMornens/vengeance`.

On 0.3.1 to 0.4.2, **Settings → Updates** offers the next published release. The Windows installer
and Linux AppImage can download and install updates; macOS and other Linux packages open the
release page for manual or package-manager installation. On 0.3.0, install by hand as the
[0.3.1 notes](https://github.com/LuciferMornens/vengeance/blob/v0.4.3/docs/RELEASE-0.3.1.md)
explain. Settings, saved sessions and sign-ins stay in place.

## What's new

- **The Engine on pi 1.10.0.** **Settings → Models → Notices** has pi's four notice switches (cache
  misses, cache warming costs, compaction costs and reasoning drops) in place of the single
  cache-miss switch, and a saved older value carries over. A key command that gives no key shows in
  **Providers & accounts** as a failed key command with a prompt to replace it. Code mode's prompt
  section now names its tools instead of declaring them by default, install telemetry is gone, and
  the catalog adds GPT-6.2 Sol and Astra.
- **Engine 2 on Prime Agent 0.10.8.** The new agent inbox collects finished background commands and
  agent messages for the agent to read. The composer counts the notices Engine 2 queues, the
  transcript shows each as a quiet line that expands, and Settings has the inbox switch, the hold for
  finished commands and the unread reminder interval. A message Engine 2 refuses before its turn
  starts, such as images on a model that can't read them, returns to the composer with its images,
  and the refusal ends the transcript. A running `python_repl` cell streams its output, and the
  automatic refine review after a compaction now runs in a child session with a full agent turn.
- **Engine 2's settings follow 0.10.8.** Scoped models are gone from Engine 2: `/scoped-models`,
  scoped model cycling and the launch model scope. A project's settings can no longer choose session
  storage, executables, packages or MCP servers; Settings marks such values as ignored and lets you
  remove them. Agent traces upload only with the global opt-in, and `PI_OFFLINE=0` no longer counts
  as offline.
- **Windows bash commands end on Stop and quit.** Git Bash runs each command in a fork that exits
  once the command starts, so the Engine's stop missed the command: on Windows, a stopped command, or
  one running when the app quit, kept running. The Engine now also stops the shell's process group.
- **DeepSeek V4.1 Flash 1214 Uncensored on the Engine.** SilkCompute's newest DeepSeek model
  (`deepseek-v4.1-flash-1214-uncensored`) has a 1,048,576-token context, 131,072 output tokens,
  images and Off, Low, High and Max reasoning effort, at $0.24 input, $0.90 output and $0.038 cache
  reads per million tokens.
- **Engine `1.10.0+vengeance.1` and Engine 2 `0.10.8+vengeance.1`.** The Engine retires patch `0014`,
  since pi 1.10.0 ships Claude Fable 5.2 and the 2.1.322 Claude Code identity itself, folds the 1214
  model into `0015` and adds `0017` for the Windows stop. Engine 2 retires three patches whose fixes
  upstream now has.

## Limits

Engine 2's automatic refine review takes a full agent turn after a compaction and every 25 turns, at
most every 20 minutes, so it spends tokens; **Refine automatically** in Engine 2's agent settings
turns it off. A runtime restart is refused while the review runs. A stopped `python_repl` cell loses
the output its preview showed once the call settles. A Stop or session switch during a session's
first kernel start waits for the start, and past 30 seconds the app reports a timeout, though the
stop completes. A subagent last run by Engine 2 0.10.2 and deleted while its parent stayed closed no
longer counts toward the parent's spend.

When a stored key command gives no key, the Engine uses the provider's environment variable if one
is set, while Providers still shows the failed key command. Settings doesn't show Engine 2's new
`decisionModel`, `bashAwaitTimeoutMs`, `webSearchProvider` and `emojiShortcodes` settings yet; Raw
JSON edits them. Fast isn't offered for GPT-6.2 with an OpenAI API key until its prices are checked.
On Windows, ending a bash command takes about 0.4 seconds longer.

The [existing platform and feature limits](https://github.com/LuciferMornens/vengeance/blob/v0.4.3/README.md#good-to-know)
still apply. macOS packages are ad-hoc signed without Developer ID signing or notarization and
cannot replace themselves through the updater. Live provider sign-in and paid-provider behavior
remain outside the release qualification scope. The tag run and the published release's receipts
identify the qualified shipping bytes.
