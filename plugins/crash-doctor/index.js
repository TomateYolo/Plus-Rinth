// Crash Doctor — example plugin for Plus-Rinth.
// Picks an instance, lists its logs, and on request analyzes the log text to guess which
// installed mod is most likely responsible for a crash.

function analyzeLog(text, contentItems) {
	const exceptionMatch = text.match(
		/(?:Description:\s*\n[^\n]+)|(?:Exception in thread[^\n]*)|(?:Caused by:[^\n]*)/i,
	)
	const exception = exceptionMatch ? exceptionMatch[0].trim() : null

	const suspects = []
	for (const item of contentItems) {
		const baseName = item.file_name.replace(/\.(jar|disabled)$/i, '')
		if (baseName.length > 3 && text.includes(baseName)) {
			suspects.push(item.title || item.file_name)
		}
	}

	const missingDeps = []
	const depBlockMatch = text.match(/Missing or unsupported mandatory dependencies:([\s\S]*?)\n\n/i)
	if (depBlockMatch) {
		for (const line of depBlockMatch[1].split('\n')) {
			const trimmed = line.trim()
			if (trimmed) missingDeps.push(trimmed)
		}
	}

	return { exception, suspects, missingDeps }
}

export default function setup(api) {
	const { h, ref, computed } = api.vue

	const CrashDoctorPage = {
		setup() {
			const instances = ref([])
			const selectedInstanceId = ref('')
			const logs = ref([])
			const selectedLogFilename = ref('')
			const rawOutput = ref('')
			const analysis = ref(null)
			const status = ref('idle')

			api.instances.list().then((list) => {
				instances.value = list
			})

			const selectedLog = computed(() =>
				logs.value.find((log) => log.filename === selectedLogFilename.value),
			)

			async function onInstanceChange(event) {
				const instanceId = event.target.value
				selectedInstanceId.value = instanceId
				selectedLogFilename.value = ''
				rawOutput.value = ''
				analysis.value = null
				logs.value = instanceId ? await api.logs.list(instanceId) : []
			}

			async function onAnalyze() {
				if (!selectedLog.value) return
				status.value = 'loading'
				try {
					const [output, contentItems] = await Promise.all([
						api.logs.getOutput(
							selectedInstanceId.value,
							selectedLog.value.log_type,
							selectedLog.value.filename,
						),
						api.instances.getContentItems(selectedInstanceId.value),
					])
					rawOutput.value = output
					analysis.value = analyzeLog(output, contentItems)
					status.value = 'done'
				} catch (err) {
					analysis.value = { error: err instanceof Error ? err.message : String(err) }
					status.value = 'done'
				}
			}

			return () =>
				h(
					'div',
					{ style: 'padding:1.5rem;display:flex;flex-direction:column;gap:1rem;max-width:48rem' },
					[
						h('h1', { style: 'margin:0' }, 'Crash Doctor'),
						h(
							'p',
							{ style: 'opacity:0.7;margin:0' },
							"Choisis une instance, puis un log, pour tenter d'identifier le mod fautif.",
						),
						h(
							'select',
							{ onChange: onInstanceChange, style: 'padding:0.5rem;max-width:20rem' },
							[
								h('option', { value: '' }, "Choisis une instance..."),
								...instances.value.map((instance) =>
									h('option', { value: instance.id }, instance.name),
								),
							],
						),
						selectedInstanceId.value &&
							h('div', { style: 'display:flex;flex-direction:column;gap:0.5rem' }, [
								h('strong', 'Logs disponibles :'),
								logs.value.length === 0
									? h('span', { style: 'opacity:0.7' }, 'Aucun log trouvé pour cette instance.')
									: h(
											'select',
											{
												value: selectedLogFilename.value,
												onChange: (e) => (selectedLogFilename.value = e.target.value),
												style: 'padding:0.5rem;max-width:20rem',
											},
											[
												h('option', { value: '' }, 'Choisis un log...'),
												...logs.value.map((log) =>
													h('option', { value: log.filename }, log.filename),
												),
											],
										),
								selectedLogFilename.value &&
									h(
										'button',
										{
											onClick: onAnalyze,
											style:
												'padding:0.5rem 1rem;width:fit-content;cursor:pointer;background:#8e32f3;color:white;border:none;border-radius:0.5rem',
										},
										status.value === 'loading' ? 'Analyse en cours...' : 'Analyser',
									),
							]),
						analysis.value &&
							h(
								'div',
								{
									style:
										'display:flex;flex-direction:column;gap:0.75rem;padding:1rem;border:1px solid rgba(255,255,255,0.15);border-radius:0.5rem',
								},
								analysis.value.error
									? [h('p', ['Erreur pendant l\'analyse : ', analysis.value.error])]
									: [
											h('h2', { style: 'margin:0;font-size:1.1rem' }, 'Résultat'),
											analysis.value.exception
												? h('p', [
														h('strong', 'Erreur détectée : '),
														h(
															'code',
															{ style: 'white-space:pre-wrap' },
															analysis.value.exception,
														),
													])
												: h('p', { style: 'opacity:0.7' }, 'Aucune exception clairement identifiée.'),
											analysis.value.suspects.length > 0
												? h('div', [
														h('strong', 'Mod(s) probablement en cause :'),
														h(
															'ul',
															analysis.value.suspects.map((suspect) => h('li', suspect)),
														),
													])
												: h(
														'p',
														{ style: 'opacity:0.7' },
														'Aucun mod suspect identifié automatiquement — regarde le log complet ci-dessous.',
													),
											analysis.value.missingDeps.length > 0 &&
												h('div', [
													h('strong', 'Dépendances manquantes détectées :'),
													h(
														'ul',
														analysis.value.missingDeps.map((dep) => h('li', dep)),
													),
												]),
										],
							),
						rawOutput.value &&
							h('details', [
								h('summary', { style: 'cursor:pointer' }, 'Voir le log complet'),
								h(
									'pre',
									{
										style:
											'max-height:24rem;overflow:auto;font-size:0.75rem;background:rgba(0,0,0,0.3);padding:0.75rem;border-radius:0.5rem',
									},
									rawOutput.value,
								),
							]),
					],
				)
		},
	}

	api.registerPage({
		path: '/plugin/crash-doctor',
		name: 'crash-doctor',
		navLabel: 'Crash Doctor',
		component: CrashDoctorPage,
	})
}
