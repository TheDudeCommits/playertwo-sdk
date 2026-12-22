# Signs of an unfinished game

Each one is quick to check on a sheet or in a minute of play. Grouped by where you see it, the most noticed first.

## The picture

| Sign | Check | Usual cause |
| --- | --- | --- |
| Things float or sink | A dark line or soft shade where every object meets the ground | No contact shadow; the model's origin isn't at its feet |
| Bare ground up to the horizon | Turn all the way round in the main places | The set was dressed only where the first camera looked |
| Large flat surfaces near the lens | Nothing without detail fills a third of the picture | A wall or vehicle side made for a distance, seen close |
| Detail at two sizes | Dots of texture the same size on neighbouring things | Models from several sources, each at its own scale |
| Enemy and wall in the same tone | `readable.mjs` from `playertwo-look`, or squint | The palette was picked for mood, one thing at a time |
| Everything the same shine | Metal, skin, cloth and stone answer a moving light differently | One roughness value for all |
| Grey blacks or burnt whites | The histogram uses the range but doesn't pile up at an end | Two tone curves, or vertex colours that were never made linear |
| A visible end of the world | Fog, a skyline or a wall closes every view | The far plane was left as it came |
| Repeats you can count | No tile or tree recognisable three times in one view | One prop with no turn, size or tint |
| Shadow edges that crawl | Walk slowly past a post and watch the edge | The shadow box follows the camera freely: see `playertwo-lighting` |

## Movement

| Sign | Check | Usual cause |
| --- | --- | --- |
| Sliding feet | The planted foot keeps its place on the ground | Speed and animation were set apart |
| Everyone in step | Two of the same enemy side by side never match | Clips all start at zero |
| Poses that jump | Strip of 12 frames across each change of clip | No blend, or a blend between unlike poses |
| Shaking hands or weapons | Strip of a still pose: nothing moves back and forth | Two systems place the same bone |
| Things pass through each other | Weapon and body, cape and leg, camera and wall | No contact test; see `playertwo-scene-check` |
| Camera hits a wall and jumps | Back into every corner | The camera's distance changes at once, both ways |

## The screen around it

| Sign | Check | Usual cause |
| --- | --- | --- |
| Default font or browser button | Every word on every screen, errors included | Menus made last |
| Text off its line | Numbers that change don't shift their neighbours | No tabular figures, no fixed width |
| Words that explain a control the player already used | Play twice | No memory of what was learned |
| A black screen with no sign of life | From Play to the first picture | Nothing drawn before the first download |
| Debug text, test names, "undefined" | Search every screen at the smallest and largest size | Nobody looked |

## Sound

| Sign | Check | Usual cause |
| --- | --- | --- |
| Silence where something happened | Play with eyes shut: name each event | Sounds were added for the main action only |
| The same sample again and again | Ten quick repeats | One take, no variation |
| Music that stops and starts over | Die, retry, open the menu | The track belongs to the scene |
| A wall of noise in the best moment | Is the biggest hit the clearest? | Nothing makes room: see `playertwo-audio` |

## The rules of the game

| Sign | Check | Usual cause |
| --- | --- | --- |
| It is unclear what to do | A stranger, thirty seconds, no help | You know, so you can't see it |
| Nothing changes between minute 1 and minute 10 | Write what is new in each minute | One idea, not yet a game |
| Losing feels random | Ask a tester why they lost | The danger wasn't readable |
| Winning needs no skill | Hold one button | The first enemy was never tuned |
