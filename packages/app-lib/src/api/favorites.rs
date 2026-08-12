//! Theseus favorite projects interface
use crate::state::{FavoriteFolder, FavoriteProject, State};

#[tracing::instrument]
pub async fn get_favorite_projects() -> crate::Result<Vec<FavoriteProject>> {
    let state = State::get().await?;
    crate::state::get_favorite_projects(&state.pool).await
}

#[tracing::instrument]
pub async fn add_favorite_project(
    project_id: &str,
    slug: Option<String>,
    title: &str,
    icon_url: Option<String>,
    categories: Vec<String>,
) -> crate::Result<()> {
    let state = State::get().await?;
    crate::state::add_favorite_project(
        project_id,
        slug.as_deref(),
        title,
        icon_url.as_deref(),
        &categories,
        &state.pool,
    )
    .await
}

#[tracing::instrument]
pub async fn remove_favorite_project(project_id: &str) -> crate::Result<()> {
    let state = State::get().await?;
    crate::state::remove_favorite_project(project_id, &state.pool).await
}

#[tracing::instrument]
pub async fn get_favorite_folders() -> crate::Result<Vec<FavoriteFolder>> {
    let state = State::get().await?;
    crate::state::get_favorite_folders(&state.pool).await
}

#[tracing::instrument]
pub async fn create_favorite_folder(name: &str) -> crate::Result<FavoriteFolder> {
    let state = State::get().await?;
    crate::state::create_favorite_folder(name, &state.pool).await
}

#[tracing::instrument]
pub async fn delete_favorite_folder(folder_id: &str) -> crate::Result<()> {
    let state = State::get().await?;
    crate::state::delete_favorite_folder(folder_id, &state.pool).await
}

#[tracing::instrument]
pub async fn set_favorite_project_folder(
    project_id: &str,
    folder_id: Option<String>,
) -> crate::Result<()> {
    let state = State::get().await?;
    crate::state::set_favorite_project_folder(
        project_id,
        folder_id.as_deref(),
        &state.pool,
    )
    .await
}
