CREATE TABLE instance_custom_categories (
	id TEXT NOT NULL,
	instance_id TEXT NOT NULL,

	name TEXT NOT NULL,
	created_at INTEGER NOT NULL,

	PRIMARY KEY (id),
	FOREIGN KEY (instance_id) REFERENCES instances(id) ON DELETE CASCADE
);

CREATE INDEX instance_custom_categories_instance_id
	ON instance_custom_categories(instance_id);

CREATE TABLE instance_custom_category_assignments (
	instance_id TEXT NOT NULL,
	project_id TEXT NOT NULL,
	category_id TEXT NOT NULL,

	PRIMARY KEY (instance_id, project_id, category_id),
	FOREIGN KEY (category_id) REFERENCES instance_custom_categories(id) ON DELETE CASCADE
);

CREATE INDEX instance_custom_category_assignments_category_id
	ON instance_custom_category_assignments(category_id);
