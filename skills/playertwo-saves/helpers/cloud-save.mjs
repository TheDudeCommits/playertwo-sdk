#!/usr/bin/env node
/**
 * One save, kept on the device and in the player's PlayerTwo cloud saves, that never writes over progress it hasn't seen.
 *
 *   import { cloudSave } from "./cloud-save.mjs";
 *   const cloud = cloudSave({
 *     slot: "main",
 *     fresh: () => ({ v: 1, level: 1, best: 0, unlocked: [] }),
 *     merge: (a, b) => ({ ...a, level: Math.max(a.level, b.level), best: Math.max(a.best, b.best),
 *                         unlocked: [...new Set([...a.unlocked, ...b.unlocked])] }),
 *   });
 *   let state = cloud.load();                       // from the device, at once
 *   // when PlayerTwo is there (on time or late):
 *   state = await cloud.connect(p2);                // the cloud's save merged in
 *   p2.on("flush", () => cloud.flush());            // the last save, waited for
 *   // whenever something changes:
 *   cloud.save(state);                              // the device now, the cloud a few seconds later
 *
 * Name the device's key so that PlayerTwo's no-code copy leaves it alone: it starts p2_ignore.
 * Self-test: node cloud-save.mjs --test
 */
export function cloudSave({ slot, fresh, merge, wait = 4000, storage = globalThis.localStorage, log = console.warn }) {
  const key = `p2_ignore_save_${slot}`;
  let p2 = null, state = null, version, timer = 0, busy = null, dirty = false;

  const local = {
    read() { try { return JSON.parse(storage?.getItem(key) ?? "null"); } catch { return null; } },
    write() { try { storage?.setItem(key, JSON.stringify(state)); } catch { /* storage is off or full */ } },
  };

  /* what the cloud has now, or null; remembers its version for the next put */
  async function read() {
    const { slots } = await p2.saves.list();
    const there = slots.find((s) => s.slot === slot);
    if (!there) { version = undefined; return null; }
    const save = await p2.saves.get(slot);
    version = save.version;
    return save.json();
  }

  async function push() {
    for (let i = 0; i < 4; i++) {
      dirty = false;
      try {
        const kept = await p2.saves.put(slot, state, version === undefined ? {} : { version });
        version = kept.version;
        return true;
      } catch (e) {
        dirty = true;
        if (e.code !== "version" && e.code !== "read-first") { log(`save not sent: ${e.code ?? e.message}`); return false; }
        const theirs = await read();                 // another device saved: both kept
        if (theirs) { state = merge(state, theirs); local.write(); }
      }
    }
    return false;
  }

  /* one write at a time */
  function flush() {
    clearTimeout(timer); timer = 0;
    if (!p2 || !dirty) return Promise.resolve(false);
    busy = (busy ?? Promise.resolve()).then(() => (dirty ? push() : true)).catch((e) => { log(e.message); return false; });
    return busy;
  }

  return {
    load() { state = local.read() ?? fresh(); return state; },
    async connect(found) {
      p2 = found;
      state ??= local.read() ?? fresh();
      try {
        const theirs = await read();
        if (theirs) state = merge(state, theirs);
        local.write(); dirty = true; await flush();
      } catch (e) { log(`playing from the device: ${e.code ?? e.message}`); }
      return state;
    },
    save(next) {
      state = next; dirty = true; local.write();
      if (p2 && !timer) timer = setTimeout(flush, wait);
    },
    flush,
    get state() { return state; },
  };
}

if (globalThis.process?.argv?.[1]?.endsWith("cloud-save.mjs") && process.argv.includes("--test")) {
  const same = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${JSON.stringify(a)} is not ${JSON.stringify(b)}`); };
  const no = (code, more) => Object.assign(new Error(code), { code, ...more });
  const store = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
  /* PlayerTwo's rules: read before writing, and a version that must be the one there */
  const cloud = { data: null, version: 0, down: false };
  const session = () => {
    let seen = false;
    return { saves: {
      async list() { if (cloud.down) throw no("offline"); seen = true; return { slots: cloud.data ? [{ slot: "main", version: cloud.version }] : [] }; },
      async get() { seen = true; const d = cloud.data; return { version: cloud.version, json: () => JSON.parse(d) }; },
      async put(slot, data, { version } = {}) {
        if (cloud.down) throw no("offline");
        if (!seen) throw no("read-first");
        if (version !== undefined && version !== cloud.version) throw no("version", { version: cloud.version });
        cloud.data = JSON.stringify(data); cloud.version++;
        return { slot, version: cloud.version };
      },
    } };
  };
  const make = () => cloudSave({ slot: "main", storage: store(), wait: 1, log: () => {},
    fresh: () => ({ level: 1, got: [] }), merge: (a, b) => ({ level: Math.max(a.level, b.level), got: [...new Set([...a.got, ...b.got])].sort() }) });

  const phone = make(), desk = make();
  same(phone.load(), { level: 1, got: [] });
  await phone.connect(session()); await desk.connect(session());
  phone.save({ level: 5, got: ["hat"] }); await phone.flush();
  desk.save({ level: 3, got: ["cape"] }); await desk.flush();              // clashes, and keeps both
  same(JSON.parse(cloud.data), { level: 5, got: ["cape", "hat"] });
  cloud.down = true;
  phone.save({ level: 6, got: ["hat"] }); same(await phone.flush(), false); // no connection: kept on the device
  cloud.down = false;
  same(await phone.flush(), true);
  same(JSON.parse(cloud.data), { level: 6, got: ["cape", "hat"] });
  const tablet = make(); same(await tablet.connect(session()), { level: 6, got: ["cape", "hat"] });
  console.log("cloud-save.mjs: ok");
}
