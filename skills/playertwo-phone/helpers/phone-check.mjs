/**
 * What a thumb can't press, an eye can't read and a phone can't draw, on the screen as it is now.
 *
 * In the browser's console, at a phone's size with touch on: paste this whole file, then
 *   phoneCheck({ insets: { left: 59, right: 59, bottom: 21 } })        // an iPhone held sideways
 * From Playwright: await page.addScriptTag({ path: "phone-check.mjs", type: "module" });
 *                  await page.evaluate(() => phoneCheck());
 * Run it on every screen: the title, play, pause, the shop, the results. What a canvas draws itself it can't see: for those,
 * compare your own numbers with SMALL.
 * Self-test: node phone-check.mjs --test
 */
const SMALL = { press: 44, text: 12, ratio: 2, edge: 20 };

/** controls and texts: [{ name, x, y, w, h, size? }] in CSS pixels; canvas: { w, h, cssW, cssH } */
function judge({ view, insets = {}, controls = [], texts = [], canvas = null }) {
  const out = [], n = (x) => Math.round(x);
  const { top = 0, right = 0, bottom = 0, left = 0 } = insets;
  for (const c of controls) {
    if (c.w < SMALL.press || c.h < SMALL.press) out.push(`"${c.name}" is ${n(c.w)}x${n(c.h)}: make it ${SMALL.press} each way`);
    if (c.x < 0 || c.y < 0 || c.x + c.w > view.w + 1 || c.y + c.h > view.h + 1) out.push(`"${c.name}" is partly off the screen`);
    else if (c.x < left || c.y < top || c.x + c.w > view.w - right || c.y + c.h > view.h - bottom) out.push(`"${c.name}" is under the notch or the home bar`);
    else if (c.x + c.w / 2 < SMALL.edge) out.push(`"${c.name}" is in the left ${SMALL.edge} px, where a swipe leaves the game`);
  }
  for (const t of texts) if (t.size < SMALL.text) out.push(`the words "${t.name}" are ${Math.round(t.size * 10) / 10} px: make them ${SMALL.text} or more`);
  if (canvas?.cssW) {
    const ratio = canvas.w / canvas.cssW;
    if (ratio > SMALL.ratio + 0.05) out.push(`the canvas is drawn at ${ratio.toFixed(1)} times its size: cap it at ${SMALL.ratio}`);
  }
  return [...new Set(out)];
}

globalThis.phoneCheck = ({ insets } = {}) => {
  const shown = (el) => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.05 && r.width > 0 && r.height > 0; };
  const box = (el, name) => { const r = el.getBoundingClientRect(); return { name: name.trim().replace(/\s+/g, " ").slice(0, 30), x: r.x, y: r.y, w: r.width, h: r.height }; };
  const controls = [...document.querySelectorAll('button, a[href], input, select, textarea, [role="button"], [onclick]')].filter(shown)
    .map((el) => box(el, el.getAttribute("aria-label") || el.textContent || el.id || el.tagName.toLowerCase()));
  const texts = [];
  for (const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); w.nextNode();) {
    const el = w.currentNode.parentElement, words = w.currentNode.textContent.trim();
    if (words && el && !/^(?:SCRIPT|STYLE|NOSCRIPT)$/.test(el.tagName) && shown(el)) texts.push({ ...box(el, words), size: parseFloat(getComputedStyle(el).fontSize) });
  }
  const big = [...document.querySelectorAll("canvas")].filter(shown).sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0];
  const canvas = big ? { w: big.width, h: big.height, cssW: big.clientWidth, cssH: big.clientHeight } : null;
  const found = judge({ view: { w: innerWidth, h: innerHeight }, insets, controls, texts, canvas });
  console.log(found.length ? found.join("\n") : `nothing found at ${innerWidth}x${innerHeight}`);
  return found;
};

if (globalThis.process?.argv?.[1]?.endsWith("phone-check.mjs") && process.argv.includes("--test")) {
  const is = (a, b) => { if (a !== b) throw new Error(`${a} is not ${b}`); };
  const view = { w: 844, h: 390 }, insets = { left: 59, right: 59, bottom: 21 };
  is(judge({ view, insets, controls: [{ name: "Fire", x: 700, y: 280, w: 66, h: 66 }], texts: [{ name: "Score", size: 14 }], canvas: { w: 1688, h: 780, cssW: 844, cssH: 390 } }).length, 0);
  const bad = judge({ view, insets, texts: [{ name: "ammo", size: 8.5 }], canvas: { w: 2532, h: 1170, cssW: 844, cssH: 390 },
    controls: [{ name: "x", x: 400, y: 10, w: 24, h: 24 }, { name: "Map", x: 10, y: 100, w: 60, h: 60 }, { name: "Shop", x: 820, y: 100, w: 60, h: 60 }] });
  is(bad.length, 5); is(bad[0].startsWith('"x" is 24x24'), true);
  is(judge({ view, controls: [{ name: "Back", x: 0, y: 100, w: 44, h: 44 }] }).length, 0);
  console.log("phone-check.mjs: ok");
}
