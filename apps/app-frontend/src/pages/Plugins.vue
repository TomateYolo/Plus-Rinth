<script setup lang="ts">
import { CodeIcon, PackagePlusIcon, PlugIcon, TrashIcon } from '@modrinth/assets'
import { ButtonStyled, defineMessages, useVIntl } from '@modrinth/ui'
import { open } from '@tauri-apps/plugin-dialog'
import { openUrl } from '@tauri-apps/plugin-opener'
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { useExtensionsStore } from '@/store/extensions'
import { PLUGIN_REGISTRY } from '@/store/plugins'

const GITHUB_URL = 'https://github.com/TomateYolo'

const router = useRouter()
const { formatMessage } = useVIntl()
const extensionsStore = useExtensionsStore()

const messages = defineMessages({
	title: {
		id: 'app.plugins.list.title',
		defaultMessage: 'Plugins',
	},
	description: {
		id: 'app.plugins.list.description',
		defaultMessage: 'Enable or disable the features added to this fork.',
	},
	addPluginButton: {
		id: 'app.plugins.list.add-plugin-button',
		defaultMessage: 'Add a plugin',
	},
	addPluginHint: {
		id: 'app.plugins.list.add-plugin-hint',
		defaultMessage: 'Choose a plugin .zip file — it must contain a manifest.json at its root.',
	},
	addPluginError: {
		id: 'app.plugins.list.add-plugin-error',
		defaultMessage: 'Failed to install plugin: {error}',
	},
	githubLink: {
		id: 'app.plugins.list.github-link',
		defaultMessage: 'View on GitHub',
	},
	installedPluginsHeading: {
		id: 'app.plugins.list.installed-heading',
		defaultMessage: 'Installed plugins',
	},
	pluginVersion: {
		id: 'app.plugins.list.version',
		defaultMessage: 'v{version}',
	},
	pluginLoadError: {
		id: 'app.plugins.list.load-error',
		defaultMessage: 'Failed to load: {error}',
	},
	uninstallTooltip: {
		id: 'app.plugins.list.uninstall-tooltip',
		defaultMessage: 'Uninstall plugin',
	},
})

const isInstalling = ref(false)
const installError = ref<string | null>(null)

async function handleAddPlugin() {
	installError.value = null
	const result = await open({
		multiple: false,
		filters: [{ name: 'Plugin', extensions: ['zip'] }],
	})
	if (!result) return

	const path = typeof result === 'string' ? result : ((result as { path?: string }).path ?? null)
	if (!path) return

	isInstalling.value = true
	try {
		await extensionsStore.install(path)
	} catch (err) {
		installError.value = err instanceof Error ? err.message : String(err)
	} finally {
		isInstalling.value = false
	}
}

async function handleUninstall(id: string) {
	await extensionsStore.uninstall(id)
}
</script>

<template>
	<div class="flex flex-col gap-4 p-6">
		<div class="flex items-center justify-between gap-2">
			<h1 class="m-0 text-xl font-bold text-contrast">{{ formatMessage(messages.title) }}</h1>
			<button
				class="flex w-fit cursor-pointer items-center gap-1.5 text-sm text-secondary hover:text-contrast"
				@click="openUrl(GITHUB_URL)"
			>
				<CodeIcon class="size-4" />
				{{ formatMessage(messages.githubLink) }}
			</button>
		</div>
		<p class="text-secondary">{{ formatMessage(messages.description) }}</p>

		<div class="flex flex-col gap-2">
			<button
				v-for="plugin in PLUGIN_REGISTRY"
				:key="plugin.id"
				class="flex cursor-pointer items-center gap-3 rounded-xl border border-solid border-surface-5 bg-surface-2 p-4 text-left transition-colors hover:bg-surface-3"
				@click="router.push(`/plugins/${plugin.id}`)"
			>
				<div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-4">
					<PlugIcon class="size-5 text-secondary" />
				</div>
				<div class="flex flex-col gap-0.5">
					<span class="font-semibold text-contrast">{{ formatMessage(plugin.nameMessage) }}</span>
					<span class="text-sm text-secondary">{{ formatMessage(plugin.descriptionMessage) }}</span>
				</div>
			</button>
		</div>

		<template v-if="extensionsStore.manifests.length > 0">
			<h2 class="m-0 text-sm font-semibold text-contrast">
				{{ formatMessage(messages.installedPluginsHeading) }}
			</h2>
			<div class="flex flex-col gap-2">
				<div
					v-for="manifest in extensionsStore.manifests"
					:key="manifest.id"
					class="flex items-center gap-3 rounded-xl border border-solid border-surface-5 bg-surface-2 p-4"
				>
					<div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-4">
						<PlugIcon class="size-5 text-secondary" />
					</div>
					<div class="flex flex-1 flex-col gap-0.5">
						<span class="flex items-center gap-2 font-semibold text-contrast">
							{{ manifest.name }}
							<span class="text-xs font-normal text-secondary">
								{{ formatMessage(messages.pluginVersion, { version: manifest.version }) }}
							</span>
						</span>
						<span class="text-sm text-secondary">{{ manifest.description }}</span>
						<span v-if="extensionsStore.loaded[manifest.id]?.error" class="text-sm text-red">
							{{
								formatMessage(messages.pluginLoadError, {
									error: extensionsStore.loaded[manifest.id]!.error,
								})
							}}
						</span>
					</div>
					<ButtonStyled type="transparent" color="red" circular>
						<button
							v-tooltip="formatMessage(messages.uninstallTooltip)"
							@click="handleUninstall(manifest.id)"
						>
							<TrashIcon class="size-4" />
						</button>
					</ButtonStyled>
				</div>
			</div>
		</template>

		<div class="flex flex-col gap-2">
			<ButtonStyled type="outlined">
				<button :disabled="isInstalling" @click="handleAddPlugin">
					<PackagePlusIcon class="size-4" />
					{{ formatMessage(messages.addPluginButton) }}
				</button>
			</ButtonStyled>
			<p class="text-sm text-secondary">{{ formatMessage(messages.addPluginHint) }}</p>
			<p v-if="installError" class="text-sm text-red">
				{{ formatMessage(messages.addPluginError, { error: installError }) }}
			</p>
		</div>
	</div>
</template>
