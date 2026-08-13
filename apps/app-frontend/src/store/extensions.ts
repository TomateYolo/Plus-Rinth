import type { ContentItem } from '@modrinth/ui'
import { convertFileSrc } from '@tauri-apps/api/core'
import { defineStore } from 'pinia'
import * as vue from 'vue'
import { type Component, markRaw } from 'vue'

import {
	type ExtensionManifest,
	get_extension_entry_path,
	install_extension_from_zip,
	list_extensions,
	uninstall_extension,
} from '@/helpers/extensions'
import { get_content_items, list as list_instances } from '@/helpers/instance'
import { get_logs, get_output_by_filename } from '@/helpers/logs.js'
import type { GameInstance } from '@/helpers/types'
import router from '@/routes'

export interface ExtensionLogEntry {
	filename: string
	log_type: string
	output?: string | null
}

export interface ExtensionNavEntry {
	extensionId: string
	path: string
	navLabel: string
}

export interface RegisterPageOptions {
	path: string
	name: string
	navLabel: string
	component: Component
}

export interface ExtensionApi {
	// Extensions receive Vue's primitives here instead of importing 'vue' themselves, since a
	// dynamically loaded module has no bundler to resolve bare specifiers like "vue" for it.
	vue: typeof vue
	registerPage(options: RegisterPageOptions): void
	// Read-only instance/log access, for extensions like crash analyzers. No write access is
	// exposed here — extensions cannot modify instances, launch the game, or delete logs.
	instances: {
		list(): Promise<GameInstance[]>
		getContentItems(instanceId: string): Promise<ContentItem[]>
	}
	logs: {
		list(instanceId: string): Promise<ExtensionLogEntry[]>
		getOutput(instanceId: string, logType: string, filename: string): Promise<string>
	}
}

export interface LoadedExtension {
	manifest: ExtensionManifest
	navEntries: ExtensionNavEntry[]
	error: string | null
}

export const useExtensionsStore = defineStore('extensions', {
	state: () => ({
		manifests: [] as ExtensionManifest[],
		loaded: {} as Record<string, LoadedExtension>,
		loading: false,
	}),
	getters: {
		navEntries(state): ExtensionNavEntry[] {
			return Object.values(state.loaded).flatMap((ext) => ext.navEntries)
		},
	},
	actions: {
		async refresh() {
			this.manifests = await list_extensions().catch(() => [])
		},

		// Runs every installed extension's entry module. A single broken extension must never
		// prevent the app itself, or the other extensions, from starting.
		async loadAll() {
			this.loading = true
			try {
				await this.refresh()
				for (const manifest of this.manifests) {
					await this.loadOne(manifest)
				}
			} finally {
				this.loading = false
			}
		},

		async loadOne(manifest: ExtensionManifest) {
			const navEntries: ExtensionNavEntry[] = []
			try {
				// Served through Tauri's asset protocol (a real http://asset.localhost URL) rather
				// than a blob:/data: URL — those are unreliable for dynamic import() in the
				// WebView2 engine Tauri uses on Windows, and CSP won't allow 'unsafe-eval' either.
				const entryPath = await get_extension_entry_path(manifest.id)
				const url = convertFileSrc(entryPath)
				const module = await import(/* @vite-ignore */ url)
				const setup = module.default
				if (typeof setup !== 'function') {
					throw new Error('Plugin entry file must have a default export function')
				}

				const api: ExtensionApi = {
					vue,
					registerPage: (options) => {
						router.addRoute({
							path: options.path,
							name: options.name,
							component: markRaw(options.component),
						})
						navEntries.push({
							extensionId: manifest.id,
							path: options.path,
							navLabel: options.navLabel,
						})
					},
					instances: {
						list: () => list_instances(),
						getContentItems: (instanceId) => get_content_items(instanceId),
					},
					logs: {
						list: (instanceId) => get_logs(instanceId, false),
						getOutput: (instanceId, logType, filename) =>
							get_output_by_filename(instanceId, logType, filename),
					},
				}

				await setup(api)
				this.loaded[manifest.id] = { manifest, navEntries, error: null }
			} catch (err) {
				console.error('Failed to load plugin', manifest.id, err)
				this.loaded[manifest.id] = {
					manifest,
					navEntries,
					error: err instanceof Error ? err.message : String(err),
				}
			}
		},

		async install(zipPath: string): Promise<ExtensionManifest> {
			const manifest = await install_extension_from_zip(zipPath)
			await this.refresh()
			await this.loadOne(manifest)
			return manifest
		},

		async uninstall(id: string) {
			await uninstall_extension(id)
			Reflect.deleteProperty(this.loaded, id)
			this.manifests = this.manifests.filter((m) => m.id !== id)
		},
	},
})
