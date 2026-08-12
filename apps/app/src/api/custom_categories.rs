use crate::api::Result;
use theseus::data::{CustomCategory, CustomCategoryAssignment};

pub fn init<R: tauri::Runtime>() -> tauri::plugin::TauriPlugin<R> {
    tauri::plugin::Builder::new("custom-categories")
        .invoke_handler(tauri::generate_handler![
            custom_categories_get,
            custom_categories_create,
            custom_categories_delete,
            custom_categories_get_assignments,
            custom_categories_set_project_categories,
        ])
        .build()
}

#[tauri::command]
pub async fn custom_categories_get(
    instance_id: &str,
) -> Result<Vec<CustomCategory>> {
    Ok(theseus::custom_categories::get_custom_categories(instance_id).await?)
}

#[tauri::command]
pub async fn custom_categories_create(
    instance_id: &str,
    name: &str,
) -> Result<CustomCategory> {
    Ok(
        theseus::custom_categories::create_custom_category(instance_id, name)
            .await?,
    )
}

#[tauri::command]
pub async fn custom_categories_delete(category_id: &str) -> Result<()> {
    Ok(theseus::custom_categories::delete_custom_category(category_id).await?)
}

#[tauri::command]
pub async fn custom_categories_get_assignments(
    instance_id: &str,
) -> Result<Vec<CustomCategoryAssignment>> {
    Ok(theseus::custom_categories::get_custom_category_assignments(
        instance_id,
    )
    .await?)
}

#[tauri::command]
pub async fn custom_categories_set_project_categories(
    instance_id: &str,
    project_id: &str,
    category_ids: Vec<String>,
) -> Result<()> {
    Ok(theseus::custom_categories::set_project_custom_categories(
        instance_id,
        project_id,
        category_ids,
    )
    .await?)
}
