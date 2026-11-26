// Builds the HTTP request for an action: { method, url, headers, body }.
// Kept free of Companion APIs so it can be tested with plain Node.
//
// The API key (if configured) is sent as an X-API-Key header, and also as
// the `apikey` query parameter (GET) or body field (POST), which is what
// SPX versions without header support read.

// Path (and query) of each action. Option values are URL encoded.
const PATHS = {
	play: () => '/api/v1/item/play',
	play_ID: (opt) => '/api/v1/item/play/' + enc(opt.id),
	continue: () => '/api/v1/item/continue',
	continue_ID: (opt) => '/api/v1/item/continue/' + enc(opt.id),
	stop: () => '/api/v1/item/stop',
	stop_ID: (opt) => '/api/v1/item/stop/' + enc(opt.id),
	focusFirst: () => '/api/v1/rundown/focusFirst',
	focusNext: () => '/api/v1/rundown/focusNext',
	focusPrevious: () => '/api/v1/rundown/focusPrevious',
	focusLast: () => '/api/v1/rundown/focusLast',
	stopAllLayers: () => '/api/v1/rundown/stopAllLayers',
	openRundown: (opt) => '/api/v1/rundown/load?' + query({ file: opt.rundown }),
	controlRundownItem: (opt) =>
		'/api/v1/controlRundownItemByID?' + query({ file: opt.file, item: opt.id, command: opt.command }),
	invokeTemplateFunction: (opt) =>
		'/api/v1/invokeTemplateFunction?' +
		query({
			playserver: opt.playserver,
			playchannel: opt.playchannel,
			playlayer: opt.playlayer,
			webplayout: opt.webplayout,
			function: opt.customFunction,
			params: opt.params,
		}),
}

function enc(value) {
	return encodeURIComponent(value === undefined || value === null ? '' : String(value))
}

function query(params) {
	return Object.entries(params)
		.map(([key, value]) => enc(key) + '=' + enc(value))
		.join('&')
}

// The direct playout text box holds a JSON object. Older versions of this
// module had a default without the surrounding braces; accept that too.
function parseDirectPlayoutBody(text) {
	const trimmed = String(text || '').trim()
	const json = /^[[{]/.test(trimmed) ? trimmed : '{' + trimmed + '}'
	const body = JSON.parse(json)
	if (!body || typeof body !== 'object' || Array.isArray(body)) {
		throw new Error('JSON body must be an object')
	}
	return body
}

// Throws for an unknown action or an invalid direct playout body.
function buildRequest(actionId, options, config) {
	const opt = options || {}
	const base = 'http://' + config.host + ':' + config.port
	const apikey = String(config.apikey || '').trim()
	const headers = {}
	if (apikey) headers['X-API-Key'] = apikey

	if (actionId === 'directplayout') {
		const body = parseDirectPlayoutBody(opt.body)
		if (apikey) body.apikey = apikey
		headers['Content-Type'] = 'application/json'
		return { method: 'POST', url: base + '/api/v1/directplayout', headers, body: JSON.stringify(body) }
	}

	const path = PATHS[actionId]
	if (!path) throw new Error('Unknown action ' + actionId)
	let url = base + path(opt)
	if (apikey) url += (url.includes('?') ? '&' : '?') + 'apikey=' + enc(apikey)
	return { method: 'GET', url, headers }
}

// The URL without the API key, for logging.
function redact(url) {
	return String(url).replace(/([?&]apikey=)[^&]*/i, '$1***')
}

module.exports = { buildRequest, parseDirectPlayoutBody, redact }
