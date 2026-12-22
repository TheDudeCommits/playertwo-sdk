/**
 * simulate: seeded random streams, win rates with their margin, and the search for a habit that always wins.
 * No dependencies.
 *
 *   node simulate.mjs --test
 *   node simulate.mjs --margin 53 96      53 wins in 96: what that proves
 *
 *   const rng = streams(1234);            rng("loot")() and rng("aim")() never disturb each other
 *   habits({ players, rivals, rounds: 288, play: (player, rival, seed) => 1 | 0 | 0.5 })
 */

/** One named random stream a system, all from one seed. A new roll in one never shifts the others. */
export function streams(seed) {
  const made = new Map();
  return (name) => {
    if (!made.has(name)) {
      let a = seed >>> 0;
      for (const ch of name) a = Math.imul(a ^ ch.charCodeAt(0), 0x01000193) >>> 0;
      made.set(name, () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; });
    }
    return made.get(name);
  };
}

/** The win rate and where the true one lies, 95 times in 100 (Wilson's interval). */
export function margin(wins, rounds) {
  if (!rounds) throw new Error("no rounds played");
  const z = 1.96, p = wins / rounds, d = 1 + (z * z) / rounds;
  const mid = (p + (z * z) / (2 * rounds)) / d, half = (z / d) * Math.sqrt((p * (1 - p)) / rounds + (z * z) / (4 * rounds * rounds));
  return { rate: p, low: mid - half, high: mid + half, tells: mid - half > 0.5 ? "wins more" : mid + half < 0.5 ? "loses more" : "can't tell" };
}
/** Rounds needed to know a rate near even to within `points` (0.05 is five points). */
export const roundsFor = (points) => Math.ceil((1.96 * 1.96 * 0.25) / (points * points));

/** Every player against every rival. A rival should have no single habit that beats it more often than `limit`. */
export function habits({ players, rivals, rounds = 288, play, limit = 0.6 }) {
  const table = [];
  for (const rival of Object.keys(rivals)) for (const player of Object.keys(players)) {
    let wins = 0;
    for (let seed = 1; seed <= rounds; seed++) wins += play(players[player], rivals[rival], seed);
    const m = margin(wins, rounds);
    table.push({ rival, player, rate: Math.round(m.rate * 1000) / 1000, low: Math.round(m.low * 1000) / 1000, high: Math.round(m.high * 1000) / 1000, beats: m.low > limit });
  }
  return { table, broken: table.filter((r) => r.beats) };
}

function selfTest() {
  const a = streams(5), b = streams(5);
  a("loot")(); a("loot")(); a("loot")();
  const same = Array.from({ length: 5 }, () => a("aim")()).join() === Array.from({ length: 5 }, () => b("aim")()).join();
  const spread = (() => { const r = streams(9)("x"); let s = 0; for (let i = 0; i < 20000; i++) s += r(); return Math.abs(s / 20000 - 0.5) < 0.01; })();
  // a toy duel: three attacks, three guards; the lazy rival guards low far too rarely
  const play = (player, rival, seed) => { const r = streams(seed); let score = 0; for (let i = 0; i < 9; i++) { const cut = player(r("player"), i), guard = rival(r("rival"), i); score += cut === guard ? -0.55 : 0.3; } return score > 0 ? 1 : 0; };
  const pick = (w) => (rnd) => { let x = rnd() * w.reduce((s, v) => s + v, 0); return w.findIndex((v) => (x -= v) < 0); };
  const players = { "always low": () => 0, "always high": () => 1, mixed: pick([1, 1, 1]) };
  const r = habits({ players, rivals: { fair: pick([1, 1, 1]), lazy: pick([0.15, 1, 1]) }, rounds: 400, play, limit: 0.7 });
  const checks = [
    ["extra rolls in one stream leave the others alone", same],
    ["the numbers are even", spread],
    ["53 of 96 can't tell", margin(53, 96).tells === "can't tell"],
    ["65 of 100 does", margin(65, 100).tells === "wins more"],
    ["96 rounds know a rate to about ten points, 385 to five", roundsFor(0.1) === 97 && roundsFor(0.05) === 385],
    ["the lazy rival's hole is found, and only that", r.broken.length === 1 && r.broken[0].rival === "lazy" && r.broken[0].player === "always low"],
    ["the same seeds give the same table", JSON.stringify(habits({ players, rivals: { fair: pick([1, 1, 1]) }, rounds: 50, play }).table) === JSON.stringify(habits({ players, rivals: { fair: pick([1, 1, 1]) }, rounds: 50, play }).table)],
  ];
  for (const [what, ok] of checks) console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  return checks.every(([, ok]) => ok);
}
if (typeof process !== "undefined" && process.argv?.[1]?.endsWith("simulate.mjs")) {
  const i = process.argv.indexOf("--margin");
  if (process.argv.includes("--test")) process.exitCode = selfTest() ? 0 : 1;
  else if (i > 0) { const m = margin(+process.argv[i + 1], +process.argv[i + 2]); console.log(`${(m.rate * 100).toFixed(1)}%, truly between ${(m.low * 100).toFixed(1)}% and ${(m.high * 100).toFixed(1)}%: ${m.tells}`); }
}
