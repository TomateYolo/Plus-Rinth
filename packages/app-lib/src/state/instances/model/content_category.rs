use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ContentCategoryHistoryEntry {
    pub instance_id: String,
    pub project_id: String,
    pub categories: Vec<String>,
    pub version_number: Option<String>,
    pub file_hash: Option<String>,
    pub updated_at: DateTime<Utc>,
}
