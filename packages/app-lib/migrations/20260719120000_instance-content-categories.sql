CREATE TABLE instance_content_categories (
	instance_id TEXT NOT NULL,
	project_id TEXT NOT NULL,

	categories TEXT NOT NULL,
	version_number TEXT NULL,
	file_hash TEXT NULL,

	updated_at INTEGER NOT NULL,

	PRIMARY KEY (instance_id, project_id),
	FOREIGN KEY (instance_id) REFERENCES instances(id) ON DELETE CASCADE
);

CREATE INDEX instance_content_categories_instance_id
	ON instance_content_categories(instance_id);
