import { invoke } from '@tauri-apps/api/core'

export interface ExtensionManifest {
	id: string
	name: string
	description: string
	version: string
	entry: string
}

export async function list_extensions(): Promise<ExtensionManifest[]> {
	return await invoke('plugin:extensions|extensions_list')
}

export async function get_extension_entry_path(id: string): Promise<string> {
	return await invoke('plugin:extensions|extensions_get_entry_path', { id })
}

export async function install_extension_from_zip(zipPath: string): Promise<ExtensionManifest> {
	return await invoke('plugin:extensions|extensions_install_from_zip', { zipPath })
}

export async function uninstall_extension(id: string): Promise<void> {
	return await invoke('plugin:extensions|extensions_uninstall', { id })
}
