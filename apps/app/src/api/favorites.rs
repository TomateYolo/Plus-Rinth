use crate::api::Result;
use theseus::data::{FavoriteFolder, FavoriteProject};

pub fn init<R: tauri::Runtime>() -> tauri::plugin::TauriPlugin<R> {
    tauri::plugin::Builder::new("favorites")
        .invoke_handler(tauri::generate_handler![
            favorites_get_favorite_projects,
            favorites_add_favorite_project,
            favorites_remove_favorite_project,
            favorites_get_favorite_folders,
            favorites_create_favorite_folder,
            favorites_delete_favorite_folder,
            favorites_set_favorite_project_folder,
        ])
        .build()
}

#[tauri::command]
pub async fn favorites_get_favorite_projects() -> Result<Vec<FavoriteProject>> {
    Ok(theseus::favorites::get_favorite_projects().await?)
}

#[tauri::command]
pub async fn favorites_add_favorite_project(
    project_id: &str,
    slug: Option<String>,
    title: &str,
    icon_url: Option<String>,
    categories: Vec<String>,
) -> Result<()> {
    Ok(theseus::favorites::add_favorite_project(
        project_id, slug, title, icon_url, categories,
    )
    .await?)
}

#[tauri::command]
pub async fn favorites_remove_favorite_project(project_id: &str) -> Result<()> {
    Ok(theseus::favorites::remove_favorite_project(project_id).await?)
}

#[tauri::command]
pub async fn favorites_get_favorite_folders() -> Result<Vec<FavoriteFolder>> {
    Ok(theseus::favorites::get_favorite_folders().await?)
}

#[tauri::command]
pub async fn favorites_create_favorite_folder(name: &str) -> Result<FavoriteFolder> {
    Ok(theseus::favorites::create_favorite_folder(name).await?)
}

#[tauri::command]
pub async fn favorites_delete_favorite_folder(folder_id: &str) -> Result<()> {
    Ok(theseus::favorites::delete_favorite_folder(folder_id).await?)
}

#[tauri::command]
pub async fn favorites_set_favorite_project_folder(
    project_id: &str,
    folder_id: Option<String>,
) -> Result<()> {
    Ok(theseus::favorites::set_favorite_project_folder(
        project_id, folder_id,
    )
    .await?)
}
