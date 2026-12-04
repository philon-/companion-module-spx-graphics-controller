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
	return buildGetRequest(path(opt), config)
}

// A GET request to SPX, with the API key (if configured).
function buildGetRequest(path, config) {
	const apikey = String(config.apikey || '').trim()
	const headers = {}
	if (apikey) headers['X-API-Key'] = apikey
	let url = 'http://' + config.host + ':' + config.port + path
	if (apikey) url += (url.includes('?') ? '&' : '?') + 'apikey=' + enc(apikey)
	return { method: 'GET', url, headers }
}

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

// The URL without the API key, for logging.
function redact(url) {
	return String(url).replace(/([?&]apikey=)[^&]*/i, '$1***')
}

module.exports = { buildRequest, buildGetRequest, isAuthFailure, parseDirectPlayoutBody, redact }
