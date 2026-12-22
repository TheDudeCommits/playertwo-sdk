# The calls in C# and GDScript

Every answer in C# is a `P2Result`: `Ok`, `Data`, and when refused `Code`, `Message`, `Status`. Read inside it with
`r["rank"].Int`, `r["product"]["key"].Str`. To await one: `await P2.Async(cb => P2.Trophies.Unlock("first-win", cb))`.
Every answer in GDScript is a Dictionary: `ok`, `data`, and when refused `code`, `message`, `status`.

| For | C# | GDScript |
| --- | --- | --- |
| Start | `P2.Init(r => ...)` | `await P2.init()` |
| The player | `P2.Player.Name`, `.Level` | `P2.player.name`, `.level` |
| Ask a guest to sign up | `P2.SignUp("To buy the Gold Pack")` | `await P2.sign_up("To buy the Gold Pack")` |
| Earn a trophy | `P2.Trophies.Unlock("first-win")` | `await P2.trophies_unlock("first-win")` |
| A stat | `P2.Stats.Add("wins", 1)` | `await P2.stats_add("wins", 1)` |
| A score | `P2.Scores.Submit("time", 83400, r => ...)` | `await P2.scores_submit("time", 83400)` |
| The board around me | `P2.Scores.List("time", r => ..., "me")` | `await P2.scores_list("time", "me")` |
| Read a save | `P2.Saves.Get("slot-1", r => r.SaveText())` | `P2.save_text(await P2.saves_get("slot-1"))` |
| Keep a save | `P2.Saves.Put("slot-1", text, version: 3)` | `await P2.saves_put("slot-1", state, 3)` |
| What they own | `P2.Store.Owned(r => ...)` | `await P2.store_owned()` |
| Sell | `P2.Store.Buy("ember", r => ...)` | `await P2.store_buy("ember")` |
| The shop screen | `P2.Store.Open(r => ..., kind: "skin")` | `await P2.store_open("skin")` |
| Join a match | `P2.Rooms.Join(new P2RoomOptions { Mode = "duel", Size = 2 }, r => room = r.Room)` | `(await P2.rooms_join({"mode": "duel", "size": 2})).room` |
| Invite | `P2.Invite(dict, r => ...)` | `await P2.invite({"room": id})` |
| Touch controls | `P2.Touch.Controls(new P2TouchOptions { StickKeys = "wasd" })` | `P2.touch_controls({"stick": "wasd"})` |
| The device | `P2.Device.Get(r => ...)` | `await P2.device_get()` |
| Loading and play | `P2.Loading.Done()`, `P2.Gameplay.Start()`, `.Stop()` | `P2.loading_done()`, `P2.gameplay_start()`, `P2.gameplay_stop()` |
| Your own event | `P2.Track("level_start", dict)` | `P2.track("level_start", {"level": 3})` |
| An error you caught | `P2.Errors.Report(message, "Boss", stack)` | `P2.report_error(message, "Boss", stack)` |
| PlayerTwo is on top | `P2.OnOverlay += open => ...` | `P2.overlay.connect(...)` |
| Closing | `P2.OnFlush += () => ...` | `P2.flush.connect(...)` |

## Movement in a room

C#, each frame:

```csharp
// once, after joining
room.OnSyncJoin += (id, values) => others[id] = Instantiate(ghost);
room.OnSyncLeave += id => { Destroy(others[id]); others.Remove(id); };
room.SyncStart(new[] { "x", "y", "z", "ry" });
// in Update
var p = player.transform;
var them = room.SyncStep(p.position.x, p.position.y, p.position.z, p.eulerAngles.y * Mathf.Deg2Rad);
foreach (var id in them.Keys)
    if (others.TryGetValue(id, out var o)) o.transform.position = new Vector3(them[id][0].Float, them[id][1].Float, them[id][2].Float);
```

GDScript:

```gdscript
room.sync_joined.connect(func(id, _values): others[id] = add_ghost())
room.sync_start(["x", "y", "z", "ry"])
# in _process
var them: Dictionary = room.sync_step([position.x, position.y, position.z, rotation.y])
for id in them:
	if others.has(id):
		others[id].position = Vector3(them[id][0], them[id][1], them[id][2])
```

Closing is heard at once and waited for about a second and a half. In Godot, start the save before any `await`.

Every call, with its answer: [C#](https://playertwo.plus/docs/sdk/engines#unity-calls),
[GDScript](https://playertwo.plus/docs/sdk/engines#godot-calls), [rooms in C#](https://playertwo.plus/docs/sdk/engines#unity-rooms),
[rooms in GDScript](https://playertwo.plus/docs/sdk/engines#godot-rooms).
