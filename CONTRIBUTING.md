# Contributing to the OpenCode Infinite plugin

This repository is the OpenCode Infinite plugin: the recovery engine (WARP, Tor, proxies, Auto)
packaged for a normal OpenCode install — CLI/TUI, server and Desktop. The Rune and Electron
desktop apps live frozen on the [`desktop`](../../-/tree/desktop) branch and are not developed here.

## Layout

| Path | What it is |
|---|---|
| `plugin/src/` | server half (retry hook, events, `/infinite`) and TUI half |
| `plugin/gui/` | OpenCode Desktop GUI half — CommonJS, described by `plugin.toml` |
| `plugin/sidecar/` | `infinite-sidecar`: the Rust sidecar, plus the engine vendored in `vendor/infinite-core` and `vendor/infinite-tokens` |
| `plugin/native/` | DeepAI native addon |
| `plugin/test/` | bun tests |
| `plugin/install.ps1`, `plugin/install-release.ps1` | Windows installers (`-Run` starts opencode afterwards) |
| `plugin/install.sh`, `plugin/install-release.sh` | POSIX installers for Linux/macOS (`--run`, `--smoke`, `--skip-build`) |
| `agents/` | `AGENTS.md` presets the installer ships |
| `plugin-update.json`, `.sig` | signed auto-update manifest; fetched by the plugin from `main` |

## Before opening a merge request

```sh
cd plugin && bun test                          # plugin half
cd plugin/sidecar && cargo test --locked      # sidecar
```

A full source install (builds the sidecar in release mode and registers the plugin) is:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\plugin\install.ps1 -Run
```

On Linux/macOS the same steps run through the POSIX installers (install layout:
`${XDG_DATA_HOME:-~/.local/share}/opencode-infinite-plugin`; state in
`~/.config/opencode-infinite-plugin`):

```sh
sh plugin/install.sh --run            # or: sh plugin/install.sh --smoke
cd plugin/sidecar && cargo test --locked && cargo build --release --locked
```

CI runs `bun test` and `cargo test --locked` on the Linux selfhosted runner, builds the
Linux release sidecar on tags/web, and keeps a manual, `allow_failure` macOS job ready
for when a `macos`-tagged runner exists.

Both checks run in CI on merge requests (`bun test` and `cargo test --locked`).

This GitHub copy also runs `.github/workflows/ci.yml` on pushes to `main`, pull requests, release tags, and manual dispatch. It runs the Bun and locked Cargo tests and validates an unsigned release-package dry run; it does not publish artifacts or use release credentials.

## What a merge request needs

- The change and the reason, in the description.
- A README update when a command, mode, port or behaviour changes.
- Do not bump the version or touch `plugin-update.json` by hand: the manifest is signed by the
  release key, and `plugin/scripts/sign-update.mjs` writes both files at release time.
- Keep lines in `.ps1` files PowerShell 5.1 compatible (`#requires -Version 5.1`).

## Release

`plugin/scripts/package-release.mjs` does the packaging that used to be manual: it builds
`opencode-infinite-plugin-<version>.zip` with the same layout as the published releases
(`agents/` + `plugin/`), refreshes the `SHA256SUMS` line, signs `plugin-update.json(.sig)`
via `sign-update.mjs`, and — only with `--publish` — uploads the zip to the GitLab package
registry and creates the `plugin-v<version>` release.

1. Bump the version in all three places (the signer refuses a mismatch):
   `plugin/package.json`, `VERSION` in `plugin/gui/update.js`, `version` in `plugin/gui/plugin.toml`.
2. Make sure the git-ignored binaries are present (`plugin/sidecar/bin/`, the DeepAI `.node` addon):
   run `plugin/install.ps1` to build/stage them. The script stops with a clear error if one is missing,
   unless you pass `--allow-missing-binaries`.
3. Run it (the release key comes from `--key`, `OPENCODE_INFINITE_RELEASE_KEY`, or
   `~/.config/opencode-infinite/plugin-release-key.pem`; `--no-sign` skips signing on purpose):

   ```sh
   node plugin/scripts/package-release.mjs            # pack + SHA256SUMS + sign, local files only
   node plugin/scripts/package-release.mjs --publish  # same, plus registry upload + GitLab release
   ```

4. Commit `plugin-update.json`, `plugin-update.json.sig` and `SHA256SUMS`, tag `plugin-v<version>`,
   and push. `--publish` needs `GITLAB_TOKEN` in the environment. `--version x.y.z` overrides
   `package.json`, `--out-dir <dir>` writes the artifacts outside the repo root, and
   `--description "..."` sets the release notes.

## Reporting bugs

Use the issue template. A report without the plugin version, the connection mode (`/infinite status`
shows it) and the sidecar log is hard to act on:

- state and logs: `%APPDATA%\opencode-infinite-plugin` on Windows, `~/.config/opencode-infinite-plugin` elsewhere
- the same action without the plugin (or with `/infinite off`) tells us whether the plugin is involved

## License

GPL-3.0-only. By contributing you agree that your contribution is licensed the same way.
