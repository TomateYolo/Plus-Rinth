import { defineMessages, type MessageDescriptor } from '@modrinth/ui'
import { defineStore } from 'pinia'

export type PluginFeatureKey =
	| 'favorites'
	| 'favorite_folders'
	| 'cart'
	| 'official_categories'
	| 'custom_categories'

export const pluginMessages = defineMessages({
	corePluginName: {
		id: 'app.plugins.core.name',
		defaultMessage: 'Convenience & Organization',
	},
	corePluginDescription: {
		id: 'app.plugins.core.description',
		defaultMessage: 'Favorites, mod cart, and custom categories to organize your instances.',
	},
	favoritesName: {
		id: 'app.plugins.feature.favorites.name',
		defaultMessage: 'Favorites',
	},
	favoritesDescription: {
		id: 'app.plugins.feature.favorites.description',
		defaultMessage:
			'Favorite a mod (heart) from Browse or an instance, find it again on a dedicated page.',
	},
	favoriteFoldersName: {
		id: 'app.plugins.feature.favorite-folders.name',
		defaultMessage: 'Favorite folders',
	},
	favoriteFoldersDescription: {
		id: 'app.plugins.feature.favorite-folders.description',
		defaultMessage:
			'File your favorites into custom folders (e.g. "favorite mods of 2021") — advanced feature.',
	},
	cartName: {
		id: 'app.plugins.feature.cart.name',
		defaultMessage: 'Mod cart',
	},
	cartDescription: {
		id: 'app.plugins.feature.cart.description',
		defaultMessage: 'Queue up several mods before installing them all at once into an instance.',
	},
	categoriesGroupName: {
		id: 'app.plugins.feature.categories-group.name',
		defaultMessage: 'Categories',
	},
	categoriesGroupDescription: {
		id: 'app.plugins.feature.categories-group.description',
		defaultMessage: 'Two different ways to file your mods by category.',
	},
	officialCategoriesName: {
		id: 'app.plugins.feature.official-categories.name',
		defaultMessage: 'Category view',
	},
	officialCategoriesDescription: {
		id: 'app.plugins.feature.official-categories.description',
		defaultMessage:
			'Automatically groups your mods by official Modrinth category (Optimization, Decoration, Libraries...).',
	},
	customCategoriesName: {
		id: 'app.plugins.feature.custom-categories.name',
		defaultMessage: 'My categories',
	},
	customCategoriesDescription: {
		id: 'app.plugins.feature.custom-categories.description',
		defaultMessage:
			'Create your own custom categories (e.g. opti, boss) to file your mods however you want — advanced feature.',
	},
})

export interface PluginFeatureDefinition {
	// Omitted for pure group headers (a label with indented sub-toggles below it, no switch of its own).
	key?: PluginFeatureKey
	// Identifies which message pair to look up for pure group headers, since they have no `key`.
	groupId?: string
	nameMessage: MessageDescriptor
	descriptionMessage: MessageDescriptor
	children?: PluginFeatureDefinition[]
}

export interface PluginDefinition {
	id: string
	nameMessage: MessageDescriptor
	descriptionMessage: MessageDescriptor
	features: PluginFeatureDefinition[]
}

export const PLUGIN_REGISTRY: PluginDefinition[] = [
	{
		id: 'core',
		nameMessage: pluginMessages.corePluginName,
		descriptionMessage: pluginMessages.corePluginDescription,
		features: [
			{
				key: 'favorites',
				nameMessage: pluginMessages.favoritesName,
				descriptionMessage: pluginMessages.favoritesDescription,
				children: [
					{
						key: 'favorite_folders',
						nameMessage: pluginMessages.favoriteFoldersName,
						descriptionMessage: pluginMessages.favoriteFoldersDescription,
					},
				],
			},
			{
				key: 'cart',
				nameMessage: pluginMessages.cartName,
				descriptionMessage: pluginMessages.cartDescription,
			},
			{
				groupId: 'categories',
				nameMessage: pluginMessages.categoriesGroupName,
				descriptionMessage: pluginMessages.categoriesGroupDescription,
				children: [
					{
						key: 'official_categories',
						nameMessage: pluginMessages.officialCategoriesName,
						descriptionMessage: pluginMessages.officialCategoriesDescription,
					},
					{
						key: 'custom_categories',
						nameMessage: pluginMessages.customCategoriesName,
						descriptionMessage: pluginMessages.customCategoriesDescription,
					},
				],
			},
		],
	},
]

// Features enabled by default for every new install, except those listed here.
const FEATURE_DEFAULTS: Partial<Record<PluginFeatureKey, boolean>> = {
	custom_categories: false,
	favorite_folders: false,
}

const STORAGE_KEY = 'modrinth-fork-plugin-features'

function loadFeatureState(): Record<string, boolean> {
	try {
		const raw = localStorage.getItem(STORAGE_KEY)
		if (raw) return JSON.parse(raw)
	} catch {
		// Ignore malformed storage — falls back to the default state for every feature.
	}
	return {}
}

export const usePluginsStore = defineStore('plugins', {
	state: () => ({
		features: loadFeatureState() as Record<string, boolean>,
	}),
	actions: {
		isFeatureEnabled(key: PluginFeatureKey): boolean {
			return this.features[key] ?? FEATURE_DEFAULTS[key] ?? true
		},
		setFeatureEnabled(key: PluginFeatureKey, enabled: boolean) {
			this.features = { ...this.features, [key]: enabled }
			localStorage.setItem(STORAGE_KEY, JSON.stringify(this.features))
		},
	},
})
