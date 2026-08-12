import {
	type BrowseInstallPlan,
	type BrowseInstallProject,
	createContext,
	flushInstallQueue,
} from '@modrinth/ui'
import { computed, type ComputedRef, type Ref, ref } from 'vue'

export type InstanceQueuedProject = BrowseInstallProject & {
	icon_url?: string | null
	categories?: string[]
	slug?: string | null
}

const INSTANCE_INSTALL_QUEUE_STORAGE_PREFIX = 'instance-install-queue'

function getStoredInstanceInstallQueueKey(instanceId: string | null) {
	if (!instanceId) return null
	return `${INSTANCE_INSTALL_QUEUE_STORAGE_PREFIX}:${instanceId}`
}

function readStoredInstanceInstallQueue(instanceId: string | null) {
	const key = getStoredInstanceInstallQueueKey(instanceId)
	if (!key || typeof localStorage === 'undefined') {
		return new Map<string, BrowseInstallPlan<InstanceQueuedProject>>()
	}

	try {
		const raw = localStorage.getItem(key)
		if (!raw) return new Map<string, BrowseInstallPlan<InstanceQueuedProject>>()

		const parsed = JSON.parse(raw)
		if (!Array.isArray(parsed)) return new Map<string, BrowseInstallPlan<InstanceQueuedProject>>()

		return new Map<string, BrowseInstallPlan<InstanceQueuedProject>>(parsed)
	} catch {
		return new Map<string, BrowseInstallPlan<InstanceQueuedProject>>()
	}
}

function writeStoredInstanceInstallQueue(
	instanceId: string | null,
	plans: Map<string, BrowseInstallPlan<InstanceQueuedProject>>,
) {
	const key = getStoredInstanceInstallQueueKey(instanceId)
	if (!key || typeof localStorage === 'undefined') return

	if (plans.size === 0) {
		localStorage.removeItem(key)
		return
	}

	localStorage.setItem(key, JSON.stringify(Array.from(plans.entries())))
}

export interface InstanceInstallQueueContext {
	setInstance: (instanceId: string | null) => void
	queuedProjectIds: ComputedRef<Set<string>>
	queuedCount: ComputedRef<number>
	queuedPlans: ComputedRef<BrowseInstallPlan<InstanceQueuedProject>[]>
	queue: {
		get: () => Map<string, BrowseInstallPlan<InstanceQueuedProject>>
		set: (plans: Map<string, BrowseInstallPlan<InstanceQueuedProject>>) => void
	}
	removeQueuedInstall: (projectId: string) => void
	clearQueuedInstalls: () => void
	isInstallingQueuedInstalls: Ref<boolean>
	flushQueuedInstalls: (
		install: (plan: BrowseInstallPlan<InstanceQueuedProject>) => Promise<void>,
	) => Promise<boolean>
}

export const [injectInstanceInstallQueue, provideInstanceInstallQueue] =
	createContext<InstanceInstallQueueContext>('root', 'instanceInstallQueue')

export function createInstanceInstallQueue(): InstanceInstallQueueContext {
	const currentInstanceId = ref<string | null>(null)
	const plans = ref<Map<string, BrowseInstallPlan<InstanceQueuedProject>>>(new Map())
	const isInstallingQueuedInstalls = ref(false)

	function setInstance(instanceId: string | null) {
		currentInstanceId.value = instanceId
		plans.value = readStoredInstanceInstallQueue(instanceId)
	}

	const queue = {
		get: () => plans.value,
		set(next: Map<string, BrowseInstallPlan<InstanceQueuedProject>>) {
			plans.value = next
			writeStoredInstanceInstallQueue(currentInstanceId.value, next)
		},
	}

	function removeQueuedInstall(projectId: string) {
		const next = new Map(plans.value)
		next.delete(projectId)
		queue.set(next)
	}

	function clearQueuedInstalls() {
		queue.set(new Map())
	}

	async function flushQueuedInstalls(
		install: (plan: BrowseInstallPlan<InstanceQueuedProject>) => Promise<void>,
	) {
		if (isInstallingQueuedInstalls.value) return false

		isInstallingQueuedInstalls.value = true
		try {
			const result = await flushInstallQueue({ queue, install })
			return result.ok
		} finally {
			isInstallingQueuedInstalls.value = false
		}
	}

	if (typeof window !== 'undefined') {
		window.addEventListener('storage', (event) => {
			if (!currentInstanceId.value) return
			if (event.key !== getStoredInstanceInstallQueueKey(currentInstanceId.value)) return
			plans.value = readStoredInstanceInstallQueue(currentInstanceId.value)
		})
	}

	return {
		setInstance,
		queuedProjectIds: computed(() => new Set(plans.value.keys())),
		queuedCount: computed(() => plans.value.size),
		queuedPlans: computed(() => Array.from(plans.value.values())),
		queue,
		removeQueuedInstall,
		clearQueuedInstalls,
		isInstallingQueuedInstalls,
		flushQueuedInstalls,
	}
}
