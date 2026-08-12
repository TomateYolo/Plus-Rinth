<template>
	<NewModal ref="modal" :header="formatMessage(messages.header)" max-width="560px" scrollable>
		<div class="flex flex-col gap-4">
			<span v-if="instanceName" class="text-sm text-secondary">{{ instanceName }}</span>

			<div v-if="favoritesEnabled" class="flex flex-col gap-2">
				<button
					class="flex w-fit cursor-pointer items-center gap-2 rounded-full border border-solid border-surface-5 bg-surface-4 px-3 py-1.5 text-sm font-semibold text-primary"
					@click="showFavoritesPicker = !showFavoritesPicker"
				>
					<HeartIcon class="size-4" />
					{{ formatMessage(messages.chooseFromFavorites, { count: compatibleFavorites.length }) }}
				</button>

				<div v-if="showFavoritesPicker" class="flex flex-col gap-2">
					<div v-if="foldersEnabled" class="flex items-center gap-2">
						<label class="text-sm text-secondary" for="cart-favorites-folder-filter">
							{{ formatMessage(messages.folderLabel) }}
						</label>
						<Combobox
							id="cart-favorites-folder-filter"
							:model-value="selectedFavoriteFolder"
							:options="favoriteFolderOptions"
							class="!w-[13rem]"
							@update:model-value="(val) => (selectedFavoriteFolder = val as string)"
						/>
					</div>
					<p v-if="compatibleFavorites.length === 0" class="text-sm text-secondary">
						{{ formatMessage(messages.noCompatibleFavorites) }}
					</p>
					<div
						v-for="fav in compatibleFavorites"
						:key="fav.project_id"
						class="flex items-center justify-between gap-2 rounded-lg bg-surface-2 p-2"
					>
						<div class="flex items-center gap-2">
							<img v-if="fav.icon_url" :src="fav.icon_url" class="size-8 rounded" alt="" />
							<span class="text-sm font-semibold text-contrast">{{ fav.title }}</span>
						</div>
						<button
							class="cursor-pointer rounded-full p-2 text-secondary hover:bg-surface-3 disabled:cursor-not-allowed disabled:opacity-50"
							:disabled="addingFavoriteId === fav.project_id"
							@click="addFavoriteFromModal(fav.project_id)"
						>
							<SpinnerIcon v-if="addingFavoriteId === fav.project_id" class="size-4 animate-spin" />
							<PlusIcon v-else class="size-4" />
						</button>
					</div>
				</div>
			</div>

			<p v-if="instanceInstallQueue.queuedCount.value === 0" class="text-secondary">
				{{ formatMessage(messages.emptyCart) }}
			</p>

			<template v-else>
				<div class="flex items-center gap-2">
					<label class="text-sm text-secondary" for="cart-category-filter">
						{{ formatMessage(messages.filterByCategory) }}
					</label>
					<Combobox
						:model-value="selectedCategory"
						:options="categoryOptions"
						show-icon-in-selected
						class="!w-[13rem]"
						@update:model-value="(val) => (selectedCategory = val as string)"
					/>
				</div>

				<p v-if="filteredPlans.length === 0" class="text-secondary">
					{{ formatMessage(messages.noModsInCategory) }}
				</p>

				<div
					v-for="[categoryLabel, plans] in groupedByCategory"
					:key="categoryLabel"
					class="flex flex-col gap-2"
				>
					<h2 class="m-0 flex items-center gap-1.5 text-sm font-semibold text-contrast">
						<component :is="getTagIcon(categoryLabel)" class="size-4 shrink-0" />
						{{ categoryLabel }} ({{ plans.length }})
					</h2>
					<div
						v-for="plan in plans"
						:key="plan.projectId"
						class="flex items-center justify-between gap-2 rounded-lg bg-surface-2 p-2"
					>
						<div class="flex items-center gap-2">
							<img
								v-if="plan.project.icon_url"
								:src="plan.project.icon_url"
								class="size-8 rounded"
								alt=""
							/>
							<router-link
								:to="{
									path: `/project/${plan.project.slug ?? plan.projectId}`,
									query: instanceId ? { i: instanceId } : undefined,
								}"
								class="text-lg font-semibold text-contrast hover:underline"
								@click="modal?.hide()"
							>
								{{ plan.project.title ?? plan.project.name }}
							</router-link>
							<span v-if="plan.versionNumber" class="text-sm text-secondary">
								{{ plan.versionNumber }}
							</span>
						</div>
						<div class="flex items-center gap-1">
							<button
								v-if="favoritesEnabled"
								class="cursor-pointer rounded-full p-2 text-secondary hover:bg-surface-3"
								@click="
									favorites.toggleFavorite({
										id: plan.projectId,
										slug: plan.project.slug,
										title: plan.project.title ?? plan.project.name ?? plan.projectId,
										icon_url: plan.project.icon_url,
										categories: withLoaderTag(plan.project.categories),
									})
								"
							>
								<HeartIcon
									class="size-4"
									:class="favorites.isFavorite(plan.projectId) ? 'fill-current text-red' : ''"
								/>
							</button>
							<button
								class="cursor-pointer rounded-full p-2 text-secondary hover:bg-surface-3"
								@click="instanceInstallQueue.removeQueuedInstall(plan.projectId)"
							>
								<TrashIcon class="size-4" />
							</button>
						</div>
					</div>
				</div>
			</template>
		</div>

		<template v-if="instanceInstallQueue.queuedCount.value > 0" #actions>
			<div class="flex flex-wrap items-center gap-3">
				<button
					class="flex cursor-pointer items-center gap-2 rounded-full border border-solid border-green bg-brand-highlight px-4 py-2 font-semibold text-brand disabled:cursor-not-allowed disabled:opacity-50"
					:disabled="instanceInstallQueue.isInstallingQueuedInstalls.value || isInstallingFiltered"
					@click="installAll"
				>
					<SpinnerIcon
						v-if="instanceInstallQueue.isInstallingQueuedInstalls.value"
						class="animate-spin"
					/>
					<PlusIcon v-else />
					{{
						formatMessage(messages.installAll, { count: instanceInstallQueue.queuedCount.value })
					}}
				</button>
				<button
					v-if="selectedCategory !== ALL_CATEGORIES_VALUE"
					class="flex cursor-pointer items-center gap-2 rounded-full border border-solid border-surface-5 bg-surface-4 px-4 py-2 font-semibold text-primary disabled:cursor-not-allowed disabled:opacity-50"
					:disabled="isInstallingFiltered || filteredPlans.length === 0"
					@click="installFiltered"
				>
					<SpinnerIcon v-if="isInstallingFiltered" class="animate-spin" />
					<PlusIcon v-else />
					{{
						formatMessage(messages.installFiltered, {
							category: selectedCategory,
							count: filteredPlans.length,
						})
					}}
				</button>
				<span
					v-if="instanceInstallQueue.isInstallingQueuedInstalls.value || isInstallingFiltered"
					class="text-secondary"
				>
					{{ installProgress.completed }} / {{ installProgress.total }}
				</span>
				<button
					class="cursor-pointer text-secondary hover:text-primary"
					@click="instanceInstallQueue.clearQueuedInstalls()"
				>
					{{ formatMessage(messages.clearCart) }}
				</button>
			</div>
		</template>
	</NewModal>
</template>

<script setup lang="ts">
import {
	getLoaderIcon,
	getTagIcon,
	HeartIcon,
	PlusIcon,
	SpinnerIcon,
	TrashIcon,
} from '@modrinth/assets'
import { Combobox, type ComboboxOption, defineMessages, NewModal, useVIntl } from '@modrinth/ui'
import { computed, ref, watch } from 'vue'

import { addFavoriteToQueue } from '@/helpers/favorite-install'
import { upsert_content_category_history } from '@/helpers/instance'
import { injectContentInstall } from '@/providers/content-install'
import { injectFavorites } from '@/providers/favorites'
import { injectInstanceInstallQueue } from '@/providers/instance-install-queue'
import { usePluginsStore } from '@/store/plugins'

const props = defineProps<{
	instanceId: string | null
	instanceName?: string | null
	instanceLoader?: string | null
	instanceGameVersion?: string | null
}>()

const { formatMessage } = useVIntl()

const messages = defineMessages({
	header: {
		id: 'app.cart-modal.header',
		defaultMessage: 'Mod cart',
	},
	chooseFromFavorites: {
		id: 'app.cart-modal.choose-from-favorites',
		defaultMessage: 'Choose from my favorites ({count})',
	},
	folderLabel: {
		id: 'app.cart-modal.folder-label',
		defaultMessage: 'Folder',
	},
	allFavoritesOption: {
		id: 'app.cart-modal.all-favorites-option',
		defaultMessage: 'All favorites',
	},
	noCompatibleFavorites: {
		id: 'app.cart-modal.no-compatible-favorites',
		defaultMessage: 'No compatible favorites available to add.',
	},
	emptyCart: {
		id: 'app.cart-modal.empty-cart',
		defaultMessage:
			'The cart is empty. Go back to the "Browse" page and turn on cart mode to add mods.',
	},
	filterByCategory: {
		id: 'app.cart-modal.filter-by-category',
		defaultMessage: 'Filter by category',
	},
	noModsInCategory: {
		id: 'app.cart-modal.no-mods-in-category',
		defaultMessage: 'No mods in this category.',
	},
	uncategorizedLabel: {
		id: 'app.cart-modal.uncategorized',
		defaultMessage: 'Uncategorized',
	},
	installAll: {
		id: 'app.cart-modal.install-all',
		defaultMessage: 'Install all ({count})',
	},
	installFiltered: {
		id: 'app.cart-modal.install-filtered',
		defaultMessage: 'Install "{category}" ({count})',
	},
	clearCart: {
		id: 'app.cart-modal.clear-cart',
		defaultMessage: 'Clear cart',
	},
	allCategoriesOption: {
		id: 'app.cart-modal.all-categories-option',
		defaultMessage: 'All ({count})',
	},
})

const modal = ref<InstanceType<typeof NewModal>>()
const instanceInstallQueue = injectInstanceInstallQueue()
const favorites = injectFavorites()
const { install: installVersion } = injectContentInstall()

// A queued plan's project categories can come from a plain project fetch, which — unlike Browse's
// search results — never includes the loader. Without it, the favorite never matches any loader
// tab on the Favoris page and looks like it silently failed to be added.
function withLoaderTag(categories: string[] | undefined): string[] {
	const list = categories ?? []
	const loader = props.instanceLoader
	return loader && !list.includes(loader) ? [...list, loader] : list
}
const pluginsStore = usePluginsStore()
const favoritesEnabled = pluginsStore.isFeatureEnabled('favorites')
const foldersEnabled = pluginsStore.isFeatureEnabled('favorite_folders')

watch(
	() => props.instanceId,
	(id) => instanceInstallQueue.setInstance(id),
	{ immediate: true },
)

const showFavoritesPicker = ref(false)

const ALL_FAVORITE_FOLDERS_VALUE = '__all__'
const selectedFavoriteFolder = ref(ALL_FAVORITE_FOLDERS_VALUE)

const favoriteFolderOptions = computed<ComboboxOption<string>[]>(() => [
	{ value: ALL_FAVORITE_FOLDERS_VALUE, label: formatMessage(messages.allFavoritesOption) },
	...favorites.folders.value.map((folder) => ({ value: folder.id, label: folder.name })),
])

const compatibleFavorites = computed(() => {
	if (!props.instanceLoader) return []
	let list = favorites.favorites.value.filter(
		(fav) =>
			fav.categories.includes(props.instanceLoader as string) &&
			!instanceInstallQueue.queuedProjectIds.value.has(fav.project_id),
	)
	if (foldersEnabled && selectedFavoriteFolder.value !== ALL_FAVORITE_FOLDERS_VALUE) {
		list = list.filter((fav) => fav.folder_id === selectedFavoriteFolder.value)
	}
	return list
})

const addingFavoriteId = ref<string | null>(null)

async function addFavoriteFromModal(projectId: string) {
	if (!props.instanceId) return

	addingFavoriteId.value = projectId
	try {
		await addFavoriteToQueue(
			projectId,
			{ gameVersion: props.instanceGameVersion, loader: props.instanceLoader },
			instanceInstallQueue.queue,
		)
	} catch (err) {
		console.error('Failed to add favorite to cart', projectId, err)
	} finally {
		addingFavoriteId.value = null
	}
}

const UNCATEGORIZED_LABEL = computed(() => formatMessage(messages.uncategorizedLabel))
const ALL_CATEGORIES_VALUE = '__all__'

const selectedCategory = ref(ALL_CATEGORIES_VALUE)

function isLoaderCategory(tag: string): boolean {
	return !!getLoaderIcon(tag)
}

const availableCategories = computed(() => {
	const categories = new Set<string>()
	for (const plan of instanceInstallQueue.queuedPlans.value) {
		for (const category of plan.project.categories ?? []) {
			categories.add(category)
		}
	}
	const all = Array.from(categories)
	const contentCategories = all
		.filter((category) => !isLoaderCategory(category))
		.sort((a, b) => a.localeCompare(b))
	const loaderCategories = all
		.filter((category) => isLoaderCategory(category))
		.sort((a, b) => a.localeCompare(b))
	return [...contentCategories, ...loaderCategories]
})

const categoryOptions = computed<ComboboxOption<string>[]>(() => [
	{
		value: ALL_CATEGORIES_VALUE,
		label: formatMessage(messages.allCategoriesOption, {
			count: instanceInstallQueue.queuedCount.value,
		}),
	},
	...availableCategories.value.map((category) => ({
		value: category,
		label: category,
		icon: getTagIcon(category),
	})),
])

const filteredPlans = computed(() => {
	if (selectedCategory.value === ALL_CATEGORIES_VALUE) {
		return instanceInstallQueue.queuedPlans.value
	}
	return instanceInstallQueue.queuedPlans.value.filter((plan) =>
		plan.project.categories?.includes(selectedCategory.value),
	)
})

const groupedByCategory = computed(() => {
	const groups = new Map<string, typeof filteredPlans.value>()
	for (const plan of filteredPlans.value) {
		const label = plan.project.categories?.[0] ?? UNCATEGORIZED_LABEL.value
		if (!groups.has(label)) {
			groups.set(label, [])
		}
		groups.get(label)!.push(plan)
	}
	return groups
})

const installProgress = ref({ completed: 0, total: 0 })

async function recordCategoryHistory(plan: (typeof filteredPlans.value)[number]) {
	if (!props.instanceId) return

	try {
		await upsert_content_category_history(
			props.instanceId,
			plan.projectId,
			plan.project.categories ?? [],
			plan.versionNumber ?? null,
		)
	} catch (err) {
		console.error('Failed to record category history for', plan.projectId, err)
	}
}

async function installAll() {
	if (!props.instanceId) return
	const instanceId = props.instanceId

	const total = instanceInstallQueue.queuedPlans.value.length
	installProgress.value = { completed: 0, total }

	await instanceInstallQueue.flushQueuedInstalls(async (plan) => {
		await installVersion(plan.projectId, plan.versionId, instanceId, 'Cart')
		await recordCategoryHistory(plan)
		installProgress.value = {
			completed: installProgress.value.completed + 1,
			total,
		}
	})
}

const isInstallingFiltered = ref(false)

async function installFiltered() {
	if (!props.instanceId) return
	const instanceId = props.instanceId

	const targetPlans = filteredPlans.value
	if (targetPlans.length === 0) return

	isInstallingFiltered.value = true
	installProgress.value = { completed: 0, total: targetPlans.length }
	try {
		for (const plan of targetPlans) {
			try {
				await installVersion(plan.projectId, plan.versionId, instanceId, 'Cart')
				await recordCategoryHistory(plan)
			} finally {
				instanceInstallQueue.removeQueuedInstall(plan.projectId)
				installProgress.value = {
					completed: installProgress.value.completed + 1,
					total: targetPlans.length,
				}
			}
		}
	} finally {
		isInstallingFiltered.value = false
	}
}

defineExpose({
	show: () => modal.value?.show(),
	hide: () => modal.value?.hide(),
})
</script>
