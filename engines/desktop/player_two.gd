extends Node
## PlayerTwo for Godot 4: who is playing, from the launch ticket the PlayerTwo app starts the game with; the game's
## services (trophies, stats, leaderboards, saves, presence) and selling inside it (PlayerTwo's own sheet, in the app's
## window) through the app's local bridge; and protected mode, which won't start the game without a valid ticket when it
## is set to "Ticket required" on PlayerTwo.
##
## Add this script as an autoload named PlayerTwo (Project Settings, Globals, Autoload), set GAME below to your game's
## address on PlayerTwo (playertwo.plus/game/<this>), and first thing in your first scene:
##
##     if not await PlayerTwo.require_ticket():   # only for "Ticket required"; it never stops a DRM-free game
##         return
##     var me = await PlayerTwo.me()              # { player: { id, handle, name, ... }, game: { slug, title } }
##     await PlayerTwo.unlock_trophy("first-light")   # the app shows the toast
##
## Selling (README.md, "Selling in your game"): the app shows PlayerTwo's sheet in its own window and answers as it
## closes, minutes later at most; the game keeps running meanwhile, paused or not (pause it, or sell from a menu):
##
##     var r = await PlayerTwo.buy("gold-pack")
##     if r == null:                        # not started by the app, or no answer
##         return
##     if r.get("ok") == true:              # { ok: true, receipt, exp, product: { key, kind, n }, count, test }
##         my_server.post("/shop/bought", r["receipt"])   # or read PlayerTwo.store_owned() and show what it says
##     elif r.has("reason"):                # { ok: false, reason: "cancelled" }: not now
##         close_shop()
##     else:                                # busy, owned, no-game, offline (nothing is sold offline), ...
##         say(r.get("code"))
##
## Every call is awaited, and gives null when the game wasn't started by the app. desktop/sdk/README.md has the rest.

## Your game's address on PlayerTwo.
const GAME := "your-game"
## Where PlayerTwo is. Keys and the game's protection are asked for here, never at an address the environment names
## (anyone can set an environment variable).
const SITE := "https://playertwo.plus"
## PlayerTwo's public keys for launch tickets, built into the game so a ticket can be checked with no network at all.
## Paste each key's "pem" from https://playertwo.plus/.well-known/p2-keys.json (README.md). Keys published online are
## fetched and kept beside these, so a new key needs no new build.
const PRODUCTION_KEYS: Array[String] = [
	"-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA3Kys4FEyl6+ezUd7U4uJ\nzfpqk7b8Dj7bZ6Eh79BqcK2UG1HKZOzRaOKUqn2ToydEhsOjfrveOtGHKxD0c5X5\nsAV80aFhxLS1hZL1E2zx8LYAAXtr6q6dertKd5DITuxbDSBVGHv8Ckm8qgayjdrE\nsl2/LbSWqpYfeC0lNuqV9uUUTwDISeI4v+gVofw3SeBsm9Hp4/1Oe3uQGCTsU2a/\nef025xeMBemJXMqb2yDaW35bVD+xJXr9+UJ+p6ZrO7znnqExQ72VWFOYol8SXT/o\nBvhlixdcdh0CgIQwKPlZPVR8kmLITz4lLsDk+9CDaEX1+Nz+DctrQCFsqBn2RDJn\ncQIDAQAB\n-----END PUBLIC KEY-----",
]
## How long a call waits for the app, in seconds: 20, and 16 minutes for the three that wait on the player at
## PlayerTwo's sheet or shop screen, which the app answers as it closes, 15 minutes at most (the owner, 2026-12-15:
## "Add in-game payments for native games").
const CALL_TIMEOUT := 20.0
const SHEET_TIMEOUT := 960.0
const SHEET_CALLS: Array[String] = ["store.buy", "store.pay", "store.open"]
const KEYS_FILE := "user://p2-keys.json"
const PROTECTION_FILE := "user://p2-protection.txt"

var _fetched_keys := false


## The game was started by the PlayerTwo app.
func in_app() -> bool:
	return not OS.get_environment("P2_BRIDGE").is_empty()


# ---------- the bridge ----------

## One call through the app's bridge, and its answer (a Dictionary); null outside the app or when the app didn't answer.
## Offline, a write answers { "queued": true } (it goes up with the next online session), and a read answers what was
## last kept, with "offline": true. A refusal is PlayerTwo's own: { "error": ..., "code": ... } (a sale offline:
## "offline").
func bridge_call(method: String, args: Array = []) -> Variant:
	var bridge := OS.get_environment("P2_BRIDGE")
	if bridge.is_empty():
		return null
	var timeout: float = SHEET_TIMEOUT if method in SHEET_CALLS else CALL_TIMEOUT
	var got: Array = await _request(bridge + "/call", HTTPClient.METHOD_POST, JSON.stringify({"method": method, "args": args}), timeout)
	if got[0] == 0:
		return null
	return JSON.parse_string(got[1])


func me() -> Variant:
	return await bridge_call("me")

func set_presence(line: String) -> Variant:
	return await bridge_call("presence.set", [line])

func trophies() -> Variant:
	return await bridge_call("trophies.list")

func unlock_trophy(key: String) -> Variant:
	return await bridge_call("trophies.unlock", [key])

func stats() -> Variant:
	return await bridge_call("stats.get")

func set_stat(key: String, value: int) -> Variant:
	return await bridge_call("stats.set", [key, value])

func add_stat(key: String, by: int = 1) -> Variant:
	return await bridge_call("stats.add", [key, by])

## stats: the figures the board shows beside a score ({"kills": 31}); tags: what it is split by ({"mode": "duo"}).
func submit_score(board: String, value: int, stats: Dictionary = {}, tags: Dictionary = {}) -> Variant:
	if stats.is_empty() and tags.is_empty():
		return await bridge_call("scores.submit", [board, value])
	return await bridge_call("scores.submit", [board, value, {"stats": stats, "tags": tags}])

## The player's own past runs, on a board that keeps them.
func runs(board: String, limit: int = 50, tags: Dictionary = {}) -> Variant:
	return await bridge_call("scores.runs", [board, {"limit": limit, "tags": tags}])

## tags: one view of a split board ({"map": "docks"}).
func scores(board: String, around: String = "", friends: bool = false, limit: int = 10, tags: Dictionary = {}) -> Variant:
	var o := {"friends": friends, "limit": limit}
	if not around.is_empty():
		o["around"] = around
	if not tags.is_empty():
		o["tags"] = tags
	return await bridge_call("scores.list", [board, o])

func saves() -> Variant:
	return await bridge_call("saves.list")

## { slot, size, version, at, data }: the data is base64, so read it with save_text(save) or save_bytes(save). An
## empty slot is refused with code "empty" (version 0).
func load_save(slot: String) -> Variant:
	return await bridge_call("saves.get", [slot])

## Text, bytes (a PackedByteArray), or a Dictionary or Array (kept as JSON), up to 1 MB, sent as base64 (PlayerTwo keeps
## saves so). A slot that holds a save takes a new one only once this session has read it (load_save or saves). With a
## version (load_save's "version", 0 for a slot it found empty), it is refused with code "version" when another device
## saved since; the answer's "version" is the one there now.
func put_save(slot: String, data: Variant, version: int = -1) -> Variant:
	var b64: String
	if data is PackedByteArray:
		b64 = Marshalls.raw_to_base64(data)
	elif data is String:
		b64 = Marshalls.utf8_to_base64(data)
	else:
		b64 = Marshalls.utf8_to_base64(JSON.stringify(data))
	var opts := {}
	if version >= 0:
		opts["version"] = version
	return await bridge_call("saves.put", [slot, b64, opts])

## A save load_save read back, as its bytes (empty when there is none), or as text.
func save_bytes(save: Variant) -> PackedByteArray:
	if save is Dictionary and save.get("data") is String:
		return Marshalls.base64_to_raw(save["data"])
	return PackedByteArray()

func save_text(save: Variant) -> String:
	return save_bytes(save).get_string_from_utf8()

func delete_save(slot: String) -> Variant:
	return await bridge_call("saves.delete", [slot])


# ---------- selling in the game (README.md, "Selling in your game") ----------

## What the game sells, and what the player has of it: { products: [{ key, kind, name, price, owned ... }], owned,
## deal, has, access, test }; coming = true lists those whose sale is still ahead too.
func store(coming := false) -> Variant:
	return await bridge_call("store.list", [{"coming": true}] if coming else [])

# The store's reads answer PlayerTwo's own, one level up from the web SDK's: read the field by name, as r.get("deal")
# (README.md, "The store's answers").

## { owned: [{ key, kind, count? }], test }
func store_owned() -> Variant:
	return await bridge_call("store.owned")

## { access: { state, until } }: may the player buy in the game (owned, free-game, free-period, test, none).
func store_access() -> Variant:
	return await bridge_call("store.access")

## The daily deal today: { deal: { product, percent, price, was, ends } }, deal null on a day with none.
func store_deal() -> Variant:
	return await bridge_call("store.deal")

## How many of the game's charges were paid with each ref (a ref ending in * counts every ref starting so):
## { sold: { ref: count } }.
func store_sold(refs: Array) -> Variant:
	return await bridge_call("store.sold", [refs])

## The game's add-ons: { addons: [{ key, name, about, price, owned }], owned: [key] }.
func addons() -> Variant:
	return await bridge_call("addons.list")

## Whether the player has one: { key, owned }.
func has_addon(key: String) -> Variant:
	return await bridge_call("addons.has", [key])

## One of the game's products, on PlayerTwo's sheet: { ok: true, receipt, exp, product: { key, kind, n }, count, test }
## once paid, { ok: false, reason: "cancelled" } for not now, or PlayerTwo's refusal ({ error, code }: busy, owned,
## not-yet, no-game, bought-before, pack-owned, owns-piece, unknown-product, offline).
func buy(key: String) -> Variant:
	return await bridge_call("store.buy", [key])

## A charge the game's own server made, on PlayerTwo's sheet: { ok: true, receipt, exp, charge: { id, name, ref,
## number }, amount, test }, or as buy().
func pay(charge_id: String) -> Variant:
	return await bridge_call("store.pay", [charge_id])

## PlayerTwo's shop screen, on one kind or one product if named: { ok: true, bought: [receipts] } as the player closes it.
func open_store(kind := "", key := "") -> Variant:
	var o := {}
	if not kind.is_empty():
		o["kind"] = kind
	if not key.is_empty():
		o["key"] = key
	return await bridge_call("store.open", [o])


# ---------- the launch ticket ----------

## The launch ticket the app started the game with, if PlayerTwo signed it, for this game on this computer, and it
## hasn't run out (14 days after the last launch online): its claims (sub: the player's id for this game, h: their
## handle, g: the game, b: the build, d: this computer, k: "full", "demo" or "test", exp). Empty otherwise.
func verify_ticket() -> Dictionary:
	var jwt := OS.get_environment("P2_TICKET")
	var parts := jwt.split(".")
	if parts.size() != 3:
		return {}
	var head = JSON.parse_string(_from_base64url(parts[0]).get_string_from_utf8())
	var claims = JSON.parse_string(_from_base64url(parts[1]).get_string_from_utf8())
	if typeof(head) != TYPE_DICTIONARY or typeof(claims) != TYPE_DICTIONARY or head.get("alg") != "RS256":
		return {}
	var ctx := HashingContext.new()
	ctx.start(HashingContext.HASH_SHA256)
	ctx.update((parts[0] + "." + parts[1]).to_ascii_buffer())
	var digest := ctx.finish()
	if not await _signed(digest, _from_base64url(parts[2]), str(head.get("kid", ""))):
		return {}
	# what it says: PlayerTwo's, this game, this computer, still good, and a launch ticket (a license never is)
	var device := OS.get_environment("P2_DEVICE")
	if claims.get("iss") != "playertwo.lol" or claims.get("g") != GAME or device.is_empty() or claims.get("d") != device:
		return {}
	if not (claims.get("k") in ["full", "demo", "test"]) or int(claims.get("exp", 0)) <= int(Time.get_unix_time_from_system()):
		return {}
	return claims


## How the game is protected on PlayerTwo: "none" (DRM-free), "launcher" or "ticket"; as last seen when it can't be
## asked; "" when it has never been seen.
func protection() -> String:
	var got: Array = await _request("%s/api/v1/games/%s/protection" % [SITE, GAME.uri_encode()], HTTPClient.METHOD_GET, "", 4.0)
	if got[0] == 200:
		var j = JSON.parse_string(got[1])
		if typeof(j) == TYPE_DICTIONARY and j.get("protection") in ["none", "launcher", "ticket"]:
			var f := FileAccess.open(PROTECTION_FILE, FileAccess.WRITE)
			if f:
				f.store_string(j["protection"])
			return j["protection"]
	if FileAccess.file_exists(PROTECTION_FILE):
		var kept := FileAccess.get_file_as_string(PROTECTION_FILE).strip_edges()
		if kept in ["none", "launcher", "ticket"]:
			return kept
	return ""


## Protected mode. True when the game may start: a valid ticket, or the game isn't set to "Ticket required" on Player
## Two (DRM-free and launcher-gated games always start). Otherwise it covers the screen with "Open PlayerTwo to play",
## quits a few seconds later, and is false. A demo build passes demo = true, which also takes a demo's ticket; a full
## build won't start with one.
func require_ticket(demo := false) -> bool:
	var t := await verify_ticket()
	if not t.is_empty() and (demo or t.get("k") != "demo"):
		return true
	var level := await protection()
	if level == "none" or level == "launcher":
		return true
	_refuse()
	return false


func _refuse() -> void:
	var layer := CanvasLayer.new()
	layer.layer = 128
	layer.process_mode = Node.PROCESS_MODE_ALWAYS
	var screen := ColorRect.new()
	screen.color = Color.BLACK
	screen.set_anchors_preset(Control.PRESET_FULL_RECT)
	var words := Label.new()
	words.text = "Open PlayerTwo to play"
	words.set_anchors_preset(Control.PRESET_FULL_RECT)
	words.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	words.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	words.add_theme_font_size_override("font_size", 28)
	layer.add_child(screen)
	layer.add_child(words)
	get_tree().root.add_child.call_deferred(layer)
	get_tree().paused = true
	await get_tree().create_timer(6.0, true).timeout
	get_tree().quit()


# ---------- keys ----------

## Whether one of PlayerTwo's keys signed this digest: the key the ticket names first, then the others; a key it names
## that isn't known yet is fetched (once a run) from PlayerTwo's published set.
func _signed(digest: PackedByteArray, signature: PackedByteArray, kid: String) -> bool:
	var keys := _known_keys()
	if _verifies(keys, digest, signature, kid):
		return true
	if _fetched_keys or keys.any(func(k): return k[0] == kid and not kid.is_empty()):
		return false
	_fetched_keys = true
	var got: Array = await _request(SITE + "/.well-known/p2-keys.json", HTTPClient.METHOD_GET, "", 5.0)
	if got[0] != 200 or _parse_keys(got[1]).is_empty():
		return false
	var f := FileAccess.open(KEYS_FILE, FileAccess.WRITE)
	if f:
		f.store_string(got[1])
		f.close()
	return _verifies(_known_keys(), digest, signature, kid)


func _verifies(keys: Array, digest: PackedByteArray, signature: PackedByteArray, kid: String) -> bool:
	var crypto := Crypto.new()
	var ordered := keys.filter(func(k): return k[0] == kid) + keys.filter(func(k): return k[0] != kid)
	for k in ordered:
		var key := CryptoKey.new()
		if key.load_from_string(k[1], true) == OK and crypto.verify(HashingContext.HASH_SHA256, digest, signature, key):
			return true
	return false


## The keys built in, and those kept from the published set: [kid, pem] each.
func _known_keys() -> Array:
	var keys := []
	for pem in PRODUCTION_KEYS:
		if not pem.contains("PASTE_"):
			keys.append(["", pem])
	if FileAccess.file_exists(KEYS_FILE):
		keys.append_array(_parse_keys(FileAccess.get_file_as_string(KEYS_FILE)))
	return keys


## A published key set: each key's kid and PEM (PlayerTwo publishes both beside the JWK).
func _parse_keys(text: String) -> Array:
	var keys := []
	var j = JSON.parse_string(text)
	if typeof(j) != TYPE_DICTIONARY or typeof(j.get("keys")) != TYPE_ARRAY:
		return keys
	for k in j["keys"]:
		if typeof(k) == TYPE_DICTIONARY and typeof(k.get("pem")) == TYPE_STRING:
			keys.append([str(k.get("kid", "")), k["pem"]])
	return keys


# ---------- small helpers ----------

## One HTTP request: [status, body], or [0, ""] when it didn't happen.
func _request(url: String, method: int, body: String, timeout: float) -> Array:
	var http := HTTPRequest.new()
	http.timeout = timeout
	# (answered while the game is paused too: a game pauses as PlayerTwo's sheet opens, and its buy waits on the answer)
	http.process_mode = Node.PROCESS_MODE_ALWAYS
	add_child(http)
	var headers := PackedStringArray(["Content-Type: application/json"]) if method == HTTPClient.METHOD_POST else PackedStringArray()
	if http.request(url, headers, method, body) != OK:
		http.queue_free()
		return [0, ""]
	var r: Array = await http.request_completed
	http.queue_free()
	if r[0] != HTTPRequest.RESULT_SUCCESS:
		return [0, ""]
	return [r[1], (r[3] as PackedByteArray).get_string_from_utf8()]


func _from_base64url(s: String) -> PackedByteArray:
	var t := s.replace("-", "+").replace("_", "/")
	while t.length() % 4 != 0:
		t += "="
	return Marshalls.base64_to_raw(t)
