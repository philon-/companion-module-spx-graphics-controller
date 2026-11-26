// Requests built for each action (request.js). Run with: node --test

const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { buildRequest, parseDirectPlayoutBody, redact } = require('../request')

const config = { host: '10.0.0.5', port: '5656', apikey: '' }

describe('buildRequest', () => {
	it('builds the plain GET actions', () => {
		assert.deepEqual(buildRequest('play', {}, config), {
			method: 'GET',
			url: 'http://10.0.0.5:5656/api/v1/item/play',
			headers: {},
		})
		assert.equal(buildRequest('focusLast', {}, config).url, 'http://10.0.0.5:5656/api/v1/rundown/focusLast')
	})

	it('URL-encodes option values', () => {
		assert.equal(buildRequest('play_ID', { id: 'a/b?c' }, config).url, 'http://10.0.0.5:5656/api/v1/item/play/a%2Fb%3Fc')
		assert.equal(
			buildRequest('openRundown', { rundown: 'My Project/Rundown #1' }, config).url,
			'http://10.0.0.5:5656/api/v1/rundown/load?file=My%20Project%2FRundown%20%231'
		)
		assert.equal(
			buildRequest('controlRundownItem', { file: 'P/R', id: '12&3', command: 'stop' }, config).url,
			'http://10.0.0.5:5656/api/v1/controlRundownItemByID?file=P%2FR&item=12%263&command=stop'
		)
	})

	it('invokeTemplateFunction uses its options (was a ReferenceError in 2.0.1)', () => {
		const url = buildRequest(
			'invokeTemplateFunction',
			{ playserver: 'OVERLAY', playchannel: '1', playlayer: '19', webplayout: '19', customFunction: 'myFunc', params: 'Hello World' },
			config
		).url
		const q = new URL(url).searchParams
		assert.equal(new URL(url).pathname, '/api/v1/invokeTemplateFunction')
		assert.deepEqual(Object.fromEntries(q), {
			playserver: 'OVERLAY',
			playchannel: '1',
			playlayer: '19',
			webplayout: '19',
			function: 'myFunc',
			params: 'Hello World',
		})
	})

	it('posts the direct playout body as a JSON object', () => {
		const req = buildRequest('directplayout', { body: '{"command": "play", "webplayoutLayer": "20"}' }, config)
		assert.equal(req.method, 'POST')
		assert.equal(req.url, 'http://10.0.0.5:5656/api/v1/directplayout')
		assert.equal(req.headers['Content-Type'], 'application/json')
		assert.deepEqual(JSON.parse(req.body), { command: 'play', webplayoutLayer: '20' })
	})

	it('accepts the brace-less default body of older module versions', () => {
		assert.deepEqual(parseDirectPlayoutBody('"command": "play"'), { command: 'play' })
		assert.throws(() => parseDirectPlayoutBody('[1]'), /object/)
		assert.throws(() => parseDirectPlayoutBody('not json'))
	})

	it('sends the API key as a header and as a query/body parameter', () => {
		const keyed = { ...config, apikey: 'se cret' }
		const get = buildRequest('controlRundownItem', { file: 'P/R', id: '1', command: 'play' }, keyed)
		assert.equal(get.headers['X-API-Key'], 'se cret')
		assert.equal(new URL(get.url).searchParams.get('apikey'), 'se cret')
		assert.equal(new URL(buildRequest('play', {}, keyed).url).searchParams.get('apikey'), 'se cret')

		const post = buildRequest('directplayout', { body: '{"command":"stop"}' }, keyed)
		assert.equal(post.headers['X-API-Key'], 'se cret')
		assert.equal(JSON.parse(post.body).apikey, 'se cret')
	})

	it('rejects unknown actions', () => {
		assert.throws(() => buildRequest('nope', {}, config), /Unknown action/)
	})

	it('redacts the key for logging', () => {
		assert.equal(redact('http://h:1/api/v1/item/play?apikey=secret'), 'http://h:1/api/v1/item/play?apikey=***')
		assert.equal(redact('http://h:1/x?a=1&apikey=secret'), 'http://h:1/x?a=1&apikey=***')
	})
})
