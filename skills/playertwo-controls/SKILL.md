---
name: playertwo-controls
description: Makes keyboard, mouse, gamepad and touch equal ways to play. Covers one action map for every device, remapping, dead zones, aim and stick curves, asking for pointer lock politely, touch layouts and phone limits. Use when adding or fixing controls, when a game can't be played on a phone or with a pad, when presses are missed, or when the mouse gets stuck or lost.
license: MIT
---

# Controls

The game asks "is jump pressed?", never "is Space down?". With one list of actions between the devices and the game,
remapping, pads, touch, bots and replays all come almost for free.

## 1. One action map

```js
export const DEFAULTS = {
  jump: ["Space", "pad:0"], dash: ["ShiftLeft", "pad:1"], attack: ["mouse:0", "KeyJ", "pad:2"], pause: ["Escape", "pad:9"],
  left: ["KeyA", "ArrowLeft", "pad:14"], right: ["KeyD", "ArrowRight", "pad:15"],
};
const down = new Set(), pressed = new Set();
function press(id, on) { if (on && !down.has(id)) pressed.add(id); if (on) down.add(id); else down.delete(id); }
addEventListener("keydown", (e) => { if (!e.repeat) press(e.code, true); });
addEventListener("keyup", (e) => press(e.code, false));
addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") press(`mouse:${e.button}`, true); });
addEventListener("pointerup", (e) => { if (e.pointerType === "mouse") press(`mouse:${e.button}`, false); });
addEventListener("blur", () => down.clear());                 // or a key stays held after Alt+Tab
export function readPads() {
  for (const pad of navigator.getGamepads()) if (pad) pad.buttons.forEach((b, i) => press(`pad:${i}`, b.pressed));
}
export const held = (map, action) => map[action].some((id) => down.has(id));
export const hit = (map, action) => map[action].some((id) => pressed.has(id));
export const endTick = () => pressed.clear();                 // after the step has read it, never before
```

- Use `event.code` (the key's place), so WASD works on a French keyboard. Show the key's own letter in the menu.
- A press shorter than a frame still counts: `pressed` remembers it until a step has read it. With two pads open, keep a
  set per pad.
- A pad has to be asked. Ask on every frame, in hit stop and in menus too. A quick tap can still fall between two slow
  frames, which is one more reason to keep frames short.
- Call `preventDefault()` on arrows, Space and Tab while playing, not in menus with text fields.

Check: press and let go of every key and mouse action within one frame, at 30 frames a second. All must act.

## 2. Every device, whole game

Play from the title to the results and back with each device alone. A single screen that needs a mouse makes the pad
useless. See `playertwo-front-end` for moving focus.

The game shows the controls of the last device touched, and changes at once.

## 3. Sticks and mouse

- **Dead zone by distance, not by axis:** ignore under 0.15 of the way, then stretch the rest to start at 0. By axis, slow
  diagonals stick to the cross.
- **Curve:** half straight, half squared, is a good start for aiming.
- **Smoothing on touch sticks:** a resting thumb shakes about three times a second. 100 ms of smoothing cut that shake from
  1.2 to 0.7 degrees in our flying game; a full flick still took only 0.2 s. Go level at once when the thumb lifts.
- **Mouse:** use `movementX` raw. No smoothing, no acceleration of your own. Drop single jumps over about 200 px: some
  browsers send one after the lock starts.
- **Invert** the look or the flight stick, never the pointer. A player who inverted the stick in one of ours found the aim
  point going the wrong way as well.
- Offer the setting when it is needed. After more than a second of diving when told to climb, ask: "Turn the stick round?"

## 4. Pointer lock, politely

- Ask only from a click on the game, never on load or from a menu.
- Browsers let go of the mouse on Escape. Treat that as pause. After it, some browsers refuse a new lock for about a second:
  wait for the next click instead of trying again.
- Handle a refusal: keep playing with drag to look.
- Let go in every menu, on results, and when the round ends.

```js
canvas.addEventListener("click", async () => {
  if (state !== "play" || document.pointerLockElement || !canvas.requestPointerLock) return;
  try { await canvas.requestPointerLock({ unadjustedMovement: true }); } catch { try { await canvas.requestPointerLock(); } catch { dragToLook = true; } }
});
document.addEventListener("pointerlockchange", () => { if (!document.pointerLockElement && state === "play") pause(); });
```

iPhones have no pointer lock at all. Never wait for it before starting.

**In automated tests** a page's lock can take the real cursor of the person using that computer, even from a hidden
browser. Replace `requestPointerLock` in the test page with a stand-in that sets `pointerLockElement` and sends the event.

## 5. Touch

- The left thumb moves, the right thumb acts. Main action largest, under the resting thumb, 60 px or more. Others around it
  on an arc. Never over the middle of the picture.
- The stick starts where the thumb lands.
- Follow each finger by `pointerId`. Handle `pointercancel` like letting go, or a button stays down for ever after a call.
- `touch-action: none` on the canvas, `user-select: none` on the page.
- Offer left-handed (mirrored), size and see-through.
- Swipes: 12 px makes a direction. Still for 100 ms makes a hold. Read them on the way, not on letting go.

PlayerTwo has a stick and buttons ready, which press your existing keys:

```js
const pad = p2.touch.controls({
  stick: "wasd",
  buttons: [{ id: "jump", label: "Jump", key: "Space" }, { id: "attack", label: "Hit", key: "KeyJ" }],
  haptics: true,
});
const { x, y } = pad.stick();                 // -1 to 1, for smooth movement instead of keys
```

It shows by itself on a touch device. Hide it in menus with `pad.hide()` and leave room with `pad.insets()`.
https://playertwo.plus/docs/sdk#touch

## 6. Phones

- The screen's edges belong to the system. In PlayerTwo's iPhone app a swipe from the left edge leaves the game: keep small
  targets off the first 20 px. Ask for the notch and home bar with `p2.screen.edges(true)`.
- Say which way your game is held, on its page. A landscape game held upright is turned for you:
  https://playertwo.plus/docs/hosting#phone
- Full screen requests on an iPhone do nothing. Don't build a flow that waits for one.
- Sound starts on a tap. Any tap will do: listen for the first one anywhere.
- No key names, no "click", no hover on a phone.
- Vibration is silent on iPhone and iPad: `p2.haptics.supported` says so.

## 7. Remapping

- Show every action with its keys. Press to change, Escape cancels. If the key is taken, say by what and let the player
  choose. Refuse to close the screen while an action has no key.
- One "reset" for each device.
- Save the changes only, not the whole list, so new actions get their default later.

```js
await p2.saves.put("controls", { changed }, { version: 1 });
```

- Escape and the pad's start button always pause, whatever else is mapped.
- Every prompt in the game reads the map. Text with a fixed key name is a fault: search your strings for "Press ".

## Before you call it done

- [ ] Whole game on keys only, mouse and keys, pad only, touch only.
- [ ] 100 presses under a frame long on keys, mouse and touch, and 100 of 50 ms on a pad: none lost.
- [ ] Alt+Tab, a phone call, a pad unplugged: nothing stays held, the game pauses.
- [ ] Remap everything, reload, play: the prompts show the new keys.
- [ ] A left-handed player, and one with small hands on a big phone, reach everything.
