<script setup lang="ts">
import { ArrowLeftIcon } from '@modrinth/assets'
import { defineMessages, Toggle, useVIntl } from '@modrinth/ui'
import { computed } from 'vue'
import { useRouter } from 'vue-router'

import { PLUGIN_REGISTRY, usePluginsStore } from '@/store/plugins'

const props = defineProps<{ id: string }>()

const router = useRouter()
const pluginsStore = usePluginsStore()
const { formatMessage } = useVIntl()

const messages = defineMessages({
	backToPlugins: {
		id: 'app.plugins.detail.back',
		defaultMessage: 'Plugins',
	},
	featuresHeading: {
		id: 'app.plugins.detail.features-heading',
		defaultMessage: 'Features',
	},
	pluginNotFound: {
		id: 'app.plugins.detail.not-found',
		defaultMessage: 'Plugin not found.',
	},
})

const plugin = computed(() => PLUGIN_REGISTRY.find((p) => p.id === props.id))
</script>

<template>
	<div class="flex flex-col gap-4 p-6">
		<button
			class="flex w-fit cursor-pointer items-center gap-1.5 text-sm font-semibold text-secondary hover:text-contrast"
			@click="router.push('/plugins')"
		>
			<ArrowLeftIcon class="size-4" />
			{{ formatMessage(messages.backToPlugins) }}
		</button>

		<template v-if="plugin">
			<h1 class="m-0 text-xl font-bold text-contrast">{{ formatMessage(plugin.nameMessage) }}</h1>
			<p class="text-secondary">{{ formatMessage(plugin.descriptionMessage) }}</p>

			<h2 class="m-0 text-sm font-semibold text-contrast">
				{{ formatMessage(messages.featuresHeading) }}
			</h2>
			<div class="flex flex-col gap-3">
				<div
					v-for="feature in plugin.features"
					:key="feature.key ?? feature.groupId"
					class="flex flex-col gap-2"
				>
					<div class="flex items-center justify-between gap-3 rounded-lg bg-surface-2 p-3">
						<div class="flex flex-col gap-0.5">
							<span class="font-semibold text-contrast">{{
								formatMessage(feature.nameMessage)
							}}</span>
							<span class="text-sm text-secondary">{{
								formatMessage(feature.descriptionMessage)
							}}</span>
						</div>
						<Toggle
							v-if="feature.key"
							:model-value="pluginsStore.isFeatureEnabled(feature.key)"
							@update:model-value="
								(val) => pluginsStore.setFeatureEnabled(feature.key!, val as boolean)
							"
						/>
					</div>

					<div v-if="feature.children" class="flex flex-col gap-2 pl-6">
						<div
							v-for="child in feature.children"
							:key="child.key"
							class="flex items-center justify-between gap-3 rounded-lg bg-surface-1.5 p-3"
						>
							<div class="flex flex-col gap-0.5">
								<span class="text-sm font-semibold text-contrast">{{
									formatMessage(child.nameMessage)
								}}</span>
								<span class="text-xs text-secondary">{{
									formatMessage(child.descriptionMessage)
								}}</span>
							</div>
							<Toggle
								small
								:model-value="pluginsStore.isFeatureEnabled(child.key!)"
								@update:model-value="
									(val) => pluginsStore.setFeatureEnabled(child.key!, val as boolean)
								"
							/>
						</div>
					</div>
				</div>
			</div>
		</template>
		<p v-else class="text-secondary">{{ formatMessage(messages.pluginNotFound) }}</p>
	</div>
</template>
