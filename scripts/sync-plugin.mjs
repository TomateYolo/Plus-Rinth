#!/usr/bin/env node
// Copies a plugin's source folder from plugins/<name>/ straight into the app's installed
// extensions directory, skipping the zip-and-install-through-the-UI flow during development.
//
// Usage:
//   node scripts/sync-plugin.mjs <plugin-name>   # sync one plugin
//   node scripts/sync-plugin.mjs                 # sync every plugin under plugins/

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const pluginsDir = join(import.meta.dirname, '..', 'plugins')

function extensionsDir() {
	if (process.platform === 'win32') {
		return join(process.env.APPDATA ?? join(homedir(), 'AppData', 'Roaming'), 'ModrinthAppFork', 'extensions')
	}
	if (process.platform === 'darwin') {
		return join(homedir(), 'Library', 'Application Support', 'ModrinthAppFork', 'extensions')
	}
	return join(homedir(), '.local', 'share', 'ModrinthAppFork', 'extensions')
}

function syncOne(folderName) {
	const srcDir = join(pluginsDir, folderName)
	const manifestPath = join(srcDir, 'manifest.json')
	if (!existsSync(manifestPath)) {
		console.error(`Skipping "${folderName}": no manifest.json found`)
		return
	}

	const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
	const destDir = join(extensionsDir(), manifest.id)

	rmSync(destDir, { recursive: true, force: true })
	mkdirSync(destDir, { recursive: true })
	cpSync(srcDir, destDir, { recursive: true })

	console.log(`Synced "${manifest.name}" (${manifest.id}) -> ${destDir}`)
}

const requested = process.argv[2]
if (requested) {
	syncOne(requested)
} else {
	for (const entry of readdirSync(pluginsDir, { withFileTypes: true })) {
		if (entry.isDirectory()) syncOne(entry.name)
	}
}

console.log('Done. Reload the app (dev mode) or relaunch the built app to pick up changes.')
