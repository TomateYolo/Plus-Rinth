//! Theseus fork extensions ("plugins") interface
use crate::state::{ExtensionManifest, State};

#[tracing::instrument]
pub async fn list_extensions() -> crate::Result<Vec<ExtensionManifest>> {
    let state = State::get().await?;
    crate::state::list_extensions(&state.directories).await
}

#[tracing::instrument]
pub async fn get_extension_entry_path(id: &str) -> crate::Result<String> {
    let state = State::get().await?;
    crate::state::get_extension_entry_path(id, &state.directories).await
}

#[tracing::instrument]
pub async fn install_extension_from_zip(
    zip_path: &str,
) -> crate::Result<ExtensionManifest> {
    let state = State::get().await?;
    let zip_path = std::path::PathBuf::from(zip_path);
    let extensions_dir = state.directories.extensions_dir();
    tokio::task::spawn_blocking(move || {
        crate::state::install_extension_from_zip(&zip_path, &extensions_dir)
    })
    .await
    .map_err(|_| {
        crate::Error::from(crate::ErrorKind::InputError(
            "Failed to install plugin".to_string(),
        ))
    })?
}

#[tracing::instrument]
pub async fn uninstall_extension(id: &str) -> crate::Result<()> {
    let state = State::get().await?;
    crate::state::uninstall_extension(id, &state.directories).await
}
