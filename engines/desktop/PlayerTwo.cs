// PlayerTwo for Unity (2021.3 or later): who is playing, from the launch ticket the PlayerTwo app starts the game with;
// the game's services (trophies, stats, leaderboards, saves, presence) and selling inside it (PlayerTwo's own sheet, in
// the app's window) through the app's local bridge; and protected mode, which won't start the game without a valid
// ticket when it is set to "Ticket required" on PlayerTwo.
//
// Put this file in your project (Assets/PlayerTwo/PlayerTwo.cs), set PlayerTwo.Game to your game's address on PlayerTwo
// (playertwo.plus/game/<this>), and before your first scene does anything:
//
//     if (!await PlayerTwo.RequireTicket()) return;    // only for "Ticket required"; it never stops a DRM-free game
//     var me = await PlayerTwo.Me();                   // { player: { id, handle, name, ... }, game: { slug, title } }
//     await PlayerTwo.UnlockTrophy("first-light");     // the app shows the toast
//
// Selling (README.md, "Selling in your game"): the app shows PlayerTwo's sheet in its own window and answers as it closes,
// minutes later at most; the game keeps running meanwhile (pause it, or sell from a menu):
//
//     var r = await PlayerTwo.Buy("gold-pack");
//     if (r == null) return;                                        // not started by the app, or no answer
//     if (r.TryGetValue("ok", out var ok) && ok is bool yes && yes) // { ok: true, receipt, exp, product: { key, kind, n }, count, test }
//         myServer.Post("/shop/bought", (string)r["receipt"]);      // or read PlayerTwo.StoreOwned() and show what it says
//     else if (r.ContainsKey("reason")) CloseShop();                // { ok: false, reason: "cancelled" }: not now
//     else Say((string)r["code"]);                                  // busy, owned, no-game, offline (nothing is sold offline), ...
//
// Every call is async, and answers null when the game wasn't started by the app. desktop/sdk/README.md has the rest.

using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Runtime.CompilerServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.Networking;

namespace PlayerTwoSdk
{
    public static class PlayerTwo
    {
        /// <summary>Your game's address on PlayerTwo (playertwo.plus/game/&lt;this&gt;). Set it before anything else.</summary>
        public static string Game = "your-game";

        /// <summary>Where PlayerTwo is. Keys and the game's protection are asked for here, never at an address the
        /// environment names (anyone can set an environment variable).</summary>
        public static string Site = "https://playertwo.plus";

        /// <summary>PlayerTwo's public keys for launch tickets, built into the game so a ticket can be checked with no
        /// network at all. Paste each key's "pem" from https://playertwo.plus/.well-known/p2-keys.json (README.md).
        /// Keys published online are fetched and kept beside these, so a new key needs no new build.</summary>
        public static readonly string[] ProductionKeys =
        {
            "-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA3Kys4FEyl6+ezUd7U4uJ\nzfpqk7b8Dj7bZ6Eh79BqcK2UG1HKZOzRaOKUqn2ToydEhsOjfrveOtGHKxD0c5X5\nsAV80aFhxLS1hZL1E2zx8LYAAXtr6q6dertKd5DITuxbDSBVGHv8Ckm8qgayjdrE\nsl2/LbSWqpYfeC0lNuqV9uUUTwDISeI4v+gVofw3SeBsm9Hp4/1Oe3uQGCTsU2a/\nef025xeMBemJXMqb2yDaW35bVD+xJXr9+UJ+p6ZrO7znnqExQ72VWFOYol8SXT/o\nBvhlixdcdh0CgIQwKPlZPVR8kmLITz4lLsDk+9CDaEX1+Nz+DctrQCFsqBn2RDJn\ncQIDAQAB\n-----END PUBLIC KEY-----",
        };

        /// <summary>What the app started the game with: the bridge's address, the launch ticket, and this computer as the
        /// ticket names it.</summary>
        public static string Bridge { get { return Env("P2_BRIDGE"); } }
        public static string TicketJwt { get { return Env("P2_TICKET"); } }
        public static string Device { get { return Env("P2_DEVICE"); } }
        /// <summary>The game was started by the PlayerTwo app.</summary>
        public static bool InApp { get { return Bridge != null; } }

        static string Env(string name) { var v = Environment.GetEnvironmentVariable(name); return string.IsNullOrEmpty(v) ? null : v; }

        /* ---------- the bridge ---------- */

        /// <summary>How long a call waits for the app, in seconds: 20, and 16 minutes for the three that wait on the
        /// player at PlayerTwo's sheet or shop screen (store.buy, store.pay, store.open), which the app answers as it
        /// closes, 15 minutes at most (the owner, 2026-12-15: "Add in-game payments for native games").</summary>
        public const int CallSeconds = 20, SheetSeconds = 960;
        /// <summary>The calls that wait on the player.</summary>
        public static bool WaitsOnPlayer(string method) { return method == "store.buy" || method == "store.pay" || method == "store.open"; }

        /// <summary>One call through the app's bridge, and its answer as JSON text; null outside the app or when the app
        /// didn't answer. Offline, a write answers {"queued": true} (it goes up with the next online session) and a read
        /// answers what was last kept, with "offline": true. A refusal is PlayerTwo's own: {"error": ..., "code": ...}
        /// (a sale offline: "offline").</summary>
        public static async Task<string> Call(string method, params object[] args)
        {
            if (!InApp) return null;
            var body = Json.Write(new Dictionary<string, object> { { "method", method }, { "args", args ?? new object[0] } });
            using (var req = new UnityWebRequest(Bridge + "/call", "POST"))
            {
                req.uploadHandler = new UploadHandlerRaw(Encoding.UTF8.GetBytes(body));
                req.downloadHandler = new DownloadHandlerBuffer();
                req.SetRequestHeader("Content-Type", "application/json");
                req.timeout = WaitsOnPlayer(method) ? SheetSeconds : CallSeconds;
                await req.SendWebRequest();
                return req.responseCode > 0 ? req.downloadHandler.text : null;
            }
        }
        /// <summary>A call's answer read as an object (nested objects are dictionaries, lists are lists).</summary>
        public static async Task<Dictionary<string, object>> CallObject(string method, params object[] args)
        {
            return Json.Read(await Call(method, args)) as Dictionary<string, object>;
        }

        public static Task<Dictionary<string, object>> Me() { return CallObject("me"); }
        public static Task<Dictionary<string, object>> SetPresence(string line) { return CallObject("presence.set", line); }
        public static Task<Dictionary<string, object>> Trophies() { return CallObject("trophies.list"); }
        public static Task<Dictionary<string, object>> UnlockTrophy(string key) { return CallObject("trophies.unlock", key); }
        public static Task<Dictionary<string, object>> Stats() { return CallObject("stats.get"); }
        public static Task<Dictionary<string, object>> SetStat(string key, long value) { return CallObject("stats.set", key, value); }
        public static Task<Dictionary<string, object>> AddStat(string key, long by = 1) { return CallObject("stats.add", key, by); }
        public static Task<Dictionary<string, object>> SubmitScore(string board, long value) { return CallObject("scores.submit", board, value); }
        /// <summary>stats: the figures the board shows beside a score (kills: 31); tags: what it is split by (mode: "duo").</summary>
        public static Task<Dictionary<string, object>> SubmitScore(string board, long value, Dictionary<string, object> stats, Dictionary<string, object> tags = null)
        {
            var with = new Dictionary<string, object>();
            if (stats != null) with["stats"] = stats;
            if (tags != null) with["tags"] = tags;
            return CallObject("scores.submit", board, value, with);
        }
        /// <summary>The player's own past runs, on a board that keeps them.</summary>
        public static Task<Dictionary<string, object>> Runs(string board, int limit = 50, Dictionary<string, object> tags = null)
        {
            var o = new Dictionary<string, object> { { "limit", limit } };
            if (tags != null) o["tags"] = tags;
            return CallObject("scores.runs", board, o);
        }
        /// <summary>tags: one view of a split board (map: "docks").</summary>
        public static Task<Dictionary<string, object>> Scores(string board, string around = null, bool friends = false, int limit = 10, Dictionary<string, object> tags = null)
        {
            var o = new Dictionary<string, object> { { "friends", friends }, { "limit", limit } };
            if (around != null) o["around"] = around;
            if (tags != null) o["tags"] = tags;
            return CallObject("scores.list", board, o);
        }
        public static Task<Dictionary<string, object>> Saves() { return CallObject("saves.list"); }
        /// <summary>{ slot, size, version, at, data }: the data is base64, so read it with SaveText(save) or SaveBytes(save).
        /// An empty slot is refused with code "empty" (version 0).</summary>
        public static Task<Dictionary<string, object>> LoadSave(string slot) { return CallObject("saves.get", slot); }
        /// <summary>Text (JsonUtility.ToJson(state)) or bytes, up to 1 MB, sent as base64 (PlayerTwo keeps saves so). A
        /// slot that holds a save takes a new one only once this session has read it (LoadSave or Saves). With a version
        /// (LoadSave's "version", 0 for a slot it found empty), it is refused with code "version" when another device
        /// saved since; the answer's "version" is the one there now.</summary>
        public static Task<Dictionary<string, object>> PutSave(string slot, string text, int version = -1) { return PutSave(slot, Encoding.UTF8.GetBytes(text ?? ""), version); }
        public static Task<Dictionary<string, object>> PutSave(string slot, byte[] bytes, int version = -1)
        {
            var o = new Dictionary<string, object>();
            if (version >= 0) o["version"] = version;
            return CallObject("saves.put", slot, Convert.ToBase64String(bytes ?? new byte[0]), o);
        }
        /// <summary>A save LoadSave read back, as its text ("" when there is none).</summary>
        public static string SaveText(Dictionary<string, object> save) { return Encoding.UTF8.GetString(SaveBytes(save)); }
        /// <summary>A save LoadSave read back, as its bytes (none when there is none).</summary>
        public static byte[] SaveBytes(Dictionary<string, object> save)
        {
            object d;
            if (save == null || !save.TryGetValue("data", out d) || !(d is string) || ((string)d).Length == 0) return new byte[0];
            try { return Convert.FromBase64String((string)d); } catch (FormatException) { return new byte[0]; }
        }
        public static Task<Dictionary<string, object>> DeleteSave(string slot) { return CallObject("saves.delete", slot); }

        /* ---------- selling in the game (README.md, "Selling in your game") ---------- */

        /// <summary>What the game sells, and what the player has of it: { products: [{ key, kind, name, price, owned ... }],
        /// owned, deal, has, access, test }; coming: true lists those whose sale is still ahead too.</summary>
        public static Task<Dictionary<string, object>> Store(bool coming = false)
        {
            return coming ? CallObject("store.list", new Dictionary<string, object> { { "coming", true } }) : CallObject("store.list");
        }
        // The store's reads answer PlayerTwo's own, one level up from the web SDK's: read the field by name, as
        // r["deal"] (README.md, "The store's answers").
        /// <summary>{ owned: [{ key, kind, count? }], test }</summary>
        public static Task<Dictionary<string, object>> StoreOwned() { return CallObject("store.owned"); }
        /// <summary>{ access: { state, until } }: may the player buy in the game (owned, free-game, free-period, test, none).</summary>
        public static Task<Dictionary<string, object>> StoreAccess() { return CallObject("store.access"); }
        /// <summary>The daily deal today: { deal: { product, percent, price, was, ends } }, deal null on a day with none.</summary>
        public static Task<Dictionary<string, object>> StoreDeal() { return CallObject("store.deal"); }
        /// <summary>How many of the game's charges were paid with each ref (a ref ending in * counts every ref starting so):
        /// { sold: { ref: count } }.</summary>
        public static Task<Dictionary<string, object>> StoreSold(params string[] refs) { return CallObject("store.sold", new object[] { refs }); }
        /// <summary>The game's add-ons: { addons: [{ key, name, about, price, owned }], owned: [key] }.</summary>
        public static Task<Dictionary<string, object>> Addons() { return CallObject("addons.list"); }
        /// <summary>Whether the player has one: { key, owned }.</summary>
        public static Task<Dictionary<string, object>> HasAddon(string key) { return CallObject("addons.has", key); }
        /// <summary>One of the game's products, on PlayerTwo's sheet: { ok: true, receipt, exp, product: { key, kind, n },
        /// count, test } once paid, { ok: false, reason: "cancelled" } for not now, or PlayerTwo's refusal ({ error, code }:
        /// busy, owned, not-yet, no-game, bought-before, pack-owned, owns-piece, unknown-product, offline).</summary>
        public static Task<Dictionary<string, object>> Buy(string key) { return CallObject("store.buy", key); }
        /// <summary>A charge the game's own server made, on PlayerTwo's sheet: { ok: true, receipt, exp, charge: { id, name,
        /// ref, number }, amount, test }, or as Buy.</summary>
        public static Task<Dictionary<string, object>> Pay(string chargeId) { return CallObject("store.pay", chargeId); }
        /// <summary>PlayerTwo's shop screen, on one kind or one product if named: { ok: true, bought: [receipts] } as the
        /// player closes it.</summary>
        public static Task<Dictionary<string, object>> OpenStore(string kind = null, string key = null)
        {
            var o = new Dictionary<string, object>();
            if (kind != null) o["kind"] = kind;
            if (key != null) o["key"] = key;
            return CallObject("store.open", o);
        }

        /* ---------- the launch ticket ---------- */

        public sealed class Ticket
        {
            /// <summary>The player's id for this game (different in every game), and their handle.</summary>
            public string Player, Handle;
            /// <summary>The game, the build installed, this computer, and "full", "demo" or "test" (its developer).</summary>
            public string Game, Build, Device, Kind;
            public DateTime Expires;
        }

        /// <summary>The launch ticket the app started the game with, if PlayerTwo signed it, for this game on this
        /// computer, and it hasn't run out (14 days after the last launch online); null otherwise.</summary>
        public static async Task<Ticket> VerifyTicket()
        {
            var jwt = TicketJwt;
            if (jwt == null) return null;
            var parts = jwt.Split('.');
            if (parts.Length != 3) return null;
            Dictionary<string, object> head, claims;
            byte[] signature;
            try
            {
                head = Json.Read(Encoding.UTF8.GetString(FromBase64Url(parts[0]))) as Dictionary<string, object>;
                claims = Json.Read(Encoding.UTF8.GetString(FromBase64Url(parts[1]))) as Dictionary<string, object>;
                signature = FromBase64Url(parts[2]);
            }
            catch (Exception) { return null; }
            if (head == null || claims == null || Str(head, "alg") != "RS256") return null;
            if (!await Signed(Encoding.ASCII.GetBytes(parts[0] + "." + parts[1]), signature, Str(head, "kid"))) return null;
            /* what it says: PlayerTwo's, this game, this computer, still good, and a launch ticket (a license never is) */
            var kind = Str(claims, "k");
            long exp = Num(claims, "exp");
            if (Str(claims, "iss") != "playertwo.lol" || Str(claims, "g") != Game || Device == null || Str(claims, "d") != Device) return null;
            if (kind != "full" && kind != "demo" && kind != "test") return null;
            if (exp <= DateTimeOffset.UtcNow.ToUnixTimeSeconds()) return null;
            return new Ticket { Player = Str(claims, "sub"), Handle = Str(claims, "h"), Game = Str(claims, "g"), Build = Str(claims, "b"), Device = Str(claims, "d"), Kind = kind, Expires = DateTimeOffset.FromUnixTimeSeconds(exp).UtcDateTime };
        }

        /// <summary>How the game is protected on PlayerTwo: "none" (DRM-free), "launcher" or "ticket"; as last seen when
        /// it can't be asked; null when it has never been seen.</summary>
        public static async Task<string> Protection()
        {
            var kept = Path.Combine(Application.persistentDataPath, "p2-protection.txt");
            var got = await Get(Site + "/api/v1/games/" + Uri.EscapeDataString(Game) + "/protection", 4);
            var level = got != null ? Str(Json.Read(got) as Dictionary<string, object>, "protection") : null;
            if (level == "none" || level == "launcher" || level == "ticket")
            {
                try { File.WriteAllText(kept, level); } catch (Exception) { }
                return level;
            }
            try { level = File.ReadAllText(kept).Trim(); } catch (Exception) { level = null; }
            return level == "none" || level == "launcher" || level == "ticket" ? level : null;
        }

        /// <summary>Protected mode. True when the game may start: a valid ticket, or the game isn't set to "Ticket
        /// required" on PlayerTwo (DRM-free and launcher-gated games always start). Otherwise it covers the screen with
        /// "Open PlayerTwo to play", quits a few seconds later, and is false. A demo build passes demo: true, which also
        /// takes a demo's ticket; a full build won't start with one.</summary>
        public static async Task<bool> RequireTicket(bool demo = false)
        {
            var t = await VerifyTicket();
            if (t != null && (demo || t.Kind != "demo")) return true;
            var level = await Protection();
            if (level == "none" || level == "launcher") return true;
            var go = new GameObject("PlayerTwo");
            UnityEngine.Object.DontDestroyOnLoad(go);
            go.AddComponent<PlayerTwoRefusal>();
            return false;
        }

        /* ---------- keys ---------- */

        sealed class Key { public string Kid; public RSAParameters Rsa; }
        static bool fetchedKeys;
        static string KeysFile { get { return Path.Combine(Application.persistentDataPath, "p2-keys.json"); } }

        /// <summary>Whether one of PlayerTwo's keys signed `data`: the key the ticket names first, then the others; a key
        /// it names that isn't known yet is fetched (once a run) from PlayerTwo's published set.</summary>
        static async Task<bool> Signed(byte[] data, byte[] signature, string kid)
        {
            var keys = KnownKeys();
            if (Verifies(keys, data, signature, kid)) return true;
            if (fetchedKeys || keys.Exists(k => k.Kid != null && k.Kid == kid)) return false;
            fetchedKeys = true;
            var got = await Get(Site + "/.well-known/p2-keys.json", 5);
            if (got == null || ParseKeys(got).Count == 0) return false;
            try { File.WriteAllText(KeysFile, got); } catch (Exception) { }
            return Verifies(KnownKeys(), data, signature, kid);
        }
        static bool Verifies(List<Key> keys, byte[] data, byte[] signature, string kid)
        {
            keys.Sort((a, b) => (b.Kid == kid ? 1 : 0) - (a.Kid == kid ? 1 : 0));
            foreach (var k in keys)
            {
                try
                {
                    using (var rsa = RSA.Create())
                    {
                        rsa.ImportParameters(k.Rsa);
                        if (rsa.VerifyData(data, signature, HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1)) return true;
                    }
                }
                catch (Exception) { }
            }
            return false;
        }
        /// <summary>The keys built in, and those kept from the published set.</summary>
        static List<Key> KnownKeys()
        {
            var keys = new List<Key>();
            foreach (var pem in ProductionKeys)
            {
                if (pem.Contains("PASTE_")) continue;
                try { keys.Add(new Key { Rsa = FromPem(pem) }); } catch (Exception) { }
            }
            try { keys.AddRange(ParseKeys(File.ReadAllText(KeysFile))); } catch (Exception) { }
            return keys;
        }
        /// <summary>A published key set (JWKS): each RSA key's kid, modulus and exponent.</summary>
        static List<Key> ParseKeys(string json)
        {
            var keys = new List<Key>();
            var set = Json.Read(json) as Dictionary<string, object>;
            var list = set != null && set.ContainsKey("keys") ? set["keys"] as List<object> : null;
            if (list == null) return keys;
            foreach (var x in list)
            {
                var k = x as Dictionary<string, object>;
                if (k == null || Str(k, "kty") != "RSA" || Str(k, "n") == null || Str(k, "e") == null) continue;
                try { keys.Add(new Key { Kid = Str(k, "kid"), Rsa = new RSAParameters { Modulus = FromBase64Url(Str(k, "n")), Exponent = FromBase64Url(Str(k, "e")) } }); } catch (Exception) { }
            }
            return keys;
        }

        /// <summary>An RSA public key from its PEM ("BEGIN PUBLIC KEY": SubjectPublicKeyInfo, DER), read by hand, since
        /// Unity's runtime doesn't always have ImportSubjectPublicKeyInfo.</summary>
        static RSAParameters FromPem(string pem)
        {
            var b64 = new StringBuilder();
            foreach (var line in pem.Replace("\r", "").Split('\n')) { var l = line.Trim(); if (l.Length > 0 && !l.StartsWith("-----")) b64.Append(l); }
            var der = Convert.FromBase64String(b64.ToString());
            int i = 0;
            Tag(der, ref i, 0x30); Length(der, ref i);             // SubjectPublicKeyInfo
            Tag(der, ref i, 0x30);                                 // its algorithm (rsaEncryption), skipped: read its
            int algorithm = Length(der, ref i);                    // length first, since that moves i past it
            i += algorithm;
            Tag(der, ref i, 0x03); Length(der, ref i); i++;        // the key, a BIT STRING, after its unused-bits byte
            Tag(der, ref i, 0x30); Length(der, ref i);             // RSAPublicKey
            var n = Integer(der, ref i);
            var e = Integer(der, ref i);
            return new RSAParameters { Modulus = n, Exponent = e };
        }
        static void Tag(byte[] d, ref int i, byte tag) { if (d[i++] != tag) throw new FormatException("That isn't an RSA public key."); }
        static int Length(byte[] d, ref int i)
        {
            int b = d[i++];
            if (b < 0x80) return b;
            int len = 0;
            for (int n = b & 0x7f; n > 0; n--) len = (len << 8) | d[i++];
            return len;
        }
        static byte[] Integer(byte[] d, ref int i)
        {
            Tag(d, ref i, 0x02);
            int len = Length(d, ref i);
            while (len > 1 && d[i] == 0) { i++; len--; }     // a positive number's leading zero
            var v = new byte[len];
            Array.Copy(d, i, v, 0, len);
            i += len;
            return v;
        }

        /* ---------- small helpers ---------- */

        static async Task<string> Get(string url, int seconds)
        {
            using (var req = UnityWebRequest.Get(url))
            {
                req.timeout = seconds;
                await req.SendWebRequest();
                return req.result == UnityWebRequest.Result.Success ? req.downloadHandler.text : null;
            }
        }
        static byte[] FromBase64Url(string s)
        {
            var t = s.Replace('-', '+').Replace('_', '/');
            while (t.Length % 4 != 0) t += "=";
            return Convert.FromBase64String(t);
        }
        static string Str(Dictionary<string, object> o, string k) { object v; return o != null && o.TryGetValue(k, out v) ? v as string : null; }
        static long Num(Dictionary<string, object> o, string k)
        {
            object v;
            if (o == null || !o.TryGetValue(k, out v) || v == null) return 0;
            if (v is long) return (long)v;
            if (v is double) return (long)(double)v;
            return 0;
        }
    }

    /// <summary>Protected mode's answer to a game started without a valid ticket: a black screen saying so, then the
    /// game quits.</summary>
    public sealed class PlayerTwoRefusal : MonoBehaviour
    {
        float until;
        void Start() { until = Time.realtimeSinceStartup + 6f; }
        void Update() { if (Time.realtimeSinceStartup > until) Application.Quit(); }
        void OnGUI()
        {
            GUI.depth = -10000;
            GUI.color = Color.black;
            GUI.DrawTexture(new Rect(0, 0, Screen.width, Screen.height), Texture2D.whiteTexture);
            GUI.color = Color.white;
            var style = new GUIStyle(GUI.skin.label) { alignment = TextAnchor.MiddleCenter, fontSize = Mathf.Max(18, Screen.height / 24) };
            GUI.Label(new Rect(0, 0, Screen.width, Screen.height), "Open PlayerTwo to play", style);
        }
    }

    /// <summary>Lets a Unity request be awaited.</summary>
    public static class PlayerTwoAwait
    {
        public static TaskAwaiter GetAwaiter(this AsyncOperation op)
        {
            var done = new TaskCompletionSource<bool>();
            if (op.isDone) done.SetResult(true);
            else op.completed += _ => done.TrySetResult(true);
            return ((Task)done.Task).GetAwaiter();
        }
    }

    /// <summary>Just enough JSON for the bridge: objects are dictionaries, arrays lists, numbers long or double.</summary>
    public static class Json
    {
        public static object Read(string s)
        {
            if (string.IsNullOrEmpty(s)) return null;
            int i = 0;
            try { var v = Value(s, ref i); return v; } catch (Exception) { return null; }
        }
        static void Space(string s, ref int i) { while (i < s.Length && char.IsWhiteSpace(s[i])) i++; }
        static object Value(string s, ref int i)
        {
            Space(s, ref i);
            char c = s[i];
            if (c == '{')
            {
                var o = new Dictionary<string, object>(); i++; Space(s, ref i);
                if (s[i] == '}') { i++; return o; }
                while (true)
                {
                    Space(s, ref i); var k = Text(s, ref i); Space(s, ref i);
                    if (s[i++] != ':') throw new FormatException();
                    o[k] = Value(s, ref i); Space(s, ref i);
                    if (s[i] == ',') { i++; continue; }
                    if (s[i++] == '}') return o;
                    throw new FormatException();
                }
            }
            if (c == '[')
            {
                var a = new List<object>(); i++; Space(s, ref i);
                if (s[i] == ']') { i++; return a; }
                while (true)
                {
                    a.Add(Value(s, ref i)); Space(s, ref i);
                    if (s[i] == ',') { i++; continue; }
                    if (s[i++] == ']') return a;
                    throw new FormatException();
                }
            }
            if (c == '"') return Text(s, ref i);
            if (s.Length - i >= 4 && string.CompareOrdinal(s, i, "true", 0, 4) == 0) { i += 4; return true; }
            if (s.Length - i >= 5 && string.CompareOrdinal(s, i, "false", 0, 5) == 0) { i += 5; return false; }
            if (s.Length - i >= 4 && string.CompareOrdinal(s, i, "null", 0, 4) == 0) { i += 4; return null; }
            int start = i;
            while (i < s.Length && "+-0123456789.eE".IndexOf(s[i]) >= 0) i++;
            var num = s.Substring(start, i - start);
            long l;
            if (long.TryParse(num, NumberStyles.Integer, CultureInfo.InvariantCulture, out l)) return l;
            return double.Parse(num, CultureInfo.InvariantCulture);
        }
        static string Text(string s, ref int i)
        {
            if (s[i++] != '"') throw new FormatException();
            var b = new StringBuilder();
            while (true)
            {
                char c = s[i++];
                if (c == '"') return b.ToString();
                if (c != '\\') { b.Append(c); continue; }
                char e = s[i++];
                switch (e)
                {
                    case 'n': b.Append('\n'); break;
                    case 'r': b.Append('\r'); break;
                    case 't': b.Append('\t'); break;
                    case 'b': b.Append('\b'); break;
                    case 'f': b.Append('\f'); break;
                    case 'u': b.Append((char)int.Parse(s.Substring(i, 4), NumberStyles.HexNumber, CultureInfo.InvariantCulture)); i += 4; break;
                    default: b.Append(e); break;
                }
            }
        }

        public static string Write(object v)
        {
            var b = new StringBuilder();
            Put(b, v);
            return b.ToString();
        }
        static void Put(StringBuilder b, object v)
        {
            if (v == null) { b.Append("null"); return; }
            if (v is string) { Quote(b, (string)v); return; }
            if (v is bool) { b.Append((bool)v ? "true" : "false"); return; }
            if (v is IDictionary)
            {
                b.Append('{'); var first = true;
                foreach (DictionaryEntry e in (IDictionary)v) { if (!first) b.Append(','); first = false; Quote(b, Convert.ToString(e.Key, CultureInfo.InvariantCulture)); b.Append(':'); Put(b, e.Value); }
                b.Append('}'); return;
            }
            if (v is IEnumerable)
            {
                b.Append('['); var first = true;
                foreach (var x in (IEnumerable)v) { if (!first) b.Append(','); first = false; Put(b, x); }
                b.Append(']'); return;
            }
            if (v is float || v is double || v is decimal) { b.Append(Convert.ToDouble(v, CultureInfo.InvariantCulture).ToString("R", CultureInfo.InvariantCulture)); return; }
            if (v is int || v is long || v is short || v is byte || v is uint || v is ulong) { b.Append(Convert.ToString(v, CultureInfo.InvariantCulture)); return; }
            Quote(b, Convert.ToString(v, CultureInfo.InvariantCulture));
        }
        static void Quote(StringBuilder b, string s)
        {
            b.Append('"');
            foreach (var c in s)
            {
                if (c == '"' || c == '\\') { b.Append('\\').Append(c); }
                else if (c < ' ') b.Append("\\u").Append(((int)c).ToString("x4"));
                else b.Append(c);
            }
            b.Append('"');
        }
    }
}
