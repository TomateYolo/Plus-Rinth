//! Theseus custom (user-defined) instance category interface
use crate::state::{CustomCategory, CustomCategoryAssignment, State};

#[tracing::instrument]
pub async fn get_custom_categories(
    instance_id: &str,
) -> crate::Result<Vec<CustomCategory>> {
    let state = State::get().await?;
    crate::state::get_custom_categories(instance_id, &state.pool).await
}

#[tracing::instrument]
pub async fn create_custom_category(
    instance_id: &str,
    name: &str,
) -> crate::Result<CustomCategory> {
    let state = State::get().await?;
    crate::state::create_custom_category(instance_id, name, &state.pool).await
}

#[tracing::instrument]
pub async fn delete_custom_category(category_id: &str) -> crate::Result<()> {
    let state = State::get().await?;
    crate::state::delete_custom_category(category_id, &state.pool).await
}

#[tracing::instrument]
pub async fn get_custom_category_assignments(
    instance_id: &str,
) -> crate::Result<Vec<CustomCategoryAssignment>> {
    let state = State::get().await?;
    crate::state::get_custom_category_assignments(instance_id, &state.pool)
        .await
}

#[tracing::instrument]
pub async fn set_project_custom_categories(
    instance_id: &str,
    project_id: &str,
    category_ids: Vec<String>,
) -> crate::Result<()> {
    let state = State::get().await?;
    crate::state::set_project_custom_categories(
        instance_id,
        project_id,
        &category_ids,
        &state.pool,
    )
    .await
}
