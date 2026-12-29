#!/usr/bin/env bun
import { cp, mkdir, rm, writeFile } from "node:fs/promises"
import { existsSync } from "node:fs"
import path from "node:path"

const root = path.resolve(import.meta.dir, "..")
const repoRoot = path.resolve(root, "..")
const pluginSource = path.join(repoRoot, "plugin")

const targetFlagIdx = process.argv.indexOf("--target")
const targetDir =
  targetFlagIdx !== -1 && process.argv[targetFlagIdx + 1]
    ? path.resolve(root, process.argv[targetFlagIdx + 1])
    : path.join(root, "dist", "rune")
const bundledDir = path.join(targetDir, "plugins", "opencode-infinite")

if (!existsSync(pluginSource)) {
  throw new Error(`Plugin source not found: ${pluginSource}`)
}

await mkdir(path.dirname(bundledDir), { recursive: true })
await rm(bundledDir, { recursive: true, force: true })
await cp(pluginSource, bundledDir, {
  recursive: true,
  filter(source) {
    const rel = path.relative(pluginSource, source)
    if (!rel) return true
    if (rel === "node_modules" || rel.startsWith(`node_modules${path.sep}`)) return false
    if (rel === ".git" || rel.startsWith(`.git${path.sep}`)) return false
    if (rel === "test" || rel.startsWith(`test${path.sep}`)) return false
    return true
  },
})

const packageJson = JSON.parse(await Bun.file(path.join(pluginSource, "package.json")).text())
const manifest = {
  id: "opencode-infinite",
  name: "OpenCode Infinite",
  pluginVersion: packageJson.version,
  appIntegration: "native-infinite-plus-bundled-plugin",
  bundledAt: new Date().toISOString(),
  source: "https://gitlab.com/jekooo/opencode-infinite/-/tree/desktop",
  note: "The Rune app keeps its native Infinite engine. This directory contains the matching plugin for CLI/TUI/GUI surfaces and future plugin activation.",
}
await writeFile(path.join(bundledDir, "bundle-manifest.json"), JSON.stringify(manifest, null, 2) + "\n")
console.log(`[bundle-infinite-plugin] staged plugin v${packageJson.version} at ${path.relative(root, bundledDir)}`)
