<script setup lang="ts">
import {
	ArrowLeftIcon,
	CompassIcon,
	FolderIcon,
	getLoaderIcon,
	getTagIcon,
	HeartIcon,
	PlusIcon,
	SearchIcon,
	TrashIcon,
} from '@modrinth/assets'
import {
	Avatar,
	ButtonStyled,
	Checkbox,
	Combobox,
	type ComboboxOption,
	defineMessages,
	StyledInput,
	useVIntl,
} from '@modrinth/ui'
import { convertFileSrc } from '@tauri-apps/api/core'
import { computed, h, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { addFavoriteToQueue } from '@/helpers/favorite-install'
import { list } from '@/helpers/instance'
import type { GameInstance } from '@/helpers/types'
import { injectFavorites } from '@/providers/favorites'
import { injectInstanceInstallQueue } from '@/providers/instance-install-queue'
import { usePluginsStore } from '@/store/plugins'

const router = useRouter()
const { formatMessage } = useVIntl()

const messages = defineMessages({
	title: {
		id: 'app.favorites.title',
		defaultMessage: 'Favorites',
	},
	disabledMessage: {
		id: 'app.favorites.disabled-message',
		defaultMessage: 'This plugin is disabled. Enable it from Plugins to use favorites.',
	},
	myFavoritesToggle: {
		id: 'app.favorites.my-favorites-toggle',
		defaultMessage: 'My favorites',
	},
	foldersToggle: {
		id: 'app.favorites.folders-toggle',
		defaultMessage: 'Folders',
	},
	autoAssignBanner: {
		id: 'app.favorites.auto-assign-banner',
		defaultMessage: 'Upcoming favorites will go into "{name}"',
	},
	goToFolder: {
		id: 'app.favorites.go-to-folder',
		defaultMessage: 'Go to folder',
	},
	discoverMods: {
		id: 'app.favorites.discover-mods',
		defaultMessage: 'Discover mods',
	},
	disableButton: {
		id: 'app.favorites.disable-button',
		defaultMessage: 'Disable',
	},
	chooseInstance: {
		id: 'app.favorites.choose-instance',
		defaultMessage: 'Choose an instance',
	},
	searchFavoritePlaceholder: {
		id: 'app.favorites.search-favorite-placeholder',
		defaultMessage: 'Search a favorite...',
	},
	addToCart: {
		id: 'app.favorites.add-to-cart',
		defaultMessage: 'Add to cart ({count})',
	},
	noFavoritesForLoader: {
		id: 'app.favorites.no-favorites-for-loader',
		defaultMessage:
			'No favorites for this loader. Favorite mods from Browse or the cart (heart icon).',
	},
	noFavoritesMatchSearch: {
		id: 'app.favorites.no-favorites-match-search',
		defaultMessage: 'No favorites match the search.',
	},
	removeFromFavoritesTooltip: {
		id: 'app.favorites.remove-from-favorites-tooltip',
		defaultMessage: 'Remove from favorites',
	},
	newFolderPlaceholder: {
		id: 'app.favorites.new-folder-placeholder',
		defaultMessage: 'Name (e.g. cool 2021 mods)',
	},
	createFolderButton: {
		id: 'app.favorites.create-folder-button',
		defaultMessage: 'Create a folder',
	},
	noFoldersYet: {
		id: 'app.favorites.no-folders-yet',
		defaultMessage: 'No folders yet — create your first one above.',
	},
	deleteFolderTooltip: {
		id: 'app.favorites.delete-folder-tooltip',
		defaultMessage: 'Delete folder',
	},
	folderModCount: {
		id: 'app.favorites.folder-mod-count',
		defaultMessage: '{count, plural, one {# mod} other {# mods}}',
	},
	allFolders: {
		id: 'app.favorites.all-folders',
		defaultMessage: 'All folders',
	},
	returnToMyFavorites: {
		id: 'app.favorites.return-to-my-favorites',
		defaultMessage: 'Back to my favorites',
	},
	autoAssignActive: {
		id: 'app.favorites.auto-assign-active',
		defaultMessage: 'Auto-add turned on',
	},
	autoAssignInactive: {
		id: 'app.favorites.auto-assign-inactive',
		defaultMessage: 'Add upcoming favorites',
	},
	noFavoritesInFolder: {
		id: 'app.favorites.no-favorites-in-folder',
		defaultMessage: 'No favorites in this folder yet.',
	},
	removeFromFolderButton: {
		id: 'app.favorites.remove-from-folder-button',
		defaultMessage: 'Remove from folder',
	},
	addFavoritesButton: {
		id: 'app.favorites.add-favorites-button',
		defaultMessage: 'Add favorites ({count})',
	},
	fromLabel: {
		id: 'app.favorites.from-label',
		defaultMessage: 'From',
	},
	allFavoritesOption: {
		id: 'app.favorites.all-favorites-option',
		defaultMessage: 'All favorites',
	},
	newFolderInlinePlaceholder: {
		id: 'app.favorites.new-folder-inline-placeholder',
		defaultMessage: 'New folder...',
	},
	createButton: {
		id: 'app.favorites.create-button',
		defaultMessage: 'Create',
	},
	allFavoritesAlreadyInFolder: {
		id: 'app.favorites.all-favorites-already-in-folder',
		defaultMessage: 'All your compatible favorites are already in this folder.',
	},
	addToThisFolderTooltip: {
		id: 'app.favorites.add-to-this-folder-tooltip',
		defaultMessage: 'Add to this folder',
	},
	uncategorizedLabel: {
		id: 'app.favorites.uncategorized',
		defaultMessage: 'Uncategorized',
	},
	allCategoriesOption: {
		id: 'app.favorites.all-categories-option',
		defaultMessage: 'All categories',
	},
})

const pluginsStore = usePluginsStore()
const favoritesEnabled = pluginsStore.isFeatureEnabled('favorites')
const cartEnabled = pluginsStore.isFeatureEnabled('cart')
const foldersEnabled = pluginsStore.isFeatureEnabled('favorite_folders')

const favorites = injectFavorites()
const instanceInstallQueue = injectInstanceInstallQueue()

const instances = ref<GameInstance[]>([])
onMounted(async () => {
	instances.value = await list().catch(() => [])
})

const selectedInstanceId = ref<string | null>(null)
watch(selectedInstanceId, (id) => instanceInstallQueue.setInstance(id), { immediate: true })

function instanceIconComponent(instance: GameInstance) {
	const src = instance.icon_path ? convertFileSrc(instance.icon_path) : undefined
	return () => h(Avatar, { src, alt: instance.name, size: '1.25rem', noShadow: true })
}

const instanceOptions = computed<ComboboxOption<string>[]>(() =>
	instances.value.map((instance) => ({
		value: instance.id,
		label: instance.name,
		icon: instanceIconComponent(instance),
	})),
)
const selectedInstance = computed(() =>
	instances.value.find((instance) => instance.id === selectedInstanceId.value),
)

const LOADER_TABS = ['neoforge', 'forge', 'fabric'] as const
const activeLoader = ref<(typeof LOADER_TABS)[number]>('neoforge')

watch(selectedInstance, (instance) => {
	if (!instance) return
	if ((LOADER_TABS as readonly string[]).includes(instance.loader)) {
		activeLoader.value = instance.loader as (typeof LOADER_TABS)[number]
	}
})

function isLoaderCategory(tag: string): boolean {
	return !!getLoaderIcon(tag)
}

// "My favorites" (flat, simple) vs "Folders" (folder browser) — folders only exists when the
// advanced plugin toggle is on, and stays out of the simple user's way otherwise.
const favoritesViewMode = ref<'simple' | 'folders'>('simple')
const activeFolderId = ref<string | null>(null)

function toggleFavoritesViewMode() {
	favoritesViewMode.value = favoritesViewMode.value === 'folders' ? 'simple' : 'folders'
	activeFolderId.value = null
}

function returnToSimpleFavorites() {
	favoritesViewMode.value = 'simple'
	activeFolderId.value = null
}

const activeFolder = computed(() =>
	favorites.folders.value.find((folder) => folder.id === activeFolderId.value),
)

function folderCount(folderId: string): number {
	return favorites.favorites.value.filter(
		(fav) => fav.folder_id === folderId && fav.categories.includes(activeLoader.value),
	).length
}

const autoAssignFolderName = computed(
	() =>
		favorites.folders.value.find((folder) => folder.id === favorites.autoAssignFolderId.value)
			?.name ?? null,
)

function toggleAutoAssignFolder(folderId: string) {
	favorites.setAutoAssignFolder(favorites.autoAssignFolderId.value === folderId ? null : folderId)
}

function goToAutoAssignFolder() {
	if (!favorites.autoAssignFolderId.value) return
	favoritesViewMode.value = 'folders'
	activeFolderId.value = favorites.autoAssignFolderId.value
}

const newFolderName = ref('')

async function handleCreateFolder() {
	const name = newFolderName.value.trim()
	if (!name) return
	await favorites.createFolder(name)
	newFolderName.value = ''
}

const folderFavorites = computed(() => {
	if (!activeFolderId.value) return []
	return favorites.favorites.value.filter(
		(fav) => fav.folder_id === activeFolderId.value && fav.categories.includes(activeLoader.value),
	)
})

const showAddToFolderPicker = ref(false)

const ALL_SOURCE_FAVORITES_VALUE = '__all__'
const selectedSourceFolder = ref(ALL_SOURCE_FAVORITES_VALUE)

const sourceFolderOptions = computed<ComboboxOption<string>[]>(() => [
	{ value: ALL_SOURCE_FAVORITES_VALUE, label: formatMessage(messages.allFavoritesOption) },
	...favorites.folders.value
		.filter((folder) => folder.id !== activeFolderId.value)
		.map((folder) => ({ value: folder.id, label: folder.name })),
])

const availableToAddToFolder = computed(() => {
	const notInCurrentFolder = favorites.favorites.value.filter(
		(fav) => fav.categories.includes(activeLoader.value) && fav.folder_id !== activeFolderId.value,
	)
	if (selectedSourceFolder.value === ALL_SOURCE_FAVORITES_VALUE) return notInCurrentFolder
	return notInCurrentFolder.filter((fav) => fav.folder_id === selectedSourceFolder.value)
})

const addPickerNewFolderName = ref('')

async function handleCreateFolderFromAddPicker() {
	const name = addPickerNewFolderName.value.trim()
	if (!name) return
	await favorites.createFolder(name)
	addPickerNewFolderName.value = ''
}

const loaderFavorites = computed(() =>
	favorites.favorites.value.filter((fav) => fav.categories.includes(activeLoader.value)),
)

const searchQuery = ref('')

const searchedFavorites = computed(() => {
	const query = searchQuery.value.trim().toLowerCase()
	if (!query) return loaderFavorites.value
	return loaderFavorites.value.filter((fav) => fav.title.toLowerCase().includes(query))
})

const UNCATEGORIZED_LABEL = computed(() => formatMessage(messages.uncategorizedLabel))

const groupedByCategory = computed(() => {
	const groups = new Map<string, typeof searchedFavorites.value>()
	for (const fav of searchedFavorites.value) {
		const label =
			fav.categories.find((category) => !isLoaderCategory(category)) ?? UNCATEGORIZED_LABEL.value
		if (!groups.has(label)) {
			groups.set(label, [])
		}
		groups.get(label)!.push(fav)
	}
	return groups
})

const ALL_CATEGORIES_FILTER_VALUE = '__all__'
const selectedCategoryFilter = ref(ALL_CATEGORIES_FILTER_VALUE)

const categoryFilterOptions = computed<ComboboxOption<string>[]>(() => [
	{ value: ALL_CATEGORIES_FILTER_VALUE, label: formatMessage(messages.allCategoriesOption) },
	...[...groupedByCategory.value.keys()].map((label) => ({ value: label, label })),
])

watch(groupedByCategory, (groups) => {
	if (
		selectedCategoryFilter.value !== ALL_CATEGORIES_FILTER_VALUE &&
		!groups.has(selectedCategoryFilter.value)
	) {
		selectedCategoryFilter.value = ALL_CATEGORIES_FILTER_VALUE
	}
})

const visibleGroupedByCategory = computed(() => {
	if (selectedCategoryFilter.value === ALL_CATEGORIES_FILTER_VALUE) return groupedByCategory.value
	const favs = groupedByCategory.value.get(selectedCategoryFilter.value)
	return favs ? new Map([[selectedCategoryFilter.value, favs]]) : new Map()
})

const selectedIds = ref<Set<string>>(new Set())

function toggleSelected(projectId: string) {
	const next = new Set(selectedIds.value)
	if (next.has(projectId)) {
		next.delete(projectId)
	} else {
		next.add(projectId)
	}
	selectedIds.value = next
}

const isAddingToCart = ref(false)

async function addSelectedToCart() {
	if (!selectedInstance.value || selectedIds.value.size === 0) return

	isAddingToCart.value = true
	const target = {
		gameVersion: selectedInstance.value.game_version,
		loader: selectedInstance.value.loader,
	}

	try {
		for (const fav of favorites.favorites.value) {
			if (!selectedIds.value.has(fav.project_id)) continue

			try {
				await addFavoriteToQueue(fav.project_id, target, instanceInstallQueue.queue)
			} catch (err) {
				console.error('Failed to add favorite to cart', fav.project_id, err)
			}
		}
		selectedIds.value = new Set()
	} finally {
		isAddingToCart.value = false
	}
}
</script>

<template>
	<div v-if="!favoritesEnabled" class="flex flex-col gap-4 p-6">
		<h1 class="m-0 text-xl font-bold text-contrast">{{ formatMessage(messages.title) }}</h1>
		<p class="text-secondary">{{ formatMessage(messages.disabledMessage) }}</p>
	</div>
	<div v-else class="flex flex-col gap-4 p-6">
		<div class="flex items-center justify-between gap-2">
			<h1 class="m-0 text-xl font-bold text-contrast">{{ formatMessage(messages.title) }}</h1>
			<ButtonStyled v-if="foldersEnabled" type="outlined">
				<button @click="toggleFavoritesViewMode">
					<FolderIcon class="size-4" />
					{{
						formatMessage(
							favoritesViewMode === 'folders' ? messages.myFavoritesToggle : messages.foldersToggle,
						)
					}}
				</button>
			</ButtonStyled>
		</div>

		<div
			v-if="autoAssignFolderName"
			class="flex items-center justify-between gap-2 rounded-lg border border-solid border-green bg-brand-highlight px-3 py-2"
		>
			<span class="flex items-center gap-1.5 text-sm font-semibold text-brand">
				<FolderIcon class="size-4" />
				{{ formatMessage(messages.autoAssignBanner, { name: autoAssignFolderName }) }}
			</span>
			<div class="flex items-center gap-2">
				<ButtonStyled type="outlined">
					<button @click="goToAutoAssignFolder">
						<FolderIcon class="size-4" />
						{{ formatMessage(messages.goToFolder) }}
					</button>
				</ButtonStyled>
				<ButtonStyled type="standard" color="brand">
					<button @click="router.push('/browse/mod')">
						<CompassIcon class="size-4" />
						{{ formatMessage(messages.discoverMods) }}
					</button>
				</ButtonStyled>
				<ButtonStyled type="transparent">
					<button @click="favorites.setAutoAssignFolder(null)">
						{{ formatMessage(messages.disableButton) }}
					</button>
				</ButtonStyled>
			</div>
		</div>

		<div
			v-if="cartEnabled"
			class="flex flex-col gap-2 rounded-xl border border-solid border-surface-5 bg-surface-2 p-4"
		>
			<label class="text-lg font-bold text-contrast">{{
				formatMessage(messages.chooseInstance)
			}}</label>
			<div class="flex items-center gap-3">
				<Combobox
					:model-value="selectedInstanceId"
					:options="instanceOptions"
					show-icon-in-selected
					:placeholder="formatMessage(messages.chooseInstance)"
					class="!w-[20rem] !text-base"
					@update:model-value="(val) => (selectedInstanceId = val as string)"
				/>
				<span
					v-if="selectedInstance"
					class="flex items-center gap-1.5 rounded-full border border-solid border-surface-5 bg-surface-4 px-3 py-1.5 text-sm font-semibold capitalize text-primary"
				>
					<component :is="getLoaderIcon(selectedInstance.loader)" class="size-4" />
					{{ selectedInstance.loader }}
				</span>
			</div>
		</div>

		<div class="flex items-center gap-2">
			<button
				v-for="loader in LOADER_TABS"
				:key="loader"
				class="flex cursor-pointer items-center gap-1.5 rounded-full border border-solid px-3 py-1.5 text-sm font-semibold capitalize"
				:class="
					activeLoader === loader
						? 'border-green bg-brand-highlight text-brand'
						: 'border-surface-5 bg-surface-4 text-primary'
				"
				@click="activeLoader = loader"
			>
				<component :is="getLoaderIcon(loader)" class="size-4" />
				{{ loader }}
			</button>
		</div>

		<template v-if="favoritesViewMode === 'simple'">
			<div v-if="loaderFavorites.length > 0" class="flex flex-wrap items-center gap-2">
				<StyledInput
					v-model="searchQuery"
					:icon="SearchIcon"
					type="text"
					autocomplete="off"
					:spellcheck="false"
					input-class="!h-10"
					wrapper-class="max-w-xs"
					clearable
					:placeholder="formatMessage(messages.searchFavoritePlaceholder)"
				/>
				<Combobox
					v-model="selectedCategoryFilter"
					:options="categoryFilterOptions"
					class="!w-48 min-w-max max-w-full"
				/>
				<button
					v-if="cartEnabled"
					class="flex w-fit cursor-pointer items-center gap-2 rounded-full border border-solid border-green bg-brand-highlight px-4 py-2 font-semibold text-brand disabled:cursor-not-allowed disabled:opacity-50"
					:disabled="!selectedInstance || selectedIds.size === 0 || isAddingToCart"
					@click="addSelectedToCart"
				>
					<HeartIcon v-if="!isAddingToCart" class="size-4" />
					<PlusIcon v-else class="size-4 animate-spin" />
					{{ formatMessage(messages.addToCart, { count: selectedIds.size }) }}
				</button>
			</div>

			<p v-if="loaderFavorites.length === 0" class="text-secondary">
				{{ formatMessage(messages.noFavoritesForLoader) }}
			</p>
			<p v-else-if="visibleGroupedByCategory.size === 0" class="text-secondary">
				{{ formatMessage(messages.noFavoritesMatchSearch) }}
			</p>

			<template v-else>
				<div
					v-for="[categoryLabel, favs] in visibleGroupedByCategory"
					:key="categoryLabel"
					class="flex flex-col gap-2"
				>
					<h2 class="m-0 flex items-center gap-1.5 text-sm font-semibold text-contrast">
						<component :is="getTagIcon(categoryLabel)" class="size-4 shrink-0" />
						{{ categoryLabel }} ({{ favs.length }})
					</h2>
					<div
						v-for="fav in favs"
						:key="fav.project_id"
						class="flex items-center justify-between gap-3 rounded-lg bg-surface-2 p-2 transition-colors hover:bg-surface-3"
					>
						<Checkbox
							:model-value="selectedIds.has(fav.project_id)"
							class="flex-1"
							@update:model-value="toggleSelected(fav.project_id)"
						>
							<div class="flex items-center gap-3">
								<Avatar
									:src="fav.icon_url"
									:alt="fav.title"
									size="2.5rem"
									no-shadow
									class="rounded-2xl border border-surface-5"
								/>
								<span class="font-semibold text-contrast">{{ fav.title }}</span>
							</div>
						</Checkbox>
						<ButtonStyled type="transparent" color="red" circular>
							<button
								v-tooltip="formatMessage(messages.removeFromFavoritesTooltip)"
								@click="favorites.toggleFavorite({ id: fav.project_id })"
							>
								<TrashIcon class="size-4" />
							</button>
						</ButtonStyled>
					</div>
				</div>
			</template>
		</template>

		<template v-else-if="!activeFolderId">
			<div class="flex items-center gap-2">
				<StyledInput
					v-model="newFolderName"
					type="text"
					:placeholder="formatMessage(messages.newFolderPlaceholder)"
					wrapper-class="max-w-xs"
					input-class="!h-10"
					@keyup.enter="handleCreateFolder"
				/>
				<ButtonStyled color="brand">
					<button
						:disabled="!newFolderName.trim()"
						class="!h-10 flex items-center gap-2"
						@click="handleCreateFolder"
					>
						<PlusIcon class="size-5" />
						{{ formatMessage(messages.createFolderButton) }}
					</button>
				</ButtonStyled>
			</div>

			<p v-if="favorites.folders.value.length === 0" class="text-secondary">
				{{ formatMessage(messages.noFoldersYet) }}
			</p>
			<div v-else class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
				<div
					v-for="folder in favorites.folders.value"
					:key="folder.id"
					class="flex cursor-pointer flex-col gap-2 rounded-xl border border-solid border-surface-5 bg-surface-2 p-4 transition-colors hover:bg-surface-3"
					@click="activeFolderId = folder.id"
				>
					<div class="flex items-center justify-between gap-2">
						<div class="flex flex-1 items-center gap-2">
							<FolderIcon class="size-6 shrink-0 text-secondary" />
							<span class="font-semibold text-contrast">{{ folder.name }}</span>
						</div>
						<ButtonStyled type="standard" color="red" circular>
							<button
								v-tooltip="formatMessage(messages.deleteFolderTooltip)"
								@click.stop="favorites.deleteFolder(folder.id)"
							>
								<TrashIcon class="size-4" />
							</button>
						</ButtonStyled>
					</div>
					<span class="text-xs text-secondary">
						{{ formatMessage(messages.folderModCount, { count: folderCount(folder.id) }) }}
					</span>
				</div>
			</div>
		</template>

		<template v-else>
			<div class="flex items-center gap-3">
				<button
					class="flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-secondary hover:text-contrast"
					@click="activeFolderId = null"
				>
					<ArrowLeftIcon class="size-4" />
					{{ formatMessage(messages.allFolders) }}
				</button>
				<button
					class="flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-secondary hover:text-contrast"
					@click="returnToSimpleFavorites"
				>
					{{ formatMessage(messages.returnToMyFavorites) }}
				</button>
			</div>
			<div class="flex items-center justify-between gap-2">
				<h2 class="m-0 flex items-center gap-1.5 text-lg font-bold text-contrast">
					<FolderIcon class="size-5" />
					{{ activeFolder?.name }}
				</h2>
				<ButtonStyled v-if="activeFolderId" type="outlined">
					<button
						:class="favorites.autoAssignFolderId.value === activeFolderId ? '!text-brand' : ''"
						@click="toggleAutoAssignFolder(activeFolderId)"
					>
						<HeartIcon class="size-4" />
						{{
							formatMessage(
								favorites.autoAssignFolderId.value === activeFolderId
									? messages.autoAssignActive
									: messages.autoAssignInactive,
							)
						}}
					</button>
				</ButtonStyled>
			</div>

			<div v-if="cartEnabled && folderFavorites.length > 0" class="flex items-center gap-2">
				<button
					class="flex w-fit cursor-pointer items-center gap-2 rounded-full border border-solid border-green bg-brand-highlight px-4 py-2 font-semibold text-brand disabled:cursor-not-allowed disabled:opacity-50"
					:disabled="!selectedInstance || selectedIds.size === 0 || isAddingToCart"
					@click="addSelectedToCart"
				>
					<HeartIcon v-if="!isAddingToCart" class="size-4" />
					<PlusIcon v-else class="size-4 animate-spin" />
					{{ formatMessage(messages.addToCart, { count: selectedIds.size }) }}
				</button>
			</div>

			<p v-if="folderFavorites.length === 0" class="text-secondary">
				{{ formatMessage(messages.noFavoritesInFolder) }}
			</p>
			<div
				v-for="fav in folderFavorites"
				:key="fav.project_id"
				class="flex items-center justify-between gap-3 rounded-lg bg-surface-2 p-2 transition-colors hover:bg-surface-3"
			>
				<Checkbox
					v-if="cartEnabled"
					:model-value="selectedIds.has(fav.project_id)"
					class="flex-1"
					@update:model-value="toggleSelected(fav.project_id)"
				>
					<div class="flex items-center gap-3">
						<Avatar
							:src="fav.icon_url"
							:alt="fav.title"
							size="2.5rem"
							no-shadow
							class="rounded-2xl border border-surface-5"
						/>
						<span class="font-semibold text-contrast">{{ fav.title }}</span>
					</div>
				</Checkbox>
				<div v-else class="flex items-center gap-3">
					<Avatar
						:src="fav.icon_url"
						:alt="fav.title"
						size="2.5rem"
						no-shadow
						class="rounded-2xl border border-surface-5"
					/>
					<span class="font-semibold text-contrast">{{ fav.title }}</span>
				</div>
				<ButtonStyled type="transparent">
					<button
						v-tooltip="formatMessage(messages.removeFromFolderButton)"
						@click="favorites.setFavoriteFolder(fav.project_id, null)"
					>
						{{ formatMessage(messages.removeFromFolderButton) }}
					</button>
				</ButtonStyled>
			</div>

			<div class="flex flex-col gap-2">
				<ButtonStyled type="outlined">
					<button @click="showAddToFolderPicker = !showAddToFolderPicker">
						<PlusIcon class="size-4" />
						{{
							formatMessage(messages.addFavoritesButton, { count: availableToAddToFolder.length })
						}}
					</button>
				</ButtonStyled>
				<div v-if="showAddToFolderPicker" class="flex flex-col gap-2">
					<div class="flex flex-wrap items-center gap-2">
						<label class="text-sm text-secondary" for="add-picker-folder-filter">
							{{ formatMessage(messages.fromLabel) }}
						</label>
						<Combobox
							id="add-picker-folder-filter"
							:model-value="selectedSourceFolder"
							:options="sourceFolderOptions"
							class="!w-[13rem]"
							@update:model-value="(val) => (selectedSourceFolder = val as string)"
						/>
						<StyledInput
							v-model="addPickerNewFolderName"
							type="text"
							:placeholder="formatMessage(messages.newFolderInlinePlaceholder)"
							wrapper-class="max-w-[12rem]"
							input-class="!h-10"
							@keyup.enter="handleCreateFolderFromAddPicker"
						/>
						<ButtonStyled color="brand">
							<button
								:disabled="!addPickerNewFolderName.trim()"
								class="!h-10 flex items-center gap-2"
								@click="handleCreateFolderFromAddPicker"
							>
								<PlusIcon class="size-4" />
								{{ formatMessage(messages.createButton) }}
							</button>
						</ButtonStyled>
					</div>
					<p v-if="availableToAddToFolder.length === 0" class="text-sm text-secondary">
						{{ formatMessage(messages.allFavoritesAlreadyInFolder) }}
					</p>
					<div
						v-for="fav in availableToAddToFolder"
						:key="fav.project_id"
						class="flex items-center justify-between gap-2 rounded-lg bg-surface-2 p-2"
					>
						<div class="flex items-center gap-2">
							<Avatar
								:src="fav.icon_url"
								:alt="fav.title"
								size="2rem"
								no-shadow
								class="rounded-lg border border-surface-5"
							/>
							<span class="text-sm font-semibold text-contrast">{{ fav.title }}</span>
						</div>
						<ButtonStyled type="transparent" circular>
							<button
								v-tooltip="formatMessage(messages.addToThisFolderTooltip)"
								@click="favorites.setFavoriteFolder(fav.project_id, activeFolderId)"
							>
								<PlusIcon class="size-4" />
							</button>
						</ButtonStyled>
					</div>
				</div>
			</div>
		</template>
	</div>
</template>
