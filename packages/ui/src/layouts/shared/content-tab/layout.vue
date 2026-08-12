<script setup lang="ts">
import {
	ArrowDownAZIcon,
	ArrowUpZAIcon,
	ClockArrowDownIcon,
	ClockArrowUpIcon,
	CodeIcon,
	CompassIcon,
	DownloadIcon,
	DropdownIcon,
	FileIcon,
	FilterIcon,
	FolderOpenIcon,
	HeartIcon,
	LinkIcon,
	PlusIcon,
	RefreshCwIcon,
	SearchIcon,
	ShareIcon,
	TagIcon,
	TextCursorInputIcon,
	TrashIcon,
} from '@modrinth/assets'
import { computed, nextTick, ref, watch } from 'vue'

import ButtonStyled from '#ui/components/base/ButtonStyled.vue'
import Combobox, { type ComboboxOption } from '#ui/components/base/Combobox.vue'
import EmptyState from '#ui/components/base/EmptyState.vue'
import OverflowMenu from '#ui/components/base/OverflowMenu.vue'
import StyledInput from '#ui/components/base/StyledInput.vue'
import { useDebugLogger } from '#ui/composables/debug-logger'
import { defineMessages, type MessageDescriptor, useVIntl } from '#ui/composables/i18n'
import { commonMessages, formatContentTypeSentence } from '#ui/utils/common-messages'

import ContentCardTable from './components/ContentCardTable.vue'
import ContentModpackCard from './components/ContentModpackCard.vue'
import ContentSelectionBar from './components/ContentSelectionBar.vue'
import ConfirmBulkUpdateModal from './components/modals/ConfirmBulkUpdateModal.vue'
import ConfirmDeletionModal from './components/modals/ConfirmDeletionModal.vue'
import ConfirmUnlinkModal from './components/modals/ConfirmUnlinkModal.vue'
import ContentDependencyWarningModal from './components/modals/ContentDependencyWarningModal.vue'
import {
	getClientWarningType,
	isClientOnlyEnvironment,
	useBulkOperation,
	useChangingItems,
	useContentFilters,
	useContentSearch,
	useContentSelection,
} from './composables'
import { injectContentManager } from './providers/content-manager'
import type { BulkOperationStatus, ContentCardTableItem, ContentItem } from './types'

const { formatMessage } = useVIntl()
const debug = useDebugLogger('ContentPageLayout')

const props = withDefaults(
	defineProps<{
		bottomPadding?: boolean
	}>(),
	{
		bottomPadding: true,
	},
)

const messages = defineMessages({
	loadingContent: {
		id: 'content.page-layout.loading',
		defaultMessage: 'Loading content...',
	},
	failedToLoad: {
		id: 'content.page-layout.failed-to-load',
		defaultMessage: 'Failed to load content',
	},
	additionalContent: {
		id: 'content.page-layout.additional-content',
		defaultMessage: 'Additional content',
	},
	searchPlaceholder: {
		id: 'content.page-layout.search-placeholder',
		defaultMessage: 'Search {count, number} {contentType}...',
	},
	browseContent: {
		id: 'content.page-layout.browse-content',
		defaultMessage: 'Browse content',
	},
	uploadFiles: {
		id: 'content.page-layout.upload-files',
		defaultMessage: 'Upload files',
	},
	sortAlphabetical: {
		id: 'content.page-layout.sort.alphabetical',
		defaultMessage: 'Alphabetical',
	},
	sortDateAddedNewest: {
		id: 'content.page-layout.sort.date-added-newest',
		defaultMessage: 'Newest first',
	},
	sortDateAddedOldest: {
		id: 'content.page-layout.sort.date-added-oldest',
		defaultMessage: 'Oldest first',
	},
	updateAll: {
		id: 'content.page-layout.update-all',
		defaultMessage: 'Update all',
	},
	noContentFound: {
		id: 'content.page-layout.no-content-found',
		defaultMessage: 'No content found.',
	},
	noExtraContentInstalled: {
		id: 'content.page-layout.empty.no-extra-content-installed',
		defaultMessage: 'No extra content installed',
	},
	noContentInstalled: {
		id: 'content.page-layout.empty.no-content-installed',
		defaultMessage: 'No content installed',
	},
	emptyModpackHint: {
		id: 'content.page-layout.empty.modpack-hint',
		defaultMessage: 'Add additional content on top of this modpack',
	},
	emptyHint: {
		id: 'content.page-layout.empty.hint',
		defaultMessage: 'Browse or upload {contentType} to get started',
	},
	shareProjectNames: {
		id: 'content.page-layout.share.project-names',
		defaultMessage: 'Project names',
	},
	shareFileNames: {
		id: 'content.page-layout.share.file-names',
		defaultMessage: 'File names',
	},
	shareProjectLinks: {
		id: 'content.page-layout.share.project-links',
		defaultMessage: 'Project links',
	},
	shareMarkdownLinks: {
		id: 'content.page-layout.share.markdown-links',
		defaultMessage: 'Markdown links',
	},
	share: {
		id: 'content.page-layout.share.label',
		defaultMessage: 'Share',
	},
	sortByLabel: {
		id: 'content.page-layout.sort.label',
		defaultMessage: 'Sort by {mode}',
	},
	pleaseWait: {
		id: 'content.page-layout.please-wait',
		defaultMessage: 'Please wait',
	},
	normalView: {
		id: 'content.page-layout.normal-view',
		defaultMessage: 'Normal view',
	},
	categoryViewToggle: {
		id: 'content.page-layout.category-view.toggle',
		defaultMessage: 'Sort by category',
	},
	customCategoriesToggle: {
		id: 'content.page-layout.custom-categories.toggle',
		defaultMessage: 'My categories',
	},
	allCategoriesFilter: {
		id: 'content.page-layout.category-view.all-categories',
		defaultMessage: 'All categories',
	},
	uncategorizedLabel: {
		id: 'content.page-layout.category-view.uncategorized',
		defaultMessage: 'Uncategorized',
	},
	environmentClient: {
		id: 'content.page-layout.category-view.environment.client',
		defaultMessage: 'Client',
	},
	environmentBoth: {
		id: 'content.page-layout.category-view.environment.both',
		defaultMessage: 'Client & Server',
	},
	categoryLabelMobs: {
		id: 'content.page-layout.category-label.mobs',
		defaultMessage: 'Mobs / Bosses',
	},
	categoryLabelWorldgen: {
		id: 'content.page-layout.category-label.worldgen',
		defaultMessage: 'World / Structures',
	},
	categoryLabelDecoration: {
		id: 'content.page-layout.category-label.decoration',
		defaultMessage: 'Decoration',
	},
	categoryLabelFood: {
		id: 'content.page-layout.category-label.food',
		defaultMessage: 'Food',
	},
	categoryLabelEquipment: {
		id: 'content.page-layout.category-label.equipment',
		defaultMessage: 'Equipment',
	},
	categoryLabelMagic: {
		id: 'content.page-layout.category-label.magic',
		defaultMessage: 'Magic',
	},
	categoryLabelTechnology: {
		id: 'content.page-layout.category-label.technology',
		defaultMessage: 'Technology',
	},
	categoryLabelStorage: {
		id: 'content.page-layout.category-label.storage',
		defaultMessage: 'Storage',
	},
	categoryLabelTransportation: {
		id: 'content.page-layout.category-label.transportation',
		defaultMessage: 'Transportation',
	},
	categoryLabelUtility: {
		id: 'content.page-layout.category-label.utility',
		defaultMessage: 'Utility',
	},
	categoryLabelOptimization: {
		id: 'content.page-layout.category-label.optimization',
		defaultMessage: 'Optimization',
	},
	categoryLabelLibrary: {
		id: 'content.page-layout.category-label.library',
		defaultMessage: 'Libraries (dependencies)',
	},
	categoryLabelAdventure: {
		id: 'content.page-layout.category-label.adventure',
		defaultMessage: 'Adventure',
	},
	categoryLabelGameMechanics: {
		id: 'content.page-layout.category-label.game-mechanics',
		defaultMessage: 'Game Mechanics',
	},
	categoryLabelSocial: {
		id: 'content.page-layout.category-label.social',
		defaultMessage: 'Social',
	},
	categoryLabelManagement: {
		id: 'content.page-layout.category-label.management',
		defaultMessage: 'Management',
	},
	categoryLabelMinigame: {
		id: 'content.page-layout.category-label.minigame',
		defaultMessage: 'Minigames',
	},
	categoryLabelEconomy: {
		id: 'content.page-layout.category-label.economy',
		defaultMessage: 'Economy',
	},
	categoryLabelCursed: {
		id: 'content.page-layout.category-label.cursed',
		defaultMessage: 'Fun / Cursed',
	},
	customCategoriesCreateHeading: {
		id: 'content.page-layout.custom-categories.create-heading',
		defaultMessage: 'Create a category',
	},
	customCategoriesNamePlaceholder: {
		id: 'content.page-layout.custom-categories.name-placeholder',
		defaultMessage: 'E.g. Mods for friends',
	},
	createButton: {
		id: 'content.page-layout.custom-categories.create-button',
		defaultMessage: 'Create',
	},
	customCategoriesEmptyHeading: {
		id: 'content.page-layout.custom-categories.empty-heading',
		defaultMessage: 'No custom categories yet',
	},
	customCategoriesEmptyDescription: {
		id: 'content.page-layout.custom-categories.empty-description',
		defaultMessage: 'Create your first category above to start organizing your mods.',
	},
	deleteCategoryTooltip: {
		id: 'content.page-layout.custom-categories.delete-tooltip',
		defaultMessage: 'Delete category',
	},
	categoryMembersHeading: {
		id: 'content.page-layout.custom-categories.members-heading',
		defaultMessage: 'In "{name}" ({count})',
	},
	customCategoriesEmptyMembers: {
		id: 'content.page-layout.custom-categories.empty-members',
		defaultMessage: 'No mods yet — click "Edit" to add some.',
	},
	checkModsToFile: {
		id: 'content.page-layout.custom-categories.check-mods-to-file',
		defaultMessage: 'Check the mods to file under "{name}":',
	},
	searchModPlaceholder: {
		id: 'content.page-layout.custom-categories.search-mod-placeholder',
		defaultMessage: 'Search a mod...',
	},
})

const ctx = injectContentManager()
const skipNonEssentialWarnings = computed(() => ctx.skipNonEssentialWarnings?.value ?? false)

function getItemId(item: ContentItem) {
	return ctx.getItemId?.(item) ?? item.file_path ?? item.file_name ?? item.id
}

type SortMode = 'alphabetical-asc' | 'alphabetical-desc' | 'date-added-newest' | 'date-added-oldest'
const sortMode = ref<SortMode>('alphabetical-asc')

const sortLabels: Record<SortMode, () => string> = {
	'alphabetical-asc': () => formatMessage(messages.sortAlphabetical),
	'alphabetical-desc': () => formatMessage(messages.sortAlphabetical),
	'date-added-newest': () => formatMessage(messages.sortDateAddedNewest),
	'date-added-oldest': () => formatMessage(messages.sortDateAddedOldest),
}

function cycleSortMode() {
	const modes: SortMode[] = [
		'alphabetical-asc',
		'alphabetical-desc',
		'date-added-newest',
		'date-added-oldest',
	]
	const idx = modes.indexOf(sortMode.value)
	sortMode.value = modes[(idx + 1) % modes.length]
}

const sortedItems = computed(() => {
	const items = [...ctx.items.value]
	switch (sortMode.value) {
		case 'alphabetical-desc':
			return items.sort((a, b) => {
				const nameA = a.project?.title ?? a.file_name
				const nameB = b.project?.title ?? b.file_name
				return (
					nameB.toLowerCase().localeCompare(nameA.toLowerCase()) ||
					a.file_name.localeCompare(b.file_name)
				)
			})
		case 'date-added-newest':
			return items.sort((a, b) => {
				const dateA = a.date_added ?? ''
				const dateB = b.date_added ?? ''
				return dateB.localeCompare(dateA) || a.file_name.localeCompare(b.file_name)
			})
		case 'date-added-oldest':
			return items.sort((a, b) => {
				const dateA = a.date_added ?? ''
				const dateB = b.date_added ?? ''
				return dateA.localeCompare(dateB) || a.file_name.localeCompare(b.file_name)
			})
		default:
			return items.sort((a, b) => {
				const nameA = a.project?.title ?? a.file_name
				const nameB = b.project?.title ?? b.file_name
				return (
					nameA.toLowerCase().localeCompare(nameB.toLowerCase()) ||
					a.file_name.localeCompare(b.file_name)
				)
			})
	}
})

const CATEGORY_LABEL_MESSAGES: Record<string, MessageDescriptor> = {
	mobs: messages.categoryLabelMobs,
	worldgen: messages.categoryLabelWorldgen,
	decoration: messages.categoryLabelDecoration,
	food: messages.categoryLabelFood,
	equipment: messages.categoryLabelEquipment,
	magic: messages.categoryLabelMagic,
	technology: messages.categoryLabelTechnology,
	storage: messages.categoryLabelStorage,
	transportation: messages.categoryLabelTransportation,
	utility: messages.categoryLabelUtility,
	optimization: messages.categoryLabelOptimization,
	library: messages.categoryLabelLibrary,
	adventure: messages.categoryLabelAdventure,
	'game-mechanics': messages.categoryLabelGameMechanics,
	social: messages.categoryLabelSocial,
	management: messages.categoryLabelManagement,
	minigame: messages.categoryLabelMinigame,
	economy: messages.categoryLabelEconomy,
	cursed: messages.categoryLabelCursed,
}

// Library and optimization mods matter across the whole pack, so they take priority over
// whichever category happens to come first in the mod's own category list.
function getPrimaryOfficialCategorySlug(categories: string[]): string | null {
	if (categories.includes('library')) return 'library'
	if (categories.includes('optimization')) return 'optimization'
	return categories.find((c) => c in CATEGORY_LABEL_MESSAGES) ?? null
}

function getItemCategoryLabel(item: ContentItem): string {
	const categories = ctx.getItemCategories?.(item) ?? item.project?.categories
	if (!categories || categories.length === 0) return formatMessage(messages.uncategorizedLabel)
	const primary = getPrimaryOfficialCategorySlug(categories)
	return primary
		? formatMessage(CATEGORY_LABEL_MESSAGES[primary])
		: formatMessage(messages.uncategorizedLabel)
}

// The category used to group the mod is left out here since it's already shown as the group heading.
function getOtherOfficialCategoryLabels(item: ContentItem): string[] {
	const categories = ctx.getItemCategories?.(item) ?? item.project?.categories
	if (!categories) return []
	const primary = getPrimaryOfficialCategorySlug(categories)
	return categories
		.filter((c) => c in CATEGORY_LABEL_MESSAGES && c !== primary)
		.map((c) => formatMessage(CATEGORY_LABEL_MESSAGES[c]))
}

const CLIENT_ENVIRONMENTS = new Set([
	'client_only',
	'client_only_server_optional',
	'singleplayer_only',
])
const SERVER_ENVIRONMENTS = new Set([
	'server_only',
	'server_only_client_optional',
	'dedicated_server_only',
])

function getEnvironmentBadgeLabel(environment?: string | null): string | null {
	if (!environment) return null
	if (CLIENT_ENVIRONMENTS.has(environment)) return formatMessage(messages.environmentClient)
	if (SERVER_ENVIRONMENTS.has(environment)) return formatMessage(commonMessages.serverLabel)
	if (environment === 'unknown') return null
	return formatMessage(messages.environmentBoth)
}

const viewMode = ref<'normal' | 'category' | 'custom'>('normal')

const { searchQuery, search } = useContentSearch(sortedItems, [
	'project.title',
	'owner.name',
	'file_name',
])

const { selectedFilters, filterOptions, toggleFilter, applyFilters } = useContentFilters(
	ctx.items,
	{
		showTypeFilters: true,
		showUpdateFilter: ctx.hasUpdateSupport,
		showWarningsFilter: true,
		isPackLocked: ctx.isPackLocked,
		persistKey: ctx.filterPersistKey,
	},
)

const { selectedIds, selectedItems, clearSelection, removeFromSelection } = useContentSelection(
	ctx.items,
	getItemId,
)

const { isBulkOperating, bulkProgress, bulkTotal, bulkOperation, runBulk } = useBulkOperation()

// Sync bulk operation state back to the content manager so providers can suppress refreshes
if (ctx.isBulkOperating) {
	watch(isBulkOperating, (val) => {
		ctx.isBulkOperating!.value = val
	})
}

const { isChanging, markChanging, unmarkChanging } = useChangingItems()

const bulkWaiting = ref(false)
const bulkStatusMessage = ref<string | null>(null)
const bulkItemCount = ref(0)

const refreshing = ref(false)
async function handleRefresh() {
	if (refreshing.value) return
	refreshing.value = true
	try {
		await Promise.all([ctx.refresh(), ctx.refreshItemCategories?.()])
	} finally {
		refreshing.value = false
	}
}

const filteredItems = computed(() => {
	const sorted = sortedItems.value
	const searched = search(sorted)
	return applyFilters(searched)
})
const tableItems = computed<ContentCardTableItem[]>(() => {
	const items = filteredItems.value.map((item) => {
		const base = ctx.mapToTableItem(item)
		const id = getItemId(item)
		return {
			...base,
			id,
			disabled:
				isChanging(id) || ctx.isBusy.value || isBulkOperating.value || item.installing === true,
			disabledTooltip: ctx.isBusy.value ? (ctx.busyMessage?.value ?? null) : null,
			toggleDisabled: ctx.isBusy.value,
			toggleDisabledTooltip: ctx.isBusy.value ? (ctx.busyMessage?.value ?? null) : null,
			installing: item.installing === true,
			hasUpdate: item.has_update,
			isClientOnly:
				isClientOnlyEnvironment(item.environment) ||
				!!item.pack_client_retained ||
				!!item.pack_client_depends,
			clientWarning: getClientWarningType(item),
			environment: item.environment,
			hideSwitchVersion: !base.versionLink,
			overflowOptions: ctx.getOverflowOptions?.(item),
			customCategoryNames: (ctx.getItemCustomCategoryIds?.(item) ?? [])
				.map((categoryId) => ctx.customCategories?.value.find((c) => c.id === categoryId)?.name)
				.filter((name): name is string => !!name),
			otherOfficialCategoryLabels: getOtherOfficialCategoryLabels(item),
		}
	})

	const updatable = items.filter((i) => i.hasUpdate)
	if (updatable.length > 0) {
		debug('tableItems: items with hasUpdate=true', {
			count: updatable.length,
			ids: updatable.map((i) => i.id),
			isPackLocked: ctx.isPackLocked.value,
		})
	}

	return items
})

// Slots only receive the mapped ContentCardTableItem, so this maps back to the raw ContentItem
// needed by ctx.isItemFavorite / ctx.toggleItemFavorite.
const contentItemByTableId = computed(() => {
	const map = new Map<string, ContentItem>()
	filteredItems.value.forEach((item, index) => {
		map.set(tableItems.value[index].id, item)
	})
	return map
})

function getContentItemForTableItem(tableItem: ContentCardTableItem): ContentItem | undefined {
	return contentItemByTableId.value.get(tableItem.id)
}

const groupedByCategory = computed(() => {
	const groups = new Map<string, ContentCardTableItem[]>()
	const items = filteredItems.value
	const mapped = tableItems.value
	items.forEach((item, index) => {
		const label = getItemCategoryLabel(item)
		if (!groups.has(label)) {
			groups.set(label, [])
		}
		groups.get(label)!.push(mapped[index])
	})
	return groups
})

const ALL_CATEGORIES_FILTER_VALUE = '__all__'
const selectedCategoryFilter = ref(ALL_CATEGORIES_FILTER_VALUE)

const categoryFilterOptions = computed<ComboboxOption<string>[]>(() => [
	{ value: ALL_CATEGORIES_FILTER_VALUE, label: formatMessage(messages.allCategoriesFilter) },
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
	const items = groupedByCategory.value.get(selectedCategoryFilter.value)
	return items ? new Map([[selectedCategoryFilter.value, items]]) : new Map()
})

const newCustomCategoryName = ref('')
const selectedCustomCategoryId = ref<string | null>(null)

watch(
	() => ctx.customCategories?.value,
	(categories) => {
		if (!categories || categories.length === 0) {
			selectedCustomCategoryId.value = null
			return
		}
		if (!categories.some((category) => category.id === selectedCustomCategoryId.value)) {
			selectedCustomCategoryId.value = categories[0].id
		}
	},
	{ immediate: true },
)

const selectedCustomCategoryName = computed(
	() =>
		ctx.customCategories?.value.find((category) => category.id === selectedCustomCategoryId.value)
			?.name ?? '',
)

async function handleCreateCustomCategory() {
	const name = newCustomCategoryName.value.trim()
	if (!name || !ctx.createCustomCategory) return
	await ctx.createCustomCategory(name)
	newCustomCategoryName.value = ''
}

function isItemInCustomCategory(item: ContentItem, categoryId: string) {
	return ctx.getItemCustomCategoryIds?.(item).includes(categoryId) ?? false
}

const customCategoryCounts = computed(() => {
	const counts = new Map<string, number>()
	for (const category of ctx.customCategories?.value ?? []) {
		counts.set(
			category.id,
			filteredItems.value.filter((item) => isItemInCustomCategory(item, category.id)).length,
		)
	}
	return counts
})

const currentCategoryMemberItems = computed(() => {
	const categoryId = selectedCustomCategoryId.value
	if (!categoryId) return []
	return filteredItems.value.filter((item) => isItemInCustomCategory(item, categoryId))
})

// Mods also tagged "librairie" are dependencies used across categories, so they're pinned first.
const librairieCategoryId = computed(
	() =>
		ctx.customCategories?.value.find(
			(category) => category.name.trim().toLowerCase() === 'librairie',
		)?.id ?? null,
)

// Same shape as the official "Vue par catégorie" rows, so both views look and behave the same.
const currentCategoryMemberTableItems = computed(() => {
	const categoryId = selectedCustomCategoryId.value
	if (!categoryId) return []
	const items = filteredItems.value
	const mapped = tableItems.value
	const libId = librairieCategoryId.value
	const members: { source: ContentItem; tableItem: ContentCardTableItem }[] = []
	items.forEach((item, index) => {
		if (isItemInCustomCategory(item, categoryId)) {
			members.push({ source: item, tableItem: mapped[index] })
		}
	})
	if (libId && libId !== categoryId) {
		members.sort((a, b) => {
			const aIsLib = isItemInCustomCategory(a.source, libId) ? 0 : 1
			const bIsLib = isItemInCustomCategory(b.source, libId) ? 0 : 1
			return aIsLib - bIsLib
		})
	}
	return members.map((m) => m.tableItem)
})

// Local, unsaved selection for the category currently being edited — only persisted on "Valider".
const pendingCategorySelection = ref<Set<string>>(new Set())
const isCustomCategoryDirty = ref(false)
const isSavingCustomCategory = ref(false)

function syncPendingCategorySelection() {
	const categoryId = selectedCustomCategoryId.value
	if (!categoryId) {
		pendingCategorySelection.value = new Set()
		return
	}
	const ids = new Set<string>()
	for (const item of filteredItems.value) {
		const projectId = item.project?.id
		if (projectId && isItemInCustomCategory(item, categoryId)) {
			ids.add(projectId)
		}
	}
	pendingCategorySelection.value = ids
	isCustomCategoryDirty.value = false
}

const isEditingCustomCategory = ref(false)

const customCategorySearchQuery = ref('')

watch(
	selectedCustomCategoryId,
	() => {
		syncPendingCategorySelection()
		isEditingCustomCategory.value = false
		customCategorySearchQuery.value = ''
	},
	{ immediate: true },
)

function cancelEditCustomCategory() {
	syncPendingCategorySelection()
	isEditingCustomCategory.value = false
	customCategorySearchQuery.value = ''
}

// Members already saved in the category show first, so they're visible without scrolling.
const customCategoryChecklistItems = computed(() => {
	const query = customCategorySearchQuery.value.trim().toLowerCase()
	const items = query
		? filteredItems.value.filter((item) =>
				(item.project?.title ?? item.file_name ?? '').toLowerCase().includes(query),
			)
		: [...filteredItems.value]
	items.sort((a, b) => {
		const aIn = pendingCategorySelection.value.has(a.project?.id ?? '')
		const bIn = pendingCategorySelection.value.has(b.project?.id ?? '')
		return aIn === bIn ? 0 : aIn ? -1 : 1
	})
	return items
})

// Same row component as "Vue par catégorie", so the checklist looks identical — the checkbox
// here just means "belongs to this custom category" instead of "selected for bulk actions".
const tableItemByContentItem = computed(() => {
	const map = new Map<ContentItem, ContentCardTableItem>()
	filteredItems.value.forEach((item, index) => {
		map.set(item, tableItems.value[index])
	})
	return map
})

const checklistTableItems = computed<ContentCardTableItem[]>(() =>
	customCategoryChecklistItems.value
		.map((item) => tableItemByContentItem.value.get(item))
		.filter((item): item is ContentCardTableItem => !!item),
)

const checklistSelectedIds = computed(() =>
	customCategoryChecklistItems.value
		.filter((item) => pendingCategorySelection.value.has(item.project?.id ?? ''))
		.map((item) => tableItemByContentItem.value.get(item)?.id)
		.filter((id): id is string => !!id),
)

function handleChecklistSelectionChange(ids: string[]) {
	const idSet = new Set(ids)
	const next = new Set<string>()
	filteredItems.value.forEach((item) => {
		const projectId = item.project?.id
		const tableId = tableItemByContentItem.value.get(item)?.id
		if (projectId && tableId && idSet.has(tableId)) {
			next.add(projectId)
		}
	})
	pendingCategorySelection.value = next
	isCustomCategoryDirty.value = true
}

async function saveCustomCategorySelection() {
	const categoryId = selectedCustomCategoryId.value
	if (!categoryId || !ctx.setItemCustomCategories) return

	isSavingCustomCategory.value = true
	try {
		for (const item of filteredItems.value) {
			const projectId = item.project?.id
			if (!projectId) continue

			const shouldBeIn = pendingCategorySelection.value.has(projectId)
			const isIn = isItemInCustomCategory(item, categoryId)
			if (shouldBeIn === isIn) continue

			const current = ctx.getItemCustomCategoryIds?.(item) ?? []
			const next = shouldBeIn ? [...current, categoryId] : current.filter((id) => id !== categoryId)
			await ctx.setItemCustomCategories(item, next)
		}
		isCustomCategoryDirty.value = false
		isEditingCustomCategory.value = false
		customCategorySearchQuery.value = ''
	} finally {
		isSavingCustomCategory.value = false
	}
}

const hasOutdatedProjects = computed(() => {
	const outdated = ctx.items.value.filter((p) => p.has_update)
	if (outdated.length > 0) {
		debug('hasOutdatedProjects: raw items with has_update=true', {
			count: outdated.length,
			items: outdated.map((p) => ({
				id: p.id,
				fileName: p.file_name,
				title: p.project?.title,
				has_update: p.has_update,
				update_version_id: p.update_version_id,
			})),
		})
	}
	return outdated.length > 0
})

//  Deletion
const pendingDeletionItems = ref<ContentItem[]>([])
const confirmDeletionModal = ref<InstanceType<typeof ConfirmDeletionModal>>()
const contentDependencyWarningModal = ref<InstanceType<typeof ContentDependencyWarningModal>>()
const pendingDependencyWarningItems = ref<ContentCardTableItem[]>([])
const pendingDependencyWarningDependents = ref<
	Array<{
		item: ContentCardTableItem
		dependencies: ContentCardTableItem[]
	}>
>([])
const pendingDependencyWarningDisableTargets = ref<ContentItem[]>([])

function mapToDisplayItem(item: ContentItem) {
	return {
		...ctx.mapToTableItem(item),
		id: getItemId(item),
	}
}

async function promptDeleteItems(items: ContentItem[], event?: MouseEvent) {
	if (items.length === 0) return
	pendingDeletionItems.value = items
	pendingDependencyWarningItems.value = []
	pendingDependencyWarningDependents.value = []
	pendingDependencyWarningDisableTargets.value = []
	const deletingIds = new Set(items.map(getItemId))

	const warning = ctx.getDeleteDependencyWarning
		? await Promise.resolve()
				.then(() => ctx.getDeleteDependencyWarning!(items))
				.catch(() => null)
		: null
	if (warning) {
		const remainingDependents = warning.dependents.filter(
			(dependent) => !deletingIds.has(getItemId(dependent.item)),
		)

		if (remainingDependents.length === 0) {
			showDeletionConfirmation(event)
			return
		}

		const relevantDependencyIds = new Set(
			remainingDependents.flatMap((dependent) => dependent.dependencies.map(getItemId)),
		)
		const warningItems = items.filter((item) => relevantDependencyIds.has(getItemId(item)))
		if (warningItems.length === 0) {
			showDeletionConfirmation(event)
			return
		}

		pendingDependencyWarningItems.value = warningItems.map(mapToDisplayItem)
		pendingDependencyWarningDependents.value = remainingDependents.map((dependent) => ({
			item: mapToDisplayItem(dependent.item),
			dependencies: dependent.dependencies
				.filter((dependency) => relevantDependencyIds.has(getItemId(dependency)))
				.map(mapToDisplayItem),
		}))
		pendingDependencyWarningDisableTargets.value = remainingDependents.map(
			(dependent) => dependent.item,
		)
		contentDependencyWarningModal.value?.show()
		return
	}

	showDeletionConfirmation(event)
}

async function showDeletionConfirmation(event?: MouseEvent) {
	if ((event?.shiftKey || skipNonEssentialWarnings.value) && !ctx.isBusy.value) {
		confirmDelete()
	} else {
		await nextTick()
		confirmDeletionModal.value?.show()
	}
}

async function handleDeleteById(id: string, event?: MouseEvent) {
	const item = ctx.items.value.find((i) => getItemId(i) === id)
	if (item) {
		await promptDeleteItems([item], event)
	}
}

async function showBulkDeleteModal(event?: MouseEvent) {
	await promptDeleteItems([...selectedItems.value], event)
}

async function confirmDependencyWarningDelete(disableDependentsAfterDeleting: boolean) {
	if (disableDependentsAfterDeleting) {
		pendingDependencyWarningDisableTargets.value =
			pendingDependencyWarningDisableTargets.value.filter((item) => item.enabled)
	} else {
		pendingDependencyWarningDisableTargets.value = []
	}

	pendingDependencyWarningItems.value = []
	pendingDependencyWarningDependents.value = []
	await confirmDelete()
}

async function disablePendingDependencyWarningDependents() {
	const items = pendingDependencyWarningDisableTargets.value.filter((item) => item.enabled)
	pendingDependencyWarningDisableTargets.value = []
	if (items.length === 0) return

	if (ctx.bulkDisableItems) {
		await ctx.bulkDisableItems(items)
		return
	}

	for (const item of items) {
		const id = getItemId(item)
		markChanging(id)
		try {
			await ctx.toggleEnabled(item)
		} finally {
			unmarkChanging(id)
		}
	}
}

async function confirmDelete() {
	if (ctx.isBusy.value) return
	const itemsToDelete = [...pendingDeletionItems.value]
	pendingDeletionItems.value = []
	if (itemsToDelete.length === 0) return

	if (ctx.bulkDeleteItems && itemsToDelete.length > 1) {
		isBulkOperating.value = true
		bulkOperation.value = 'delete'
		bulkProgress.value = 0
		bulkTotal.value = itemsToDelete.length
		bulkWaiting.value = true
		try {
			await ctx.bulkDeleteItems(itemsToDelete)
			await disablePendingDependencyWarningDependents()
		} finally {
			clearSelection()
			isBulkOperating.value = false
			bulkOperation.value = null
			bulkProgress.value = 0
			bulkTotal.value = 0
			bulkWaiting.value = false
		}
		return
	}

	if (itemsToDelete.length === 1) {
		const item = itemsToDelete[0]
		const id = getItemId(item)
		markChanging(id)
		try {
			await ctx.deleteItem(item)
			removeFromSelection(id)
			await disablePendingDependencyWarningDependents()
		} finally {
			unmarkChanging(id)
		}
		return
	}

	await runBulk(
		'delete',
		itemsToDelete,
		async (item) => {
			await ctx.deleteItem(item)
			removeFromSelection(getItemId(item))
		},
		{ onComplete: clearSelection },
	)
	await disablePendingDependencyWarningDependents()
}

async function handleToggleEnabledById(id: string, _value: boolean) {
	if (ctx.isBusy.value) return
	const item = ctx.items.value.find((i) => getItemId(i) === id)
	if (!item) return
	markChanging(id)
	try {
		await ctx.toggleEnabled(item)
	} finally {
		unmarkChanging(id)
	}
}

async function bulkEnable() {
	if (ctx.isBusy.value) return
	const items = selectedItems.value.filter((item) => !item.enabled)
	if (items.length === 0) return
	if (ctx.bulkEnableItems) {
		isBulkOperating.value = true
		bulkOperation.value = 'enable'
		bulkProgress.value = 0
		bulkTotal.value = items.length
		bulkWaiting.value = true
		try {
			await ctx.bulkEnableItems(items)
		} finally {
			clearSelection()
			isBulkOperating.value = false
			bulkOperation.value = null
			bulkProgress.value = 0
			bulkTotal.value = 0
			bulkWaiting.value = false
		}
		return
	}
	await runBulk('enable', items, (item) => ctx.toggleEnabled(item), { onComplete: clearSelection })
}

async function bulkDisable() {
	if (ctx.isBusy.value) return
	const items = selectedItems.value.filter((item) => item.enabled)
	if (items.length === 0) return
	if (ctx.bulkDisableItems) {
		isBulkOperating.value = true
		bulkOperation.value = 'disable'
		bulkProgress.value = 0
		bulkTotal.value = items.length
		bulkWaiting.value = true
		try {
			await ctx.bulkDisableItems(items)
		} finally {
			clearSelection()
			isBulkOperating.value = false
			bulkOperation.value = null
			bulkProgress.value = 0
			bulkTotal.value = 0
			bulkWaiting.value = false
		}
		return
	}
	await runBulk('disable', items, (item) => ctx.toggleEnabled(item), { onComplete: clearSelection })
}

function handleUpdateById(id: string) {
	ctx.updateItem?.(id)
}

function handleSwitchVersionById(id: string) {
	const item = ctx.items.value.find((i) => getItemId(i) === id)
	if (item) {
		ctx.switchVersion?.(item)
	}
}

// Bulk updating
const confirmBulkUpdateModal = ref<InstanceType<typeof ConfirmBulkUpdateModal>>()
const pendingBulkUpdateItems = ref<ContentItem[]>([])
const pendingBulkUpdateAll = ref(false)

const hasBulkUpdateSupport = computed(
	() => !!(ctx.bulkUpdateAll || ctx.bulkUpdateItem || ctx.bulkUpdateItems),
)

function promptUpdateAll(event?: MouseEvent) {
	if (!hasBulkUpdateSupport.value) return
	const items = ctx.items.value.filter((item) => item.has_update)
	if (items.length === 0) return
	pendingBulkUpdateItems.value = items
	pendingBulkUpdateAll.value = true
	if ((event?.shiftKey || skipNonEssentialWarnings.value) && !ctx.isBusy.value) {
		confirmBulkUpdate()
	} else {
		confirmBulkUpdateModal.value?.show()
	}
}

function promptUpdateSelected(event?: MouseEvent) {
	if (!hasBulkUpdateSupport.value) return
	const items = selectedItems.value.filter((item) => item.has_update)
	if (items.length === 0) return
	pendingBulkUpdateItems.value = items
	pendingBulkUpdateAll.value = false
	if ((event?.shiftKey || skipNonEssentialWarnings.value) && !ctx.isBusy.value) {
		confirmBulkUpdate()
	} else {
		confirmBulkUpdateModal.value?.show()
	}
}

async function confirmBulkUpdate() {
	if (ctx.isBusy.value) return
	const items = pendingBulkUpdateItems.value
	if (items.length === 0 || !hasBulkUpdateSupport.value) return

	const setBulkStatus = (status: BulkOperationStatus) => {
		bulkStatusMessage.value = status.message ?? null
		bulkProgress.value = status.progress ?? bulkProgress.value
		bulkTotal.value = status.total ?? bulkTotal.value
		bulkWaiting.value = status.waiting ?? false
	}

	try {
		if (pendingBulkUpdateAll.value && ctx.bulkUpdateAll) {
			isBulkOperating.value = true
			bulkOperation.value = 'update'
			bulkProgress.value = 0
			bulkTotal.value = items.length
			bulkItemCount.value = items.length
			bulkStatusMessage.value = null
			bulkWaiting.value = true
			try {
				await ctx.bulkUpdateAll(setBulkStatus)
			} finally {
				clearSelection()
				isBulkOperating.value = false
				bulkOperation.value = null
				bulkProgress.value = 0
				bulkTotal.value = 0
				bulkItemCount.value = 0
				bulkStatusMessage.value = null
				bulkWaiting.value = false
			}
		} else if (ctx.bulkUpdateItems) {
			isBulkOperating.value = true
			bulkOperation.value = 'update'
			bulkProgress.value = 0
			bulkTotal.value = items.length
			bulkItemCount.value = items.length
			bulkStatusMessage.value = null
			bulkWaiting.value = true
			try {
				await ctx.bulkUpdateItems(items)
			} finally {
				clearSelection()
				isBulkOperating.value = false
				bulkOperation.value = null
				bulkProgress.value = 0
				bulkTotal.value = 0
				bulkItemCount.value = 0
				bulkStatusMessage.value = null
				bulkWaiting.value = false
			}
		} else if (ctx.bulkUpdateItem) {
			await runBulk('update', items, ctx.bulkUpdateItem, { onComplete: clearSelection })
		}
	} finally {
		pendingBulkUpdateItems.value = []
		pendingBulkUpdateAll.value = false
	}
}

const confirmUnlinkModal = ref<InstanceType<typeof ConfirmUnlinkModal>>()
</script>

<template>
	<div class="flex flex-col gap-4" :class="{ 'pb-6': props.bottomPadding }">
		<template v-if="!ctx.loading.value">
			<div
				v-if="ctx.error.value"
				class="flex w-full flex-col items-center justify-center gap-4 p-4"
			>
				<div class="universal-card flex flex-col items-center gap-4 p-6">
					<h2 class="m-0 text-xl font-bold">{{ formatMessage(messages.failedToLoad) }}</h2>
					<p class="text-secondary">{{ ctx.error.value.message }}</p>
					<ButtonStyled color="brand">
						<button @click="handleRefresh">{{ formatMessage(commonMessages.retryButton) }}</button>
					</ButtonStyled>
				</div>
			</div>

			<template v-else>
				<ContentModpackCard
					v-if="ctx.modpack.value"
					:project="ctx.modpack.value.project"
					:project-link="ctx.modpack.value.projectLink"
					:version="ctx.modpack.value.version"
					:version-link="ctx.modpack.value.versionLink"
					:owner="ctx.modpack.value.owner"
					:categories="ctx.modpack.value.categories"
					:has-update="ctx.modpack.value.hasUpdate"
					:disabled="ctx.modpack.value.disabled"
					:disabled-text="ctx.modpack.value.disabledText"
					:show-content-hint="
						!!(ctx.showContentHint?.value && ctx.modpack.value && ctx.items.value.length === 0)
					"
					v-on="{
						...(ctx.updateModpack ? { update: () => ctx.updateModpack?.() } : {}),
						...(ctx.viewModpackContent ? { content: () => ctx.viewModpackContent?.() } : {}),
						...(ctx.unlinkModpack ? { unlink: () => confirmUnlinkModal?.show() } : {}),
						...(ctx.openSettings ? { settings: () => ctx.openSettings?.() } : {}),
					}"
					@dismiss-content-hint="ctx.dismissContentHint?.()"
				/>

				<template v-if="ctx.items.value.length > 0">
					<div class="flex flex-col gap-4">
						<span v-if="ctx.modpack.value" class="text-xl font-semibold text-contrast">
							{{ formatMessage(messages.additionalContent) }}
						</span>

						<div class="flex flex-wrap items-center gap-2">
							<StyledInput
								v-model="searchQuery"
								:icon="SearchIcon"
								type="text"
								autocomplete="off"
								:spellcheck="false"
								input-class="!h-10"
								wrapper-class="flex-1 min-w-0"
								clearable
								:placeholder="
									formatMessage(messages.searchPlaceholder, {
										count: tableItems.length,
										contentType: formatContentTypeSentence(
											formatMessage,
											ctx.contentTypeLabel.value,
											tableItems.length,
										),
									})
								"
							/>

							<div class="flex gap-2">
								<ButtonStyled color="brand">
									<button
										v-tooltip="
											ctx.busyMessage?.value ??
											(ctx.disableAddContent?.value ? ctx.disableAddContentTooltip : undefined)
										"
										:disabled="ctx.isBusy.value || ctx.disableAddContent?.value"
										class="!h-10 flex items-center gap-2"
										@click="ctx.browse"
									>
										<CompassIcon class="size-5" />
										<span>{{ formatMessage(messages.browseContent) }}</span>
									</button>
								</ButtonStyled>
								<ButtonStyled type="outlined">
									<button
										v-tooltip="
											ctx.busyMessage?.value ??
											(ctx.disableAddContent?.value ? ctx.disableAddContentTooltip : undefined)
										"
										:disabled="ctx.isBusy.value || ctx.disableAddContent?.value"
										class="!h-10"
										@click="ctx.uploadFiles"
									>
										<FolderOpenIcon class="size-5" />
										{{ formatMessage(messages.uploadFiles) }}
									</button>
								</ButtonStyled>
								<ButtonStyled v-if="ctx.cartIndicator?.value" type="outlined">
									<button class="!h-10" @click="ctx.cartIndicator.value.onClick()">
										Panier : {{ ctx.cartIndicator.value.count }}
									</button>
								</ButtonStyled>
							</div>
						</div>

						<div class="@container flex flex-wrap items-center justify-between gap-2">
							<div class="flex flex-wrap items-center gap-1.5">
								<FilterIcon class="size-5 text-secondary" />
								<button
									class="cursor-pointer rounded-full border border-solid px-3 py-1.5 text-base font-semibold leading-5 transition-all duration-100 active:scale-[0.97]"
									:class="
										selectedFilters.length === 0
											? 'border-green bg-brand-highlight text-brand'
											: 'border-surface-5 bg-surface-4 text-primary hover:bg-surface-5'
									"
									:aria-pressed="selectedFilters.length === 0"
									@click="selectedFilters = []"
								>
									{{ formatMessage(commonMessages.allProjectType) }}
								</button>
								<button
									v-for="option in filterOptions"
									:key="option.id"
									class="cursor-pointer rounded-full border border-solid px-3 py-1.5 text-base font-semibold leading-5 transition-all duration-100 active:scale-[0.97]"
									:class="
										selectedFilters.includes(option.id)
											? 'border-green bg-brand-highlight text-brand'
											: 'border-surface-5 bg-surface-4 text-primary hover:bg-surface-5'
									"
									:aria-pressed="selectedFilters.includes(option.id)"
									@click="toggleFilter(option.id)"
								>
									{{ option.label }}
								</button>
								<div class="hidden @[900px]:block">
									<ButtonStyled type="transparent">
										<button
											:aria-label="
												formatMessage(messages.sortByLabel, { mode: sortLabels[sortMode]() })
											"
											@click="cycleSortMode"
										>
											<ArrowUpZAIcon v-if="sortMode === 'alphabetical-desc'" /><ClockArrowDownIcon
												v-else-if="sortMode === 'date-added-newest'"
											/><ClockArrowUpIcon
												v-else-if="sortMode === 'date-added-oldest'"
											/><ArrowDownAZIcon v-else />
											{{ sortLabels[sortMode]() }}
										</button>
									</ButtonStyled>
								</div>
								<ButtonStyled v-if="ctx.getItemCategories" type="transparent">
									<button @click="viewMode = viewMode === 'category' ? 'normal' : 'category'">
										{{
											formatMessage(
												viewMode === 'category' ? messages.normalView : messages.categoryViewToggle,
											)
										}}
									</button>
								</ButtonStyled>
								<ButtonStyled v-if="ctx.customCategories" type="transparent">
									<button @click="viewMode = viewMode === 'custom' ? 'normal' : 'custom'">
										{{
											formatMessage(
												viewMode === 'custom'
													? messages.normalView
													: messages.customCategoriesToggle,
											)
										}}
									</button>
								</ButtonStyled>
							</div>

							<div class="flex items-center gap-2">
								<div class="@[900px]:hidden">
									<ButtonStyled type="transparent">
										<button
											:aria-label="
												formatMessage(messages.sortByLabel, { mode: sortLabels[sortMode]() })
											"
											@click="cycleSortMode"
										>
											<ArrowUpZAIcon v-if="sortMode === 'alphabetical-desc'" /><ClockArrowDownIcon
												v-else-if="sortMode === 'date-added-newest'"
											/><ClockArrowUpIcon
												v-else-if="sortMode === 'date-added-oldest'"
											/><ArrowDownAZIcon v-else />
											{{ sortLabels[sortMode]() }}
										</button>
									</ButtonStyled>
								</div>

								<ButtonStyled
									v-if="hasBulkUpdateSupport && hasOutdatedProjects"
									color="green"
									type="transparent"
									color-fill="text"
									hover-color-fill="background"
								>
									<button
										v-tooltip="formatMessage(messages.updateAll)"
										:disabled="isBulkOperating"
										@click="promptUpdateAll"
									>
										<DownloadIcon />
										{{ formatMessage(messages.updateAll) }}
									</button>
								</ButtonStyled>

								<ButtonStyled type="transparent">
									<button :disabled="refreshing" @click="handleRefresh">
										<RefreshCwIcon :class="refreshing ? 'animate-spin' : ''" />
										{{ formatMessage(commonMessages.refreshButton) }}
									</button>
								</ButtonStyled>
							</div>
						</div>

						<ContentCardTable
							v-if="viewMode === 'normal'"
							v-model:selected-ids="selectedIds"
							:items="tableItems"
							:show-selection="true"
							@update:enabled="handleToggleEnabledById"
							@delete="handleDeleteById"
							@update="handleUpdateById"
							@switch-version="handleSwitchVersionById"
						>
							<template #itemButtonsLeft="{ item }">
								<button
									v-if="ctx.toggleItemFavorite"
									class="cursor-pointer rounded-full p-2 text-secondary hover:bg-surface-3"
									@click="ctx.toggleItemFavorite(getContentItemForTableItem(item)!)"
								>
									<HeartIcon
										class="size-4"
										:class="
											ctx.isItemFavorite?.(getContentItemForTableItem(item)!)
												? 'fill-current text-red'
												: ''
										"
									/>
								</button>
							</template>
							<template #empty>
								<span>{{ formatMessage(messages.noContentFound) }}</span>
							</template>
						</ContentCardTable>
						<div v-if="viewMode === 'category'" class="flex flex-col gap-6">
							<div class="flex flex-wrap items-center gap-2">
								<Combobox
									v-model="selectedCategoryFilter"
									:options="categoryFilterOptions"
									class="!w-48 min-w-max max-w-full"
								/>
							</div>
							<div v-for="[categoryLabel, items] in visibleGroupedByCategory" :key="categoryLabel">
								<h3 class="text-lg font-semibold text-contrast mb-2">
									{{ categoryLabel }} ({{ items.length }})
								</h3>
								<ContentCardTable
									v-model:selected-ids="selectedIds"
									:items="items"
									:show-selection="true"
									@update:enabled="handleToggleEnabledById"
									@delete="handleDeleteById"
									@update="handleUpdateById"
									@switch-version="handleSwitchVersionById"
								>
									<template #itemTitleBadges="{ item }">
										<span
											v-if="getEnvironmentBadgeLabel(item.environment)"
											class="shrink-0 rounded-full bg-surface-4 px-2 py-0.5 text-xs font-semibold text-secondary"
										>
											{{ getEnvironmentBadgeLabel(item.environment) }}
										</span>
										<span
											v-for="label in item.otherOfficialCategoryLabels ?? []"
											:key="label"
											class="shrink-0 rounded-full bg-surface-4 px-2 py-0.5 text-xs font-semibold text-secondary"
										>
											{{ label }}
										</span>
									</template>
									<template #itemButtonsLeft="{ item }">
										<button
											v-if="ctx.toggleItemFavorite"
											class="cursor-pointer rounded-full p-2 text-secondary hover:bg-surface-3"
											@click="ctx.toggleItemFavorite(getContentItemForTableItem(item)!)"
										>
											<HeartIcon
												class="size-4"
												:class="
													ctx.isItemFavorite?.(getContentItemForTableItem(item)!)
														? 'fill-current text-red'
														: ''
												"
											/>
										</button>
									</template>
								</ContentCardTable>
							</div>
						</div>
					</div>
					<div v-if="viewMode === 'custom'" class="flex flex-col gap-6">
						<div
							class="flex flex-col gap-2 rounded-xl border border-solid border-surface-5 bg-surface-2 p-4"
						>
							<h3 class="m-0 flex items-center gap-2 text-base font-bold text-contrast">
								<TagIcon class="size-5" />
								{{ formatMessage(messages.customCategoriesCreateHeading) }}
							</h3>
							<div class="flex items-center gap-2">
								<StyledInput
									v-model="newCustomCategoryName"
									type="text"
									:placeholder="formatMessage(messages.customCategoriesNamePlaceholder)"
									wrapper-class="max-w-xs"
									input-class="!h-10"
									@keyup.enter="handleCreateCustomCategory"
								/>
								<ButtonStyled color="brand">
									<button
										:disabled="!newCustomCategoryName.trim()"
										class="!h-10 flex items-center gap-2"
										@click="handleCreateCustomCategory"
									>
										<PlusIcon class="size-5" />
										{{ formatMessage(messages.createButton) }}
									</button>
								</ButtonStyled>
							</div>
						</div>

						<EmptyState v-if="(ctx.customCategories?.value ?? []).length === 0" type="empty-inbox">
							<template #heading>{{
								formatMessage(messages.customCategoriesEmptyHeading)
							}}</template>
							<template #description>
								{{ formatMessage(messages.customCategoriesEmptyDescription) }}
							</template>
						</EmptyState>

						<template v-else>
							<div class="flex flex-wrap items-center gap-2">
								<div
									v-for="category in ctx.customCategories?.value ?? []"
									:key="category.id"
									class="flex items-center gap-1"
								>
									<button
										class="flex cursor-pointer items-center gap-1.5 rounded-full border border-solid px-3 py-1.5 text-sm font-semibold"
										:class="
											selectedCustomCategoryId === category.id
												? 'border-green bg-brand-highlight text-brand'
												: 'border-surface-5 bg-surface-4 text-primary'
										"
										@click="selectedCustomCategoryId = category.id"
									>
										<TagIcon class="size-4" />
										{{ category.name }} ({{ customCategoryCounts.get(category.id) ?? 0 }})
									</button>
									<ButtonStyled
										v-if="isEditingCustomCategory && selectedCustomCategoryId === category.id"
										type="transparent"
										color="red"
										circular
									>
										<button
											v-tooltip="formatMessage(messages.deleteCategoryTooltip)"
											@click="ctx.deleteCustomCategory?.(category.id)"
										>
											<TrashIcon class="size-4" />
										</button>
									</ButtonStyled>
								</div>
							</div>

							<div v-if="selectedCustomCategoryId" class="flex flex-col gap-3">
								<div class="flex items-center justify-between gap-2">
									<h4 class="m-0 text-sm font-semibold text-contrast">
										{{
											formatMessage(messages.categoryMembersHeading, {
												name: selectedCustomCategoryName,
												count: currentCategoryMemberItems.length,
											})
										}}
									</h4>
									<div class="flex items-center gap-2">
										<template v-if="!isEditingCustomCategory">
											<ButtonStyled type="outlined">
												<button @click="isEditingCustomCategory = true">
													<TagIcon class="size-4" />
													{{ formatMessage(commonMessages.editButton) }}
												</button>
											</ButtonStyled>
										</template>
										<template v-else>
											<ButtonStyled type="transparent">
												<button @click="cancelEditCustomCategory">
													{{ formatMessage(commonMessages.cancelButton) }}
												</button>
											</ButtonStyled>
											<ButtonStyled color="brand">
												<button
													class="flex items-center gap-2"
													:disabled="!isCustomCategoryDirty || isSavingCustomCategory"
													@click="saveCustomCategorySelection"
												>
													<RefreshCwIcon
														v-if="isSavingCustomCategory"
														class="size-4 animate-spin"
													/>
													<PlusIcon v-else class="size-4" />
													{{ formatMessage(commonMessages.saveButton) }}
												</button>
											</ButtonStyled>
										</template>
									</div>
								</div>

								<template v-if="!isEditingCustomCategory">
									<p
										v-if="currentCategoryMemberItems.length === 0"
										class="m-0 text-sm text-secondary"
									>
										{{ formatMessage(messages.customCategoriesEmptyMembers) }}
									</p>
									<ContentCardTable
										v-else
										v-model:selected-ids="selectedIds"
										:items="currentCategoryMemberTableItems"
										:show-selection="true"
										@update:enabled="handleToggleEnabledById"
										@delete="handleDeleteById"
										@update="handleUpdateById"
										@switch-version="handleSwitchVersionById"
									>
										<template #itemTitleBadges="{ item }">
											<span
												v-for="name in (item.customCategoryNames ?? []).filter(
													(n) => n !== selectedCustomCategoryName,
												)"
												:key="name"
												class="flex shrink-0 items-center gap-1 rounded-full border border-solid border-surface-5 bg-surface-4 px-2 py-1 text-xs font-semibold text-primary"
											>
												<TagIcon class="size-3" />
												{{ name }}
											</span>
										</template>
										<template #itemButtonsLeft="{ item }">
											<button
												v-if="ctx.toggleItemFavorite"
												class="cursor-pointer rounded-full p-2 text-secondary hover:bg-surface-3"
												@click="ctx.toggleItemFavorite(getContentItemForTableItem(item)!)"
											>
												<HeartIcon
													class="size-4"
													:class="
														ctx.isItemFavorite?.(getContentItemForTableItem(item)!)
															? 'fill-current text-red'
															: ''
													"
												/>
											</button>
										</template>
									</ContentCardTable>
								</template>

								<template v-else>
									<p class="m-0 text-sm text-secondary">
										{{
											formatMessage(messages.checkModsToFile, { name: selectedCustomCategoryName })
										}}
									</p>
									<StyledInput
										v-model="customCategorySearchQuery"
										:icon="SearchIcon"
										type="text"
										autocomplete="off"
										:spellcheck="false"
										input-class="!h-10"
										clearable
										:placeholder="formatMessage(messages.searchModPlaceholder)"
									/>
									<ContentCardTable
										:items="checklistTableItems"
										:selected-ids="checklistSelectedIds"
										:show-selection="true"
										@update:selected-ids="handleChecklistSelectionChange"
									/>
								</template>
							</div>
						</template>
					</div>
				</template>

				<EmptyState v-else type="empty-inbox">
					<template #heading>
						{{
							formatMessage(
								ctx.modpack.value ? messages.noExtraContentInstalled : messages.noContentInstalled,
							)
						}}
					</template>
					<template #description>
						{{
							ctx.modpack.value
								? formatMessage(messages.emptyModpackHint)
								: formatMessage(messages.emptyHint, {
										contentType: formatContentTypeSentence(
											formatMessage,
											ctx.contentTypeLabel.value,
											2,
											'content',
										),
									})
						}}
					</template>
					<template #actions>
						<ButtonStyled type="outlined">
							<button
								v-tooltip="
									ctx.busyMessage?.value ??
									(ctx.disableAddContent?.value ? ctx.disableAddContentTooltip : undefined)
								"
								:disabled="ctx.isBusy.value || ctx.disableAddContent?.value"
								class="!h-10"
								@click="ctx.uploadFiles"
							>
								<FolderOpenIcon class="size-5" />
								{{ formatMessage(messages.uploadFiles) }}
							</button>
						</ButtonStyled>
						<ButtonStyled color="brand">
							<button
								v-tooltip="
									ctx.busyMessage?.value ??
									(ctx.disableAddContent?.value ? ctx.disableAddContentTooltip : undefined)
								"
								:disabled="ctx.isBusy.value || ctx.disableAddContent?.value"
								class="!h-10 flex items-center gap-2"
								@click="ctx.browse"
							>
								<CompassIcon class="size-5" />
								<span>{{ formatMessage(messages.browseContent) }}</span>
							</button>
						</ButtonStyled>
						<ButtonStyled v-if="ctx.cartIndicator?.value" type="outlined">
							<button class="!h-10" @click="ctx.cartIndicator.value.onClick()">
								Panier : {{ ctx.cartIndicator.value.count }}
							</button>
						</ButtonStyled>
					</template>
				</EmptyState>
			</template>
		</template>

		<ContentSelectionBar
			:selected-items="selectedItems"
			:content-type-label="ctx.contentTypeLabel.value"
			:is-busy="ctx.isBusy.value"
			:busy-tooltip="ctx.busyMessage?.value"
			:is-bulk-operating="isBulkOperating"
			:bulk-operation="bulkOperation"
			:bulk-progress="bulkProgress"
			:bulk-total="bulkTotal"
			:bulk-waiting="bulkWaiting"
			:bulk-status-message="bulkStatusMessage"
			:bulk-item-count="bulkItemCount"
			:aria-label="formatMessage(commonMessages.selectionActionsLabel)"
			:get-item-id="getItemId"
			@clear="clearSelection"
			@enable="bulkEnable"
			@disable="bulkDisable"
		>
			<template #actions>
				<ButtonStyled
					v-if="hasBulkUpdateSupport && selectedItems.some((m) => m.has_update)"
					type="transparent"
					color="green"
					color-fill="text"
					hover-color-fill="background"
				>
					<button
						v-tooltip="formatMessage(commonMessages.updateButton)"
						@click="promptUpdateSelected"
					>
						<DownloadIcon />
						<span class="bar-label">{{ formatMessage(commonMessages.updateButton) }}</span>
					</button>
				</ButtonStyled>

				<ButtonStyled v-if="ctx.shareItems" type="transparent">
					<OverflowMenu
						:options="[
							{
								id: 'share-names',
								action: () => ctx.shareItems!(selectedItems, 'names'),
							},
							{
								id: 'share-file-names',
								action: () => ctx.shareItems!(selectedItems, 'file-names'),
							},
							{
								id: 'share-urls',
								action: () => ctx.shareItems!(selectedItems, 'urls'),
							},
							{
								id: 'share-markdown',
								action: () => ctx.shareItems!(selectedItems, 'markdown'),
							},
						]"
					>
						<ShareIcon />
						<span class="bar-label">{{ formatMessage(messages.share) }}</span>
						<DropdownIcon />
						<template #share-names>
							<TextCursorInputIcon />
							{{ formatMessage(messages.shareProjectNames) }}
						</template>
						<template #share-file-names>
							<FileIcon />
							{{ formatMessage(messages.shareFileNames) }}
						</template>
						<template #share-urls>
							<LinkIcon />
							{{ formatMessage(messages.shareProjectLinks) }}
						</template>
						<template #share-markdown>
							<CodeIcon />
							{{ formatMessage(messages.shareMarkdownLinks) }}
						</template>
					</OverflowMenu>
				</ButtonStyled>
			</template>

			<template #actions-end>
				<div class="mx-1 h-6 w-px bg-surface-5" />

				<ButtonStyled
					type="transparent"
					color="red"
					color-fill="text"
					hover-color-fill="background"
				>
					<button
						v-tooltip="formatMessage(commonMessages.deleteLabel)"
						@click="showBulkDeleteModal"
					>
						<TrashIcon />
						<span class="bar-label">{{ formatMessage(commonMessages.deleteLabel) }}</span>
					</button>
				</ButtonStyled>
			</template>
		</ContentSelectionBar>

		<ConfirmDeletionModal
			ref="confirmDeletionModal"
			:count="pendingDeletionItems.length"
			:item-type="ctx.contentTypeLabel.value"
			:variant="ctx.deletionContext ?? 'instance'"
			:backup-tip="pendingDeletionItems.map((i) => i.project?.title ?? i.file_name).join(', ')"
			:action-disabled="ctx.isBusy.value"
			:action-disabled-tooltip="ctx.busyMessage?.value ?? undefined"
			@delete="confirmDelete"
		/>
		<ContentDependencyWarningModal
			ref="contentDependencyWarningModal"
			:items="pendingDependencyWarningItems"
			:dependents="pendingDependencyWarningDependents"
			:item-type="ctx.contentTypeLabel.value"
			:variant="ctx.deletionContext ?? 'instance'"
			:backup-tip="pendingDeletionItems.map((i) => i.project?.title ?? i.file_name).join(', ')"
			:action-disabled="ctx.isBusy.value"
			:action-disabled-tooltip="ctx.busyMessage?.value ?? undefined"
			@delete="confirmDependencyWarningDelete"
		/>
		<ConfirmBulkUpdateModal
			v-if="hasBulkUpdateSupport"
			ref="confirmBulkUpdateModal"
			:count="pendingBulkUpdateItems.length"
			:server="ctx.deletionContext === 'server'"
			:action-disabled="ctx.isBusy.value"
			:action-disabled-tooltip="ctx.busyMessage?.value ?? undefined"
			@update="confirmBulkUpdate"
		/>
		<ConfirmUnlinkModal
			v-if="ctx.unlinkModpack"
			ref="confirmUnlinkModal"
			:server="ctx.deletionContext === 'server'"
			:backup-tip="ctx.modpack.value?.project.title"
			:action-disabled="ctx.isBusy.value"
			:action-disabled-tooltip="ctx.busyMessage?.value ?? undefined"
			@unlink="ctx.unlinkModpack!()"
		/>

		<slot name="modals" />
	</div>
</template>
