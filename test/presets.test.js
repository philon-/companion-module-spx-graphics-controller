// Preset definitions (presets.js). Run with: node --test

const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { buildPresets, rundownItems } = require('../presets')

// The action IDs actions.js defines (it needs Companion to load).
const ACTION_IDS = [...fs.readFileSync(path.join(__dirname, '..', 'actions.js'), 'utf8').matchAll(/actions\.(\w+) = \{/g)].map(
	(m) => m[1]
)

const buttons = (presets) => Object.entries(presets).filter(([, p]) => p.type === 'button')
const actionOf = (preset) => preset.steps[0].down[0]

// A rundown as /api/v1/rundown/get returns it (shortened).
const RUNDOWN = {
	project: 'MyFirstProject',
	rundown: 'MyFirstRundown',
	templates: [
		{
			itemID: '1773083297693',
			out: 'manual',
			description: 'Namestrap left',
			relpath: '/softpix/html/Template_Pack_1.4.0/NAME_LEFT.html',
			DataFields: [
				{ ftype: 'instruction', value: 'You can leave any field empty' },
				{ field: 'f0', ftype: 'textfield', value: ' Palmer Joss ' },
				{ field: 'f1', ftype: 'textfield', value: 'Advisor' },
			],
		},
		{
			itemID: '1773083297692',
			out: '3000',
			description: 'Top right with icon',
			DataFields: [
				{ field: 'f0', ftype: 'textfield', value: '' },
				{ field: 'f1', ftype: 'filelist', value: 'none' },
			],
		},
		{ itemID: 1773083297690, out: 'none', relpath: '/softpix/html/Template_Pack_1.4.0/BUMPER.html' },
		{ itemID: '1773083297699' },
		{ out: 'manual', description: 'no ID: cannot be played by ID' },
	],
}

describe('buildPresets', () => {
	it('has a button for each playback and navigation command', () => {
		const presets = buildPresets()
		const commands = buttons(presets).filter(([, p]) => p.category !== 'Rundown items')
		assert.deepEqual(
			commands.map(([, p]) => [p.category, p.style.text, actionOf(p).actionId]),
			[
				['Playback', 'Start', 'play'],
				['Playback', 'Continue', 'continue'],
				['Playback', 'Stop', 'stop'],
				['Playback', 'Stop all layers', 'stopAllLayers'],
				['Navigation', 'First', 'focusFirst'],
				['Navigation', 'Previous', 'focusPrevious'],
				['Navigation', 'Next', 'focusNext'],
				['Navigation', 'Last', 'focusLast'],
			]
		)
	})

	it('builds buttons in the Companion 3 format', () => {
		for (const [id, p] of buttons(buildPresets(rundownItems(RUNDOWN)))) {
			assert.equal(typeof p.name, 'string', id)
			assert.deepEqual(Object.keys(p.style).sort(), ['bgcolor', 'color', 'size', 'text'], id)
			assert.equal(p.style.color, 0xffffff, id)
			assert.equal(p.style.bgcolor, 0x000000, id)
			assert.deepEqual(p.feedbacks, [], id)
			assert.equal(p.steps.length, 1, id)
			assert.deepEqual(p.steps[0].up, [], id)
			assert.equal(p.steps[0].down.length, 1, id)
		}
	})

	it('uses only actions that actions.js defines', () => {
		assert.ok(ACTION_IDS.includes('play_ID') && ACTION_IDS.includes('refreshPresets'), ACTION_IDS.join())
		for (const [id, p] of buttons(buildPresets(rundownItems(RUNDOWN)))) {
			assert.ok(ACTION_IDS.includes(actionOf(p).actionId), `${id}: ${actionOf(p).actionId}`)
		}
	})

	it('has a Play button for each rundown item, and the refresh button', () => {
		const presets = buildPresets(rundownItems(RUNDOWN))
		const items = buttons(presets).filter(([, p]) => p.category === 'Rundown items')
		assert.deepEqual(
			items.map(([id, p]) => [id, p.name, p.style.text, actionOf(p)]),
			[
				['refreshPresets', 'Refresh these presets', 'Refresh items', { actionId: 'refreshPresets', options: {} }],
				['play_1773083297693', 'Play Palmer Joss', 'Palmer Joss', { actionId: 'play_ID', options: { id: '1773083297693' } }],
				['play_1773083297692', 'Play Top right with icon', 'Top right with icon', { actionId: 'play_ID', options: { id: '1773083297692' } }],
				['play_1773083297690', 'Play BUMPER.html', 'BUMPER.html', { actionId: 'play_ID', options: { id: '1773083297690' } }],
				['play_1773083297699', 'Play 1773083297699', '1773083297699', { actionId: 'play_ID', options: { id: '1773083297699' } }],
			]
		)
	})

	it('explains the rundown items, that the open rundown has none, or that none is open', () => {
		assert.match(buildPresets(rundownItems(RUNDOWN)).itemsInfo.text, /press Refresh to list its items/)
		assert.match(buildPresets([]).itemsInfo.text, /has no items/)
		assert.match(buildPresets(null).itemsInfo.text, /No rundown is open/)
		assert.match(buildPresets().itemsInfo.text, /No rundown is open/)
		assert.equal(buildPresets().itemsInfo.type, 'text')
		assert.deepEqual(Object.keys(buildPresets([])), Object.keys(buildPresets(null)), 'no item buttons either way')
	})
})

describe('rundownItems', () => {
	it('titles an item by its first text field with a value, else its description, file name or ID', () => {
		assert.deepEqual(rundownItems(RUNDOWN), [
			{ itemID: '1773083297693', title: 'Palmer Joss' },
			{ itemID: '1773083297692', title: 'Top right with icon' },
			{ itemID: '1773083297690', title: 'BUMPER.html' },
			{ itemID: '1773083297699', title: '1773083297699' },
		])
	})

	it('has no items for an answer without templates', () => {
		for (const answer of [undefined, null, {}, { templates: null }, { templates: 'x' }, []]) {
			assert.deepEqual(rundownItems(answer), [], JSON.stringify(answer))
		}
	})
})
