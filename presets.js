// Presets: ready-made buttons to drag onto a page, in the Companion 3
// format (@companion-module/base 1.x). Kept free of Companion APIs, like
// request.js, so it can be tested with plain Node.
//
// - Playback and Navigation: one button per rundown command.
// - Rundown items: a Play button for each item of the rundown open in SPX
//   (GET /api/v1/rundown/get), and a button that refreshes these presets.
//   Presets are copied onto a page; buttons already placed do not change.

// As combineRgb() of @companion-module/base.
const rgb = (r, g, b) => ((r & 0xff) << 16) | ((g & 0xff) << 8) | (b & 0xff)
const WHITE = rgb(255, 255, 255)
const BLACK = rgb(0, 0, 0)

const ITEMS = 'Rundown items'

// [actionId, category, button text]
const COMMANDS = [
	['play', 'Playback', 'Start'],
	['continue', 'Playback', 'Continue'],
	['stop', 'Playback', 'Stop'],
	['stopAllLayers', 'Playback', 'Stop all layers'],
	['focusFirst', 'Navigation', 'First'],
	['focusPrevious', 'Navigation', 'Previous'],
	['focusNext', 'Navigation', 'Next'],
	['focusLast', 'Navigation', 'Last'],
]

function button(category, name, text, actionId, options = {}) {
	return {
		type: 'button',
		category,
		name,
		style: { text, size: 'auto', color: WHITE, bgcolor: BLACK },
		feedbacks: [],
		steps: [{ down: [{ actionId, options }], up: [] }],
	}
}

// The preset definitions, with a Play button for each of `items` (see
// rundownItems); null when no rundown is open or SPX cannot be reached.
function buildPresets(items = null) {
	const presets = {}
	for (const [actionId, category, text] of COMMANDS) {
		presets[actionId] = button(category, text, text, actionId)
	}
	presets.itemsInfo = {
		type: 'text',
		category: ITEMS,
		name: 'Items of the rundown open in SPX',
		text: !items
			? 'No rundown is open in the SPX controller (or SPX cannot be reached). Open one, then press Refresh.'
			: items.length
				? 'Each button plays its item in the rundown open in the SPX controller. After opening another rundown, press Refresh to list its items.'
				: 'The rundown open in the SPX controller has no items. Add some, then press Refresh.',
	}
	presets.refreshPresets = button(ITEMS, 'Refresh these presets', 'Refresh items', 'refreshPresets')
	for (const item of items || []) {
		presets['play_' + item.itemID] = button(ITEMS, 'Play ' + item.title, item.title, 'play_ID', { id: item.itemID })
	}
	return presets
}

// The items of a rundown as /api/v1/rundown/get returns it: [{ itemID, title }].
function rundownItems(rundown) {
	const templates = rundown && Array.isArray(rundown.templates) ? rundown.templates : []
	return templates
		.filter((t) => t && t.itemID !== undefined && t.itemID !== null && t.itemID !== '')
		.map((t) => ({ itemID: String(t.itemID), title: itemTitle(t) }))
}

// The first text field with a value (as the controller shows it), else
// the item's description, template file name or ID.
function itemTitle(template) {
	const fields = Array.isArray(template.DataFields) ? template.DataFields : []
	const text = fields.find((f) => f && f.ftype === 'textfield' && String(f.value ?? '').trim() !== '')
	if (text) return String(text.value).trim()
	if (template.description) return String(template.description)
	if (template.relpath) return String(template.relpath).split('/').pop()
	return String(template.itemID)
}

module.exports = { buildPresets, rundownItems }
