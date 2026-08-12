import { createContext } from '@modrinth/ui'
import { computed, type ComputedRef, ref } from 'vue'

import {
	add_favorite_project,
	create_favorite_folder,
	delete_favorite_folder,
	type FavoriteFolder,
	type FavoriteProject,
	get_favorite_folders,
	get_favorite_projects,
	remove_favorite_project,
	set_favorite_project_folder,
} from '@/helpers/favorites'

export interface FavoritableProject {
	id: string
	slug?: string | null
	title?: string
	icon_url?: string | null
	categories?: string[]
}

export interface FavoritesContext {
	favorites: ComputedRef<FavoriteProject[]>
	favoriteProjectIds: ComputedRef<Set<string>>
	isFavorite: (projectId: string) => boolean
	toggleFavorite: (project: FavoritableProject) => Promise<void>
	refreshFavoriteCategories: (projectId: string, categories: string[]) => Promise<void>
	folders: ComputedRef<FavoriteFolder[]>
	createFolder: (name: string) => Promise<void>
	deleteFolder: (folderId: string) => Promise<void>
	setFavoriteFolder: (projectId: string, folderId: string | null) => Promise<void>
	// Newly added favorites are auto-routed into this folder until it's cleared (e.g. batch-adding
	// mods for a specific pack while browsing) — set to null to go back to "no folder" by default.
	autoAssignFolderId: ComputedRef<string | null>
	setAutoAssignFolder: (folderId: string | null) => void
	refresh: () => Promise<void>
}

export const [injectFavorites, provideFavorites] = createContext<FavoritesContext>(
	'root',
	'favorites',
)

export function createFavorites(): FavoritesContext {
	const favorites = ref<FavoriteProject[]>([])
	const folders = ref<FavoriteFolder[]>([])
	const autoAssignFolderId = ref<string | null>(null)

	function setAutoAssignFolder(folderId: string | null) {
		autoAssignFolderId.value = folderId
	}

	async function refresh() {
		;[favorites.value, folders.value] = await Promise.all([
			get_favorite_projects().catch(() => []),
			get_favorite_folders().catch(() => []),
		])
	}

	void refresh()

	const favoriteProjectIds = computed(() => new Set(favorites.value.map((f) => f.project_id)))

	function isFavorite(projectId: string) {
		return favoriteProjectIds.value.has(projectId)
	}

	async function toggleFavorite(project: FavoritableProject) {
		try {
			if (isFavorite(project.id)) {
				await remove_favorite_project(project.id)
				favorites.value = favorites.value.filter((f) => f.project_id !== project.id)
				return
			}

			await add_favorite_project(
				project.id,
				project.slug ?? null,
				project.title ?? project.id,
				project.icon_url ?? null,
				project.categories ?? [],
			)

			if (autoAssignFolderId.value) {
				try {
					await set_favorite_project_folder(project.id, autoAssignFolderId.value)
				} catch (err) {
					console.error('Failed to auto-assign favorite to folder', project.id, err)
				}
			}

			await refresh()
		} catch (err) {
			console.error('Failed to toggle favorite for', project.id, err)
		}
	}

	async function refreshFavoriteCategories(projectId: string, categories: string[]) {
		const existing = favorites.value.find((f) => f.project_id === projectId)
		if (!existing) return

		try {
			await add_favorite_project(
				projectId,
				existing.slug ?? null,
				existing.title,
				existing.icon_url ?? null,
				categories,
			)
			favorites.value = favorites.value.map((f) =>
				f.project_id === projectId ? { ...f, categories } : f,
			)
		} catch (err) {
			console.error('Failed to refresh favorite categories for', projectId, err)
		}
	}

	async function createFolder(name: string) {
		try {
			const folder = await create_favorite_folder(name)
			folders.value = [...folders.value, folder]
		} catch (err) {
			console.error('Failed to create favorite folder', name, err)
		}
	}

	async function deleteFolder(folderId: string) {
		try {
			await delete_favorite_folder(folderId)
			folders.value = folders.value.filter((f) => f.id !== folderId)
			favorites.value = favorites.value.map((f) =>
				f.folder_id === folderId ? { ...f, folder_id: null } : f,
			)
			if (autoAssignFolderId.value === folderId) {
				autoAssignFolderId.value = null
			}
		} catch (err) {
			console.error('Failed to delete favorite folder', folderId, err)
		}
	}

	async function setFavoriteFolder(projectId: string, folderId: string | null) {
		try {
			await set_favorite_project_folder(projectId, folderId)
			favorites.value = favorites.value.map((f) =>
				f.project_id === projectId ? { ...f, folder_id: folderId } : f,
			)
		} catch (err) {
			console.error('Failed to set favorite folder for', projectId, err)
		}
	}

	return {
		favorites: computed(() => favorites.value),
		favoriteProjectIds,
		isFavorite,
		toggleFavorite,
		refreshFavoriteCategories,
		folders: computed(() => folders.value),
		createFolder,
		deleteFolder,
		setFavoriteFolder,
		autoAssignFolderId: computed(() => autoAssignFolderId.value),
		setAutoAssignFolder,
		refresh,
	}
}
