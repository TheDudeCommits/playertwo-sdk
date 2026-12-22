#!/usr/bin/env node
/**
 * Did the build change, or only the reviewer? Compares two rounds of review scores.
 * Score the SAME footage at least three times per build, each time by a reviewer that has not seen the others.
 *
 *   node scores.mjs --before 6,7,6.5 --after 7.5,7,8
 *
 * As a module: import { compare } from './scores.mjs'
 * Self-test: node scores.mjs --test
 */
const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const variance = (v) => (v.length < 2 ? 0 : v.reduce((a, b) => a + (b - mean(v)) ** 2, 0) / (v.length - 1));

/** { before, after, change, noise, verdict }: `noise` is the change that chance alone would often give. */
export function compare(before, after) {
  if (before.length < 3 || after.length < 3) return { verdict: 'too few scores: take at least three of each' };
  // reviewers rarely agree closer than half a point, so a lucky run of equal scores is not read as no noise
  const floor = 0.25;
  const noise = 2 * Math.sqrt(Math.max(variance(before), floor) / before.length + Math.max(variance(after), floor) / after.length);
  const change = mean(after) - mean(before);
  const verdict = Math.abs(change) <= noise ? 'no change you can claim' : change > 0 ? 'better' : 'worse';
  const r = (x) => Math.round(x * 100) / 100;
  return { before: r(mean(before)), after: r(mean(after)), change: r(change), noise: r(noise), verdict };
}

const args = globalThis.process?.argv?.[1]?.endsWith('scores.mjs') ? process.argv.slice(2) : [];
if (args.includes('--test')) {
  const eq = (a, b) => { if (a !== b) throw new Error(`${a} is not ${b}`); };
  eq(compare([6, 7, 6.5], [6.5, 7, 7]).verdict, 'no change you can claim');
  eq(compare([5, 5.5, 5], [7.5, 8, 7.5]).verdict, 'better');
  eq(compare([7, 7.5, 7], [4, 5, 4.5]).verdict, 'worse');
  eq(compare([7], [8]).verdict.startsWith('too few'), true);
  console.log('scores.mjs: ok');
} else if (args.includes('--before')) {
  const list = (k) => (args[args.indexOf(k) + 1] ?? '').split(',').map(Number);
  console.log(compare(list('--before'), list('--after')));
}
