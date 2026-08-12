//! External fork extensions ("plugins") — user-installed JS modules loaded at runtime by the
//! frontend. This module only deals with the files on disk: discovering installed extensions
//! and installing/removing them from a zip. Running the extension's code happens entirely in
//! the frontend, since it is plain JS/Vue and never touches Rust.
use std::io::Read;

use serde::{Deserialize, Serialize};

use crate::state::DirectoryInfo;

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ExtensionManifest {
    pub id: String,
    pub name: String,
    pub description: String,
    pub version: String,
    /// Path to the JS entry file, relative to the extension's own folder.
    pub entry: String,
}

fn is_valid_extension_id(id: &str) -> bool {
    !id.is_empty()
        && id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
}

pub async fn list_extensions(
    dirs: &DirectoryInfo,
) -> crate::Result<Vec<ExtensionManifest>> {
    let dir = dirs.extensions_dir();
    if !dir.exists() {
        return Ok(Vec::new());
    }

    let mut result = Vec::new();
    let mut entries = tokio::fs::read_dir(&dir).await?;
    while let Some(entry) = entries.next_entry().await? {
        if !entry.file_type().await?.is_dir() {
            continue;
        }

        let manifest_path = entry.path().join("manifest.json");
        let Ok(content) = tokio::fs::read_to_string(&manifest_path).await else {
            continue;
        };
        let Ok(manifest) = serde_json::from_str::<ExtensionManifest>(&content)
        else {
            continue;
        };
        if is_valid_extension_id(&manifest.id) {
            result.push(manifest);
        }
    }

    result.sort_by(|a, b| a.name.cmp(&b.name));
    Ok(result)
}

/// Resolves the absolute path to an installed extension's entry file, so the frontend can load
/// it through Tauri's asset protocol (a real http://asset.localhost URL) instead of a blob:/data:
/// URL or eval — both of which turned out to be unreliable in the WebView2 engine Tauri uses on
/// Windows, and unsafe-eval can't be enabled through CSP config either.
pub async fn get_extension_entry_path(
    id: &str,
    dirs: &DirectoryInfo,
) -> crate::Result<String> {
    if !is_valid_extension_id(id) {
        return Err(crate::ErrorKind::InputError(
            "Invalid extension id".to_string(),
        )
        .into());
    }

    let extension_dir = dirs.extensions_dir().join(id);
    let manifest_path = extension_dir.join("manifest.json");
    let content = tokio::fs::read_to_string(&manifest_path)
        .await
        .map_err(|_| {
            crate::Error::from(crate::ErrorKind::InputError(
                "Extension is not installed".to_string(),
            ))
        })?;
    let manifest: ExtensionManifest =
        serde_json::from_str(&content).map_err(|_| {
            crate::Error::from(crate::ErrorKind::InputError(
                "Invalid extension manifest".to_string(),
            ))
        })?;

    let entry_path = extension_dir.join(&manifest.entry);
    if !entry_path.starts_with(&extension_dir) {
        return Err(crate::ErrorKind::InputError(
            "Extension entry path escapes its own folder".to_string(),
        )
        .into());
    }

    if !entry_path.exists() {
        return Err(crate::ErrorKind::InputError(
            "Extension entry file does not exist".to_string(),
        )
        .into());
    }

    Ok(entry_path.to_string_lossy().to_string())
}

/// Extracts a zip file into the extensions folder, using the id declared in the zip's own
/// `manifest.json`. Runs synchronously (the zip crate is blocking) — acceptable since extension
/// packages are small and this only runs from a one-off, user-initiated install action.
pub fn install_extension_from_zip(
    zip_path: &std::path::Path,
    extensions_dir: &std::path::Path,
) -> crate::Result<ExtensionManifest> {
    let file = std::fs::File::open(zip_path).map_err(|_| {
        crate::Error::from(crate::ErrorKind::InputError(
            "Failed to open plugin zip".to_string(),
        ))
    })?;
    let mut archive = zip::ZipArchive::new(file).map_err(|_| {
        crate::Error::from(crate::ErrorKind::InputError(
            "Failed to read plugin zip".to_string(),
        ))
    })?;

    let manifest: ExtensionManifest = {
        let mut manifest_file =
            archive.by_name("manifest.json").map_err(|_| {
                crate::Error::from(crate::ErrorKind::InputError(
                    "Plugin zip is missing manifest.json at its root".to_string(),
                ))
            })?;
        let mut content = String::new();
        manifest_file
            .read_to_string(&mut content)
            .map_err(|_| {
                crate::Error::from(crate::ErrorKind::InputError(
                    "Failed to read manifest.json".to_string(),
                ))
            })?;
        serde_json::from_str(&content).map_err(|_| {
            crate::Error::from(crate::ErrorKind::InputError(
                "manifest.json is not valid — expected id, name, description, version, entry"
                    .to_string(),
            ))
        })?
    };

    if !is_valid_extension_id(&manifest.id) {
        return Err(crate::ErrorKind::InputError(
            "Plugin id must be non-empty and only contain letters, numbers, - or _".to_string(),
        )
        .into());
    }

    std::fs::create_dir_all(extensions_dir).map_err(|_| {
        crate::Error::from(crate::ErrorKind::InputError(
            "Failed to create extensions directory".to_string(),
        ))
    })?;

    let target_dir = extensions_dir.join(&manifest.id);
    if target_dir.exists() {
        std::fs::remove_dir_all(&target_dir).map_err(|_| {
            crate::Error::from(crate::ErrorKind::InputError(
                "Failed to remove previous version of this plugin".to_string(),
            ))
        })?;
    }

    archive.extract(&target_dir).map_err(|_| {
        crate::Error::from(crate::ErrorKind::InputError(
            "Failed to extract plugin zip".to_string(),
        ))
    })?;

    Ok(manifest)
}

pub async fn uninstall_extension(
    id: &str,
    dirs: &DirectoryInfo,
) -> crate::Result<()> {
    if !is_valid_extension_id(id) {
        return Err(crate::ErrorKind::InputError(
            "Invalid extension id".to_string(),
        )
        .into());
    }

    let target_dir = dirs.extensions_dir().join(id);
    if target_dir.exists() {
        crate::util::io::remove_dir_all(target_dir).await?;
    }

    Ok(())
}
