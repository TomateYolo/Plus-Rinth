use crate::api::Result;
use theseus::data::ExtensionManifest;

pub fn init<R: tauri::Runtime>() -> tauri::plugin::TauriPlugin<R> {
    tauri::plugin::Builder::new("extensions")
        .invoke_handler(tauri::generate_handler![
            extensions_list,
            extensions_get_entry_path,
            extensions_install_from_zip,
            extensions_uninstall,
        ])
        .build()
}

#[tauri::command]
pub async fn extensions_list() -> Result<Vec<ExtensionManifest>> {
    Ok(theseus::extensions::list_extensions().await?)
}

#[tauri::command]
pub async fn extensions_get_entry_path(id: &str) -> Result<String> {
    Ok(theseus::extensions::get_extension_entry_path(id).await?)
}

#[tauri::command]
pub async fn extensions_install_from_zip(
    zip_path: &str,
) -> Result<ExtensionManifest> {
    Ok(theseus::extensions::install_extension_from_zip(zip_path).await?)
}

#[tauri::command]
pub async fn extensions_uninstall(id: &str) -> Result<()> {
    Ok(theseus::extensions::uninstall_extension(id).await?)
}
