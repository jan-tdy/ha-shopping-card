// Proves the fix for #22: prices with thousands separators parse correctly.
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only' });
dom.window.eval(fs.readFileSync('shopping-card.js', 'utf8'));
const { parseItemText } = dom.window;
let ok = true;
const eq = (a, b, l) => { if (a !== b) { ok = false; console.error(`FAIL ${l}: got ${a}, want ${b}`); } };
const cases = [
  ['Laptop 1.299,00 €', 'Laptop', 1299, '€'],
  ['TV 1.299€', 'TV', 1299, '€'],
  ['Laptop 1,299.00 €', 'Laptop', 1299, '€'],
  ['Olive oil 1.234€', 'Olive oil', 1234, '€'],
  ['Car $12,345.67', 'Car', 12345.67, '$'],
  ['Sofa 1\u00a0299,50 €', 'Sofa', 1299.5, '€'],
  ['Flat 1.234.567,89 €', 'Flat', 1234567.89, '€'],
  ['Bread 1.50€', 'Bread', 1.5, '€'],
  ['Bread 1,50€', 'Bread', 1.5, '€'],
  ['Milk 2 USD', 'Milk', 2, 'USD'],
  ['Milk 2 100€', 'Milk 2', 100, '€'],
];
for (const [t, name, price, cur] of cases) {
  const r = parseItemText(t);
  eq(r.name, name, `${t} name`); eq(r.price, price, `${t} price`); eq(r.currency, cur, `${t} currency`);
}
if (!ok) process.exit(1);
