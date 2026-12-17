# CHANGELOG

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [v1.0.0] - 2026-12-18

First stable major release of `agq-hud`, establishing stable CLI options, environment variables, and hook output contracts.

### Fixed
- **Percentage Display Alignment**:
  - Right-aligned quota percentage formatting to a fixed 6-character width (`formatPercentage`) so status signals (🟢 / 🟡 / 🔴) and progress gauges align vertically across accordion, markdown, and CLI table outputs (#42, #43).
- **Hook Mode `AGQ_SHOW_ALL=1` Support**:
  - Honored `AGQ_SHOW_ALL=1` in hook mode so all model families can be displayed in the chat HUD instead of filtering to only the active model (#36).

### Documentation & Maintenance
- Synchronized `README.md` and `README.ja.md` and added visual screenshots (`assets/cli-output.png`, `assets/hud-collapsed.png`, `assets/hud-expanded.png`) (#36).
- Added multi-OS and multi-Node.js CI test matrices, test coverage reporting, security audit workflows, CI sync/convention checks, Dependabot, `CODEOWNERS`, and `agent-devflow` configuration (#26, #27, #35, #37, #44).
- Updated development dependencies (`esbuild`, `eslint`, `typescript-eslint`, `@types/node`) and GitHub Actions (`actions/checkout`, `actions/setup-node`).

## [v0.3.0] - 2026-12-02

### Added
- **Collapsible Accordion HUD with Graphical Gauges (`accordion`)**:
  - Replaced the default inline footer banner with an ultra-compact `<details>` accordion (`📊 **Model** · 5h 🟢 · 1w 🟡`), hiding detailed metrics until expanded (#20).
  - Expanding the accordion displays visual progress bars (`████████░░`), exact remaining percentages, reset countdowns, and the user's tier.
  - Added `--format <accordion|compact|table>` CLI flag and `hudFormat` config key in `~/.gemini/config/agq-hud.json`, alongside `AGQ_HUD_FORMAT`, with precedence `CLI > env > config > accordion` (#20).
- **Updated Agent Rule (`rules/AGENTS.md`)**:
  - Updated assistant footer instructions and example template to support `<details>` accordion HUD rendering.

### Fixed
- **Accordion Tier Line Break**:
  - Added trailing double spaces (`  `) before `*Tier: ...*` in `formatAccordionHookMarkdown` so the tier label renders cleanly on its own line inside the blockquote (#21).

### Quality & Testing
- Added configuration parsing and precedence tests for `hudFormat` (`test/config.test.ts`), accordion formatting tests (`test/formatter.test.ts`), and hook contract tests (`test/hook-contract.test.ts`).
- Isolated `HOME` and `USERPROFILE` in formatter and hook contract test suites so local developer config files cannot interfere with test runs.

## [v0.2.0] - 2026-11-27

### Added
- **Smart Signal Mode (`smart`) & Selectable Signal Display**:
  - Introduced `smart` mode as default alongside `threshold` (fixed cutoff) mode, applied consistently across both the PreInvocation chat HUD and the CLI table (#15).
  - **Pace-Aware Continuous Model for `1w` (weekly) Quotas**: Calculates smoothed consumption pace `P = (U + W0) / (e + W0)` with initial warmup buffer `W0 = 15` and HoldRatio `(R / P) / r_t` to prevent abrupt color jumps at cycle boundaries (`HoldRatio >= 0.90` 🟢, `>= 0.60` 🟡, `< 0.60` or empty 🔴).
  - **Flexible Configuration Support**:
    - CLI option: `--signal <smart|threshold>` (supports `--signal=<mode>` as well).
    - Environment variable: `AGQ_SIGNAL_MODE`.
    - Persistent configuration file: `~/.gemini/config/agq-hud.json` (`{ "signalMode": "smart" }`).
    - Precedence: CLI option > environment variable > config file > `smart` (default).

### Changed
- **Unified 3-Tier Status Badges**:
  - Replaced `⚠️` with 🟢 / 🟡 / 🔴 across both `smart` and `threshold` modes.
  - Standardized fixed threshold boundaries: `>= 60%` 🟢, `25% <= R < 60%` 🟡, `< 25%` 🔴 (applied to `5h` burst buckets, buckets without reset timing, and full `threshold` mode).
  - Unified terminal ANSI color code for 🟡 to yellow (`\x1b[33m`).

### Quality & Testing
- Added unit tests for signal mode resolution precedence and config loading (`test/config.test.ts`).
- Added tests for continuous HoldRatio calculations, weekly vs 5h badge assignments, and CLI/hook formatting consistency (`test/formatter.test.ts`).
- Isolated process-level environment variables (`AGQ_HUD_FORMAT`, `AGQ_SHOW_ALL`, `AGQ_SIGNAL_MODE`) in test suites to prevent developer environment leakage.

## [v0.1.1] - 2026-11-27

### Fixed
- **Antigravity Hub Process Detection (`daemon/hub_<port>.json`)**:
  - Added fallback detection reading `csrfToken` and `httpPort` from `daemon/hub_<port>.json` (`ANTIGRAVITY_APP_DATA_DIR/daemon` or `~/.gemini/antigravity/daemon`) for Antigravity `2.34.0+` / `2.35.2` hub processes that no longer pass `--csrf_token` on the command line (#17).
  - Supports both `--hub-port` flag lookup and exact PID matching across `daemon/hub_*.json`, with port range validation (`1..65535`).
  - Added `-a` to `lsof` in `findUnixListeningPorts` so only the target process's listening sockets are probed, and included `agy` processes in Unix process discovery.

### Documentation & Maintenance
- Updated `README.md` and `README.ja.md` with latest features, uninstallation, and disabling instructions (#13, #14).
- Added AI Review Status Sync workflow (#16).

## [v0.1.0] - 2026-11-08

### Added
- **Dual Quota Limit Visibility (5h Burst & Weekly Limits)**:
  - Communicates directly with Antigravity's `RetrieveUserQuotaSummary` RPC to track both short-term 5-hour rolling limits and 1-week limits simultaneously.
  - Independent reset countdown timers for both 5h and weekly quotas.
- **Ultra-Compact Single-Line Chat HUD**:
  - Automatically identifies the active conversation model and displays a clean, single-line quota badge to avoid cluttering chat history.
  - Supports `--all` (or `AGQ_SHOW_ALL=1`) and `AGQ_HUD_FORMAT=table` for full overview tables when desired.
- **Response Footer Rule (`rules/AGENTS.md`)**:
  - Automatically appends the model quota HUD badge to the bottom of assistant responses without needing to open accordion UI.
- **Automated Release Skills & Workflows**:
  - Added `prepare-release` and `publish-release` skills and GitHub Actions CI workflow.

### Changed
- **CLI Command Unification**:
  - Unified the standalone executable command name to `agq-hud` to avoid future name collisions with official Antigravity tools.

### Fixed
- **Language Server Compatibility**:
  - Fixed metadata field serialization to prevent `language_server` scrubber crashes while ensuring HUD renders reliably in chat.
- **Plugin Rule Auto-Discovery**:
  - Renamed plugin rule to `rules/AGENTS.md` conforming to Antigravity's plugin discovery convention.

### Quality & Testing
- Integrated TypeScript-ESLint with strict code quality rules.
- Added comprehensive contract tests for hook payloads, CLI flags, package binary exports, and rule file conformance.

## [v0.0.1] - 2026-11-08

### Added
- **Initial release of official Antigravity 2.0 / CLI / IDE plugin**:
  - Full compliance with `plugin.json` and `hooks.json` specifications.
- **Zero-token inline chat HUD (`PreInvocation` hook)**:
  - Graphical quota gauge display (`████████░░`) rendered via `metadata.user_markdown`.
  - Zero prompt token overhead with `systemMessage: ""` (zero token consumption).
  - Automatic active model highlighting with target emoji (🎯).
- **Standalone CLI tool (`agq` / `agq-hud`)**:
  - Real-time remaining quota and reset countdown table in terminal.
  - `-v` / `--verbose`: Detailed breakdown including Low / Medium / High model variants.
  - `--json`: Machine-readable JSON output for scripting and tooling.
  - `-V` / `--version`: Version information.
- **Zero external runtime dependencies & fast startup**:
  - Bundled into a standalone executable (`bin/agq.cjs`) using `esbuild`.
  - Runs in milliseconds on standard Node.js without npm dependency bloat.
- **Cross-platform auto-discovery**:
  - Auto-detection of environment variables (`ANTIGRAVITY_LS_ADDRESS`, `ANTIGRAVITY_CSRF_TOKEN`).
  - Automatic detection of running `language_server` processes and listening ports across Windows, macOS, and Linux.
