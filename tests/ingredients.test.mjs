import test from 'node:test';
import assert from 'node:assert/strict';
import { compareIngredients, expiry, shoppingChange } from '../frontend/components/ingredients.js';
const day = new Date(2026, 2, 8, 23, 59);
const item = (name, quantity, unit, expiryDate) => ({ name, quantity, unit, expiryDate });
const compare = (needs, items, scale) => compareIngredients(needs, items, scale, day);

test('expiry uses calendar boundaries and ignores unknown or impossible dates', () => {
  for (const [date, delta] of [
    ['2026-03-07', -1],
    ['2026-03-08', 0],
    ['2026-03-09', 1],
    ['2026-03-15', 7],
    ['2026-03-16', 8],
  ]) {
    const result = expiry({ expiryDate: date }, day);
    assert.equal(result.days, delta);
    assert.equal(result.soon, delta >= 0 && delta <= 7);
    assert.equal(result.expired, delta < 0);
  }
  for (const date of ['2026-02-30', null, undefined, 'not known', ''])
    assert.deepEqual(expiry({ expiry_date: date }, day), {});
});
test('quantities aggregate across names, rows, units and serving changes', () => {
  const needs = [
    item(' TOMATOES ', 0.5, 'kg'),
    item('tomato', 50, 'grams'),
    item('Garlic', 4, 'cloves'),
    item('Milk', 1, 'cup'),
  ];
  const pantry = [
    item('Tomato', '100', 'g'),
    item('tomatoes', 0.2, 'kg'),
    item('GARLIC', 4, 'clove'),
    item('milk', 0.24, 'l'),
  ];
  const [tomato, garlic, milk] = compare(needs, pantry);
  assert.equal(tomato.quantity, 0.25);
  assert.equal(tomato.status, 'short');
  assert.equal(garlic.status, 'available');
  assert.equal(milk.status, 'available');
  assert.equal(compare(needs, pantry, 2)[0].quantity, 0.8);
});
test('expired, unknown and incompatible stock cannot be counted as available', () => {
  const needs = [
    item('Berries', 6, 'pieces'),
    item('Garlic', 2, 'cloves'),
    item('oil', 1, 'tbsp'),
    item('Salt', null, 'g'),
    item('bread', 3, 'slices'),
  ];
  const stock = [
    item('berry', 7, 'piece', '2026-03-07'),
    item('garlic', 1, 'kg'),
    item('oil', 3, 'tsp', '2026-03-08'),
    item('Bread', 0, 'slices'),
  ];
  assert.deepEqual(
    compare(needs, stock).map((x) => x.status),
    ['missing', 'unknown', 'available', 'unknown', 'missing'],
  );
});
test('shopping merges only compatible unchecked rows, keeping their original units', () => {
  const [need] = compare([item('Potatoes', 250, 'g')], [item('potato', 50, 'grams')]);
  const checked = { id: 'checked', ingredientName: 'Potato', isChecked: true, quantity: 2, unit: 'kg' };
  const other = { ...checked, id: 'other', isChecked: false, unit: 'pieces' };
  const open = { ...checked, id: 'open', isChecked: false, quantity: '0.4' };
  assert.deepEqual(shoppingChange(need, [checked, other, open]), {
    id: 'open',
    body: { quantity: '0.6' },
  });
  assert.deepEqual(shoppingChange(need, [checked, other]).body, {
    ingredient_name: 'Potatoes',
    quantity: '200',
    unit: 'g',
    category: 'Other',
  });
});
