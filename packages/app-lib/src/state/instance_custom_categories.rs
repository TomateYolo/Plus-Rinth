use chrono::Utc;
use serde::{Deserialize, Serialize};
use sqlx::SqlitePool;
use uuid::Uuid;

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct CustomCategory {
    pub id: String,
    pub instance_id: String,
    pub name: String,
    pub created_at: i64,
}

#[derive(Debug, sqlx::FromRow)]
struct CustomCategoryRow {
    id: String,
    instance_id: String,
    name: String,
    created_at: i64,
}

impl From<CustomCategoryRow> for CustomCategory {
    fn from(row: CustomCategoryRow) -> Self {
        Self {
            id: row.id,
            instance_id: row.instance_id,
            name: row.name,
            created_at: row.created_at,
        }
    }
}

#[derive(Clone, Debug, Serialize, Deserialize, sqlx::FromRow)]
pub struct CustomCategoryAssignment {
    pub project_id: String,
    pub category_id: String,
}

pub async fn get_custom_categories(
    instance_id: &str,
    pool: &SqlitePool,
) -> crate::Result<Vec<CustomCategory>> {
    let rows = sqlx::query_as::<_, CustomCategoryRow>(
        "
		SELECT *
		FROM instance_custom_categories
		WHERE instance_id = ?
		ORDER BY created_at ASC
		",
    )
    .bind(instance_id)
    .fetch_all(pool)
    .await?;

    Ok(rows.into_iter().map(Into::into).collect())
}

pub async fn create_custom_category(
    instance_id: &str,
    name: &str,
    pool: &SqlitePool,
) -> crate::Result<CustomCategory> {
    let id = Uuid::new_v4().to_string();
    let created_at = Utc::now().timestamp();

    sqlx::query(
        "
		INSERT INTO instance_custom_categories (id, instance_id, name, created_at)
		VALUES (?, ?, ?, ?)
		",
    )
    .bind(&id)
    .bind(instance_id)
    .bind(name)
    .bind(created_at)
    .execute(pool)
    .await?;

    Ok(CustomCategory {
        id,
        instance_id: instance_id.to_string(),
        name: name.to_string(),
        created_at,
    })
}

pub async fn delete_custom_category(
    category_id: &str,
    pool: &SqlitePool,
) -> crate::Result<()> {
    sqlx::query(
        "
		DELETE FROM instance_custom_categories
		WHERE id = ?
		",
    )
    .bind(category_id)
    .execute(pool)
    .await?;

    Ok(())
}

pub async fn get_custom_category_assignments(
    instance_id: &str,
    pool: &SqlitePool,
) -> crate::Result<Vec<CustomCategoryAssignment>> {
    let rows = sqlx::query_as::<_, CustomCategoryAssignment>(
        "
		SELECT project_id, category_id
		FROM instance_custom_category_assignments
		WHERE instance_id = ?
		",
    )
    .bind(instance_id)
    .fetch_all(pool)
    .await?;

    Ok(rows)
}

pub async fn set_project_custom_categories(
    instance_id: &str,
    project_id: &str,
    category_ids: &[String],
    pool: &SqlitePool,
) -> crate::Result<()> {
    let mut tx = pool.begin().await?;

    sqlx::query(
        "
		DELETE FROM instance_custom_category_assignments
		WHERE instance_id = ? AND project_id = ?
		",
    )
    .bind(instance_id)
    .bind(project_id)
    .execute(&mut *tx)
    .await?;

    for category_id in category_ids {
        sqlx::query(
            "
			INSERT INTO instance_custom_category_assignments (
				instance_id,
				project_id,
				category_id
			)
			VALUES (?, ?, ?)
			",
        )
        .bind(instance_id)
        .bind(project_id)
        .bind(category_id)
        .execute(&mut *tx)
        .await?;
    }

    tx.commit().await?;

    Ok(())
}
