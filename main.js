const { InstanceBase, Regex, runEntrypoint, InstanceStatus } = require('@companion-module/base')
const UpgradeScripts = require('./upgrades')
const actions = require('./actions')
const variables = require('./variables')

class ModuleInstance extends InstanceBase {
	constructor(internal) {
		super(internal)

		// Assign the methods from the listed files to this class
		Object.assign(this, {
			...actions,
			...variables,
			//...presets, //TODO: convert to companion 3
		})
	}

	async init(config) {
		this.config = config
		this.initActions() // export actions
		this.initVariables() // export variable definitions
		await this.checkConnection()
	}

	// When module gets deleted
	async destroy() {
		this.log('debug', 'destroy')
	}

	async configUpdated(config) {
		this.config = config
		await this.checkConnection()
	}

	// Sets the instance status from GET /api/v1/version (needs no API key).
	async checkConnection() {
		const { host, port } = this.config
		if (!host || !port) {
			this.updateStatus(InstanceStatus.BadConfig, 'Set the SPX host and port')
			return
		}
		this.updateStatus(InstanceStatus.Connecting)
		try {
			const res = await fetch(`http://${host}:${port}/api/v1/version`, { signal: AbortSignal.timeout(5000) })
			if (!res.ok) throw new Error('HTTP ' + res.status)
			const info = await res.json()
			this.updateStatus(InstanceStatus.Ok)
			this.log('info', `Connected to ${info.product || 'SPX'} ${info.version || ''} at ${host}:${port}`)
		} catch (error) {
			this.updateStatus(InstanceStatus.ConnectionFailure, error.message)
			this.log('warn', `Cannot reach SPX at ${host}:${port}: ${error.message}`)
		}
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
