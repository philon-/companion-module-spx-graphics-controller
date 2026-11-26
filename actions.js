const { InstanceStatus } = require('@companion-module/base')
const { buildRequest, redact } = require('./request')

// 401/403, or (SPX versions before 401 responses) a 200 with an API key error.
function isAuthFailure(status, text) {
	if (status === 401 || status === 403) return true
	if (status !== 200) return false
	try {
		return /api ?key/i.test(JSON.parse(text).error || '')
	} catch (e) {
		return false
	}
}

module.exports = {
	// Define and expose available actions to SPX
	initActions: function () {
		let self = this;
		let actions = {};

		actions.play = {
			name: "Start focused item",
			options: [],
			callback: function (action) {
				self.doAction(action)
			}
		};

		actions.play_ID = {
			name: 'Start item by ID',
			options: [
				{
					type: 'textinput',
					label: 'ID',
					id: 'id',
					default: '0123456789',
				},
			],
			callback: function (action) {
				self.doAction(action)
			}
		};


		actions.continue = {
			name: 'Continue focused item',
			options: [],
			callback: function (action) {
				self.doAction(action)
			},
		}

		actions.continue_ID = {
			name: 'Continue item by ID',
			options: [
				{
					type: 'textinput',
					label: 'ID',
					id: 'id',
					default: '0123456789',
				},
			],
			callback: function (action) {
				self.doAction(action)
			},
		}

		actions.stop = {
			name: 'Stop focused item',
			options: [],
			callback: function (action) {
				self.doAction(action)
			},
		}

		actions.stop_ID = {
			name: 'Stop item by ID',
			options: [
				{
					type: 'textinput',
					label: 'ID',
					id: 'id',
					default: '0123456789',
				},
			],
			callback: function (action) {
				self.doAction(action)
			},
		}

		actions.focusFirst = {
			name: 'Focus on the first item',
			options: [],
			callback: function (action) {
				self.doAction(action)
			},
		}

		actions.focusNext = {
			name: 'Focus on the next item',
			options: [],
			callback: function (action) {
				self.doAction(action)
			},
		}

		actions.focusPrevious = {
			name: 'Focus on the previous item',
			options: [],
			callback: function (action) {
				self.doAction(action)
			},
		}

		actions.focusLast = {
			name: 'Focus on the last item',
			options: [],
			callback: function (action) {
				self.doAction(action)
			},
		}

		actions.stopAllLayers = {
			name: 'Stop all layers',
			options: [],
			callback: function (action) {
				self.doAction(action)
			},
		}

		actions.openRundown = {
			name: 'Open rundown',
			options: [
				{
					type: 'textinput',
					label: 'project/file',
					id: 'rundown',
					default: 'MyFirstProject/MyFirstRundown',
				},
			],
			callback: function (action) {
				self.doAction(action)
			},
		}


		actions.controlRundownItem = {
			name: 'Play/Stop/Continue an item from a known rundown',
			options: [
				{
					type: 'textinput',
					label: 'Project/file',
					id: 'file',
					default: 'MyFirstProject/MyFirstRundown',
				},
				{
					type: 'textinput',
					label: 'Id',
					id: 'id',
					default: '0123456789',
				},
				{
					type: 'dropdown',
					label: 'Action',
					id: 'command',
					choices: [
						{ id: 'play', label: 'Play' },
						{ id: 'stop', label: 'Stop' },
						{ id: 'continue', label: 'Continue' },
					],
					default: 'play',
				},
			],
			callback: function (action) {
				self.doAction(action)
			},
		}

		actions.directplayout = {
			name: 'Direct playout',
			options: [
				{
					type: 'textinput',
					label: 'JSON body',
					id: 'body',
					default:
						'{"casparServer": "OVERLAY", "casparChannel": "1", "casparLayer": "20", "webplayoutLayer": "20", "relativeTemplatePath": "vendor/pack/templatefile.html", "command": "play"}',
				},
			],
			callback: function (action) {
				self.doAction(action)
			},
		}

		actions.invokeTemplateFunction = {
			name: 'Invoke template function',
			options: [
				{
					type: 'textinput',
					label: 'playserver',
					id: 'playserver',
					default: 'OVERLAY',
				},
				{
					type: 'textinput',
					label: 'playchannel',
					id: 'playchannel',
					default: '1',
				},
				{
					type: 'textinput',
					label: 'playlayer',
					id: 'playlayer',
					default: '19',
				},
				{
					type: 'textinput',
					label: 'webplayout',
					id: 'webplayout',
					default: '19',
				},
				{
					type: 'textinput',
					label: 'prepopulated',
					id: 'prepopulated',
					default: 'true',
				},
				{
					type: 'textinput',
					label: 'relpath',
					id: 'relpath',
					default: 'we_need_some_filename_here_to_prevent_errors.html',
				},
				{
					type: 'textinput',
					label: 'command',
					id: 'command',
					default: 'invoke',
				},
				{
					type: 'textinput',
					label: 'customFunction',
					id: 'customFunction',
					default: 'myCustomTemplateFunction',
				},
				{
					type: 'textinput',
					label: 'params',
					id: 'params',
					default: 'Hello World',
				},
			],
			callback: function (action) {
				self.doAction(action)
			},
		}

		self.setActionDefinitions(actions);
	},

	// Select action and make API call
	doAction: async function (act) {
		let request
		try {
			request = buildRequest(act.actionId, act.options, this.config)
		} catch (error) {
			this.log('error', `${act.actionId}: ${error.message}`)
			return
		}
		this.log('debug', `${request.method} ${redact(request.url)}`)

		let res, text
		try {
			res = await fetch(request.url, {
				method: request.method,
				headers: request.headers,
				body: request.body,
				signal: AbortSignal.timeout(5000),
			})
			text = await res.text()
		} catch (error) {
			this.updateStatus(InstanceStatus.ConnectionFailure, error.message)
			this.log('error', `${act.actionId}: cannot reach SPX at ${this.config.host}:${this.config.port} (${error.message})`)
			return
		}

		if (isAuthFailure(res.status, text)) {
			this.updateStatus(InstanceStatus.BadConfig, 'SPX refused the request: check the API key')
			this.log('warn', `${act.actionId}: SPX refused the request (${res.status}): ${text}`)
			return
		}
		this.updateStatus(InstanceStatus.Ok)
		if (res.ok) {
			this.log('debug', `${act.actionId}: ${text}`)
		} else {
			this.log('warn', `${act.actionId}: SPX answered ${res.status}: ${text}`)
		}
	},
}