import { invoke } from '@tauri-apps/api/core'

export interface CustomCategory {
	id: string
	instance_id: string
	name: string
	created_at: number
}

export interface CustomCategoryAssignment {
	project_id: string
	category_id: string
}

export async function get_custom_categories(instanceId: string): Promise<CustomCategory[]> {
	return await invoke('plugin:custom-categories|custom_categories_get', { instanceId })
}

export async function create_custom_category(
	instanceId: string,
	name: string,
): Promise<CustomCategory> {
	return await invoke('plugin:custom-categories|custom_categories_create', { instanceId, name })
}

export async function delete_custom_category(categoryId: string): Promise<void> {
	return await invoke('plugin:custom-categories|custom_categories_delete', { categoryId })
}

export async function get_custom_category_assignments(
	instanceId: string,
): Promise<CustomCategoryAssignment[]> {
	return await invoke('plugin:custom-categories|custom_categories_get_assignments', {
		instanceId,
	})
}

export async function set_project_custom_categories(
	instanceId: string,
	projectId: string,
	categoryIds: string[],
): Promise<void> {
	return await invoke('plugin:custom-categories|custom_categories_set_project_categories', {
		instanceId,
		projectId,
		categoryIds,
	})
}
