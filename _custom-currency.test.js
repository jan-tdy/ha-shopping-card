// Proves the fix for #31: a configured currency outside the built-in list round-trips.
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only' });
dom.window.eval(fs.readFileSync('shopping-card.js', 'utf8'));
const { parseItemText, buildItemText } = dom.window;
let ok = true;
const eq = (a, b, l) => { if (a !== b) { ok = false; console.error(`FAIL ${l}: got ${a}, want ${b}`); } };
for (const cur of ['zł', 'CHF', 'Ft', 'kr', '₽', 'R$', 'Rs.']) {
  const text = buildItemText('Milk', null, 2, cur, 1);
  const p = parseItemText(text, cur);
  eq(p.name, 'Milk', `${cur} name`);
  eq(p.price, 2, `${cur} price`);
  eq(p.currency, cur, `${cur} currency`);
  const again = buildItemText(p.name, p.category, 3, p.currency, p.qty);
  eq(again, `Milk 3.00${cur}`, `${cur} re-save has a single price`);
}
eq(parseItemText('Milk 2.00zł').price, null, 'unknown currency without config stays unparsed');
eq(parseItemText('Milk $2', 'zł').currency, '$', 'built-in tokens still work with custom set');
if (!ok) process.exit(1);
console.log('ok');
