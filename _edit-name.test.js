// Run from the repo root after `npm install --no-save jsdom`.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const { JSDOM } = require('jsdom');

test('an edit cannot replace the item name with just quantity, price and category', async () => {
  const { window } = new JSDOM('<!doctype html>', { runScripts: 'outside-only' });
  window.eval(fs.readFileSync('shopping-card.js', 'utf8'));
  const card = window.document.createElement('shopping-card');
  const calls = [];
  card.setConfig({ entity: 'todo.shopping_list' });
  window.document.body.appendChild(card);
  card.hass = {
    states: { 'todo.shopping_list': { attributes: {} } },
    callWS: async () => ({
      items: [{ uid: '1', summary: 'Milk x2 1.50€ #Dairy', status: 'needs_action' }],
    }),
    callService: (domain, service, data) => calls.push([domain, service, data.item, data.rename]),
  };
  await new Promise(setImmediate);

  card.shadowRoot.querySelector('[data-action="edit-item"]').click();
  const name = card.shadowRoot.querySelector('.edit-name');
  name.value = '';
  assert.equal(name.validity.valueMissing, true);
  name.form.requestSubmit();
  name.value = '   ';
  name.form.requestSubmit();
  assert.deepEqual(calls, []);

  name.value = '  Cream  ';
  name.form.requestSubmit();
  assert.deepEqual(calls, [['todo', 'update_item', '1', 'Cream x2 1.50€ #Dairy']]);
});
