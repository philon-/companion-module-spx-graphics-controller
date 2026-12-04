const { InstanceBase, Regex, runEntrypoint, InstanceStatus } = require('@companion-module/base')
const UpgradeScripts = require('./upgrades')
const actions = require('./actions')
const variables = require('./variables')
const { buildGetRequest, isAuthFailure } = require('./request')
const { buildPresets, rundownItems } = require('./presets')

class ModuleInstance extends InstanceBase {
	constructor(internal) {
		super(internal)

		// Assign the methods from the listed files to this class
		Object.assign(this, {
			...actions,
			...variables,
		})
	}

	async init(config) {
		this.config = config
		this.initActions() // export actions
		this.initVariables() // export variable definitions
		this.setPresetDefinitions(buildPresets())
		if (await this.checkConnection()) await this.updatePresets()
	}

	// When module gets deleted
	async destroy() {
		this.log('debug', 'destroy')
	}

	async configUpdated(config) {
		this.config = config
		if (await this.checkConnection()) await this.updatePresets()
		else this.setPresetDefinitions(buildPresets())
	}

	// Sets the instance status from GET /api/v1/version (needs no API key).
	// True when SPX answered.
	async checkConnection() {
		const { host, port } = this.config
		if (!host || !port) {
			this.updateStatus(InstanceStatus.BadConfig, 'Set the SPX host and port')
			return false
		}
		this.updateStatus(InstanceStatus.Connecting)
		try {
			const res = await fetch(`http://${host}:${port}/api/v1/version`, { signal: AbortSignal.timeout(5000) })
			if (!res.ok) throw new Error('HTTP ' + res.status)
			const info = await res.json()
			this.updateStatus(InstanceStatus.Ok)
			this.log('info', `Connected to ${info.product || 'SPX'} ${info.version || ''} at ${host}:${port}`)
			return true
		} catch (error) {
			this.updateStatus(InstanceStatus.ConnectionFailure, error.message)
			this.log('warn', `Cannot reach SPX at ${host}:${port}: ${error.message}`)
			return false
		}
	}

	// The presets, with a Play button for each item of the rundown open in
	// SPX (GET /api/v1/rundown/get). On init, on a config change and by the
	// refreshPresets action: SPX logs every request, so it is not polled.
	async updatePresets() {
		let items = null // no rundown open, or SPX not reached
		const { host, port } = this.config
		if (host && port) {
			const request = buildGetRequest('/api/v1/rundown/get', this.config)
			try {
				const res = await fetch(request.url, { headers: request.headers, signal: AbortSignal.timeout(5000) })
				const text = await res.text()
				if (isAuthFailure(res.status, text)) {
					this.updateStatus(InstanceStatus.BadConfig, 'SPX refused the request: check the API key')
					this.log('warn', `Rundown item presets: SPX refused the request (${res.status})`)
				} else if (res.status === 404) {
					this.log('info', 'Rundown item presets: no rundown is open in SPX')
				} else if (!res.ok) {
					this.log('warn', `Rundown item presets: SPX answered ${res.status}: ${text}`)
				} else {
					items = rundownItems(JSON.parse(text))
					this.log('info', `Rundown item presets: ${items.length} items`)
				}
			} catch (error) {
				this.log('warn', `Rundown item presets: ${error.message}`)
			}
		}
		this.setPresetDefinitions(buildPresets(items))
	}

	// Return config fields for web config
	getConfigFields() {
		return [
			{
				type: 'static-text',
				id: 'info',
				width: 12,
				label: 'Information',
				value: 'This module connects to SPX Graphics Controller.',
			},
			{
				type: 'textinput',
				label: 'Target host',
				id: 'host',
				width: 6,
				default: '127.0.0.1',
				required: true,
			},
			{
				type: 'textinput',
				label: 'Target port',
				id: 'port',
				width: 6,
				regex: Regex.PORT,
				default: '5656',
				required: true,
			},
			{
				type: 'textinput',
				label: 'API key (only if set in SPX config.json, general.apikey)',
				id: 'apikey',
				width: 12,
				default: '',
			},
		]
	}
}

runEntrypoint(ModuleInstance, UpgradeScripts)
