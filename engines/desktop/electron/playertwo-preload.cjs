// The game's page in its window: P2_BRIDGE, a function PlayerTwo's web SDK (v1.js) finds by itself, handing each call
// to the game's main process (playertwo.cjs, p2.answer), which sends it on to the PlayerTwo app. Only when the app
// started the game: otherwise there is none, and the SDK goes on as anywhere else off PlayerTwo.
// (webPreferences: { preload: p2.preload }, with contextIsolation on, as Electron's default is.)
"use strict";
const { contextBridge, ipcRenderer } = require("electron");

let here = false;
try { here = ipcRenderer.sendSync("p2:here") === true; } catch { here = false; }
if (here) contextBridge.exposeInMainWorld("P2_BRIDGE", (method, args) => ipcRenderer.invoke("p2:call", String(method), Array.isArray(args) ? args : []));
