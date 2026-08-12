use chrono::Utc;
use serde::{Deserialize, Serialize};
use sqlx::SqlitePool;
use uuid::Uuid;

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct FavoriteProject {
    pub project_id: String,
    pub slug: Option<String>,
    pub title: String,
    pub icon_url: Option<String>,
    pub categories: Vec<String>,
    pub added_at: i64,
    pub folder_id: Option<String>,
}

#[derive(Debug, sqlx::FromRow)]
struct FavoriteProjectRow {
    project_id: String,
    slug: Option<String>,
    title: String,
    icon_url: Option<String>,
    categories: String,
    added_at: i64,
    folder_id: Option<String>,
}

impl TryFrom<FavoriteProjectRow> for FavoriteProject {
    type Error = crate::Error;

    fn try_from(row: FavoriteProjectRow) -> crate::Result<Self> {
        Ok(Self {
            project_id: row.project_id,
            slug: row.slug,
            title: row.title,
            icon_url: row.icon_url,
            categories: serde_json::from_str(&row.categories)?,
            added_at: row.added_at,
            folder_id: row.folder_id,
        })
    }
}

#[derive(Clone, Debug, Serialize, Deserialize, sqlx::FromRow)]
pub struct FavoriteFolder {
    pub id: String,
    pub name: String,
    pub created_at: i64,
}

pub async fn get_favorite_projects(
    pool: &SqlitePool,
) -> crate::Result<Vec<FavoriteProject>> {
    let rows = sqlx::query_as::<_, FavoriteProjectRow>(
        "
		SELECT *
		FROM favorite_projects
		ORDER BY added_at DESC
		",
    )
    .fetch_all(pool)
    .await?;

    rows.into_iter().map(TryInto::try_into).collect()
}

#[allow(clippy::too_many_arguments)]
pub async fn add_favorite_project(
    project_id: &str,
    slug: Option<&str>,
    title: &str,
    icon_url: Option<&str>,
    categories: &[String],
    pool: &SqlitePool,
) -> crate::Result<()> {
    let categories = serde_json::to_string(categories)?;
    let added_at = Utc::now().timestamp();

    sqlx::query(
        "
		INSERT INTO favorite_projects (
			project_id,
			slug,
			title,
			icon_url,
			categories,
			added_at
		)
		VALUES (?, ?, ?, ?, ?, ?)
		ON CONFLICT (project_id) DO UPDATE SET
			slug = excluded.slug,
			title = excluded.title,
			icon_url = excluded.icon_url,
			categories = excluded.categories
		",
    )
    .bind(project_id)
    .bind(slug)
    .bind(title)
    .bind(icon_url)
    .bind(categories)
    .bind(added_at)
    .execute(pool)
    .await?;

    Ok(())
}

pub async fn remove_favorite_project(
    project_id: &str,
    pool: &SqlitePool,
) -> crate::Result<()> {
    sqlx::query(
        "
		DELETE FROM favorite_projects
		WHERE project_id = ?
		",
    )
    .bind(project_id)
    .execute(pool)
    .await?;

    Ok(())
}

pub async fn get_favorite_folders(
    pool: &SqlitePool,
) -> crate::Result<Vec<FavoriteFolder>> {
    let rows = sqlx::query_as::<_, FavoriteFolder>(
        "
		SELECT *
		FROM favorite_folders
		ORDER BY created_at ASC
		",
    )
    .fetch_all(pool)
    .await?;

    Ok(rows)
}

pub async fn create_favorite_folder(
    name: &str,
    pool: &SqlitePool,
) -> crate::Result<FavoriteFolder> {
    let id = Uuid::new_v4().to_string();
    let created_at = Utc::now().timestamp();

    sqlx::query(
        "
		INSERT INTO favorite_folders (id, name, created_at)
		VALUES (?, ?, ?)
		",
    )
    .bind(&id)
    .bind(name)
    .bind(created_at)
    .execute(pool)
    .await?;

    Ok(FavoriteFolder {
        id,
        name: name.to_string(),
        created_at,
    })
}

pub async fn delete_favorite_folder(
    folder_id: &str,
    pool: &SqlitePool,
) -> crate::Result<()> {
    let mut tx = pool.begin().await?;

    sqlx::query(
        "
		UPDATE favorite_projects
		SET folder_id = NULL
		WHERE folder_id = ?
		",
    )
    .bind(folder_id)
    .execute(&mut *tx)
    .await?;

    sqlx::query(
        "
		DELETE FROM favorite_folders
		WHERE id = ?
		",
    )
    .bind(folder_id)
    .execute(&mut *tx)
    .await?;

    tx.commit().await?;

    Ok(())
}

pub async fn set_favorite_project_folder(
    project_id: &str,
    folder_id: Option<&str>,
    pool: &SqlitePool,
) -> crate::Result<()> {
    sqlx::query(
        "
		UPDATE favorite_projects
		SET folder_id = ?
		WHERE project_id = ?
		",
    )
    .bind(folder_id)
    .bind(project_id)
    .execute(pool)
    .await?;

    Ok(())
}
