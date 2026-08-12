import { invoke } from '@tauri-apps/api/core'

export interface FavoriteProject {
	project_id: string
	slug: string | null
	title: string
	icon_url: string | null
	categories: string[]
	added_at: number
	folder_id: string | null
}

export interface FavoriteFolder {
	id: string
	name: string
	created_at: number
}

export async function get_favorite_projects(): Promise<FavoriteProject[]> {
	return await invoke('plugin:favorites|favorites_get_favorite_projects')
}

export async function add_favorite_project(
	projectId: string,
	slug: string | null,
	title: string,
	iconUrl: string | null,
	categories: string[],
): Promise<void> {
	return await invoke('plugin:favorites|favorites_add_favorite_project', {
		projectId,
		slug,
		title,
		iconUrl,
		categories,
	})
}

export async function remove_favorite_project(projectId: string): Promise<void> {
	return await invoke('plugin:favorites|favorites_remove_favorite_project', { projectId })
}

export async function get_favorite_folders(): Promise<FavoriteFolder[]> {
	return await invoke('plugin:favorites|favorites_get_favorite_folders')
}

export async function create_favorite_folder(name: string): Promise<FavoriteFolder> {
	return await invoke('plugin:favorites|favorites_create_favorite_folder', { name })
}

export async function delete_favorite_folder(folderId: string): Promise<void> {
	return await invoke('plugin:favorites|favorites_delete_favorite_folder', { folderId })
}

export async function set_favorite_project_folder(
	projectId: string,
	folderId: string | null,
): Promise<void> {
	return await invoke('plugin:favorites|favorites_set_favorite_project_folder', {
		projectId,
		folderId,
	})
}
