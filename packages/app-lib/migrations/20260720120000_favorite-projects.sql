CREATE TABLE favorite_projects (
	project_id TEXT NOT NULL,

	slug TEXT NULL,
	title TEXT NOT NULL,
	icon_url TEXT NULL,
	categories TEXT NOT NULL,

	added_at INTEGER NOT NULL,

	PRIMARY KEY (project_id)
);
