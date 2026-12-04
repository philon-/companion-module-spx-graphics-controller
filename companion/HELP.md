SPX is an open source graphics controller that runs graphics using HTML and Javascript templates. In addition to the web renderer it also interfaces with Casper CG.
[https://www.spxgc.com/]
[https://github.com/TuomoKu/SPX-GC]

## Configuration

* **Target host / port**: the machine running SPX and its port (SPX default 5656).
* **API key**: only needed when `general.apikey` is set in SPX's `config.json`. SPX requires an API key whenever login (a username) is configured. Without the right key, the instance status shows *Bad configuration*.

The instance status shows whether SPX is reachable; failed commands are written to the module log.

## Direct commands
Commands which does not require any specific rundown

* Execute a direct play/continue/stop -command to a template without current rundown. The JSON body is an object, for example `{"webplayoutLayer": "2", "relativeTemplatePath": "vendor/pack/template.html", "command": "play"}`
* Call a function in a template that is on air (`/api/v1/invokeTemplateFunction`)

## Rundown commands and navigation
Commands to load playlists, move focus on the opened rundown etc.

* Move focus to the first item on the rundown
* Move focus down to the next item
* Move focus up to the previous item
* Move focus to the last item on the 
* Animate all layers out (does not clear layers)
* Open rundown from project / file ** NEEDS TESTING **

## Playback controls
Commands for rundown items.

* Start focused item
* Continue
* Stop focused item
* Start item by ID
* Continue to item by ID
* Stop item by ID

## Presets
Ready-made buttons, in the presets panel:

* **Playback**: Start, Continue, Stop, Stop all layers (the focused item)
* **Navigation**: First, Previous, Next, Last
* **Rundown items**: a Play button for each item of the rundown open in the SPX controller, titled by its first text field. The list is read when the module connects; after opening another rundown in SPX, press the *Refresh items* button (the *Refresh rundown item presets* action) to list its items. Buttons already on a page do not change.