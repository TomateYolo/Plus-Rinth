import type { Labrinth } from '@modrinth/api-client'
import {
	type BrowseInstallContentType,
	type BrowseInstallQueue,
	type BrowseInstallTarget,
	getTargetInstallPreferences,
	requestInstall,
} from '@modrinth/ui'

import { get_project, get_version_many } from '@/helpers/cache.js'
import type { InstanceQueuedProject } from '@/providers/instance-install-queue'

function resolveContentType(projectType: string): BrowseInstallContentType {
	return projectType === 'modpack' ||
		projectType === 'mod' ||
		projectType === 'plugin' ||
		projectType === 'datapack'
		? projectType
		: 'mod'
}

export async function addFavoriteToQueue(
	projectId: string,
	target: BrowseInstallTarget,
	queue: BrowseInstallQueue<InstanceQueuedProject>,
) {
	const project = await get_project(projectId, 'must_revalidate')
	const versions = (await get_version_many(
		project.versions,
		'must_revalidate',
	)) as Labrinth.Versions.v2.Version[]

	await requestInstall({
		project: {
			project_id: project.id,
			title: project.title,
			icon_url: project.icon_url,
			categories: project.categories,
			slug: project.slug,
		},
		contentType: resolveContentType(project.project_type),
		mode: 'queue',
		targetPreferences: getTargetInstallPreferences(target),
		getProjectVersions: async () => versions,
		queue,
	})
}
