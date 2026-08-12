CREATE TABLE favorite_folders (
	id TEXT NOT NULL PRIMARY KEY,
	name TEXT NOT NULL,
	created_at INTEGER NOT NULL
);

ALTER TABLE favorite_projects ADD COLUMN folder_id TEXT NULL;
