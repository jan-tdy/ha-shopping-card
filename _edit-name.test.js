// Edit form must not allow saving an item with an empty name (#24).
// Run from the repo root after `npm install --no-save jsdom`.
const fs = require('node:fs');
const { JSDOM } = require('jsdom');

const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only' });
global.window = dom.window;
global.document = dom.window.document;
global.HTMLElement = dom.window.HTMLElement;
global.customElements = dom.window.customElements;
global.navigator = dom.window.navigator;

dom.window.eval(fs.readFileSync('shopping-card.js', 'utf8'));
const Card = dom.window.customElements.get('shopping-card');
if (!Card) { console.error('card class not registered'); process.exit(1); }

const card = dom.window.document.createElement('div');
dom.window.document.body.appendChild(card);
card.attachShadow({ mode: 'open' });
for (const name of Object.getOwnPropertyNames(Card.prototype)) {
  if (name === 'constructor') continue;
  card[name] = Card.prototype[name];
}

card._bindListeners();
const calls = [];
card._config = { entity: 'todo.shopping_list', title: 'Shopping', currency: 'EUR', show_add: true, show_prices: true };
card._loaded = true;
card._items = [{ uid: '1', summary: 'Milk 2.00€', status: 'needs_action' }];
card._hass = {
  states: { 'todo.shopping_list': { state: '1', attributes: { items: [] } } },
  callService: (...args) => { calls.push(args); return Promise.resolve(); },
};
card._editingUid = '1';
card._render();

const fails = [];
const nameEl = card.shadowRoot.querySelector('.edit-name');
if (!nameEl) { console.error('edit form not rendered'); process.exit(1); }
if (!nameEl.hasAttribute('required')) fails.push('edit-name has no required attribute');

// Submit with a blank name: no service call, form stays open.
nameEl.value = '   ';
const form = card.shadowRoot.querySelector('form[data-form="edit"]');
form.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
if (calls.length) fails.push('submit with blank name called a service: ' + JSON.stringify(calls));
if (card._editingUid !== '1') fails.push('edit form closed after blank submit');

// _renameItem itself refuses an empty name.
card._renameItem('1', '', '', '2.00', '', 1).then((r) => {
  if (r !== false) fails.push('_renameItem with empty name returned ' + r);
  if (calls.length) fails.push('_renameItem with empty name called a service');
  // A valid name still saves.
  nameEl.value = 'Oat milk';
  form.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
  if (calls.length !== 1) fails.push('valid submit did not call the service');
  console.log(fails.length ? 'FAIL\n' + fails.join('\n') : 'PASS');
  process.exit(fails.length ? 1 : 0);
});
