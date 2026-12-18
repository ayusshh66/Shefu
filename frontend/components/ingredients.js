import { format, differenceInCalendarDays, parseISO, isValid } from 'date-fns';

export function expiry(item, today) {
  const date = (item.expiryDate || item.expiry_date || '').split('T')[0];
  const parsed = parseISO(date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isValid(parsed)) return {};
  const days = differenceInCalendarDays(parsed, today);
  const label =
    days < 0
      ? 'Expired · ' + format(parsed, 'MMM d, yyyy')
      : days === 0
        ? 'Expires today'
        : days === 1
          ? 'Expires tomorrow'
          : 'Expires in ' + days + ' days';
  return { days, label, expired: days < 0, soon: days >= 0 && days <= 7, date };
}

function normal(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[-_\s]+/g, ' ');
}
function singular(value) {
  if (
    /(?:rice|couscous|asparagus|molasses|hummus|cress|bass|greens|oats|citrus|floss|glass|ss|us|is)$/.test(
      value,
    )
  )
    return value;
  if (/(?:tomato|potato|mango|hero|ch|sh|x|ss)es$/.test(value)) return value.slice(0, -2);
  if (/(?:berr|cherr|chill|chil|pastr|anchov)ies$/.test(value)) return value.slice(0, -3) + 'y';
  return value.replace(/s$/, '');
}
export function formatAmount(quantity, unit) {
  const value = Number(quantity);
  if (quantity == null || !Number.isFinite(value)) return unit || '';
  const label =
    value === 1 &&
    /^(?:pieces|cloves|cups|tablespoons|teaspoons|slices|units|ounces|pounds|litres|liters|grams)$/i.test(
      unit,
    )
      ? unit.slice(0, -1)
      : unit;
  const amount = value !== 0 && value < 0.001 ? Number(value.toPrecision(3)) : Number(value.toFixed(3));
  return [amount, label].filter((x) => x != null).join(' ');
}
const nameKey = (name) =>
  singular(normal(name).replace(/,\s*(?:chopped|diced|minced|sliced|peeled|grated)$/, ''));
// Culinary volume measures use a 240 ml cup, a 15 ml tablespoon and a 5 ml teaspoon.
// No weight/volume or count/weight conversion without ingredient-specific data.
const units = new Map();
for (const [type, scale, aliases] of [
  ['mass', 1, 'g gram grams gm gms'],
  ['mass', 1000, 'kg kgs kilogram kilograms kilo kilos'],
  ['mass', 0.001, 'mg milligram milligrams'],
  ['mass', 28.349523125, 'oz ounce ounces'],
  ['mass', 453.59237, 'lb lbs pound pounds'],
  ['volume', 1, 'ml milliliter milliliters millilitre millilitres'],
  ['volume', 1000, 'l liter liters litre litres ltr'],
  ['volume', 240, 'cup cups'],
  ['volume', 15, 'tbsp tbs tablespoon tablespoons'],
  ['volume', 5, 'tsp teaspoon teaspoons'],
  ['count', 1, 'each whole piece pieces pc pcs unit units count'],
]) {
  for (const alias of aliases.split(' ')) units.set(alias, { type, scale });
}
function measure(unit) {
  const label = normal(unit).replace(/\.$/, '');
  if (!label || ['unknown', 'to taste', 'as needed', 'n/a', 'some'].includes(label)) return null;
  return units.get(label) ?? { type: 'unit:' + singular(label), scale: 1 };
}
const round = (n) => Number(n.toPrecision(12));

export function compareIngredients(ingredients, pantry, multiplier = 1, today = new Date()) {
  const stock = pantry.filter(
    (item) =>
      !expiry(item, today).expired &&
      (item.quantity == null || item.quantity === '' || Number(item.quantity) !== 0),
  );
  const needs = new Map();
  for (const ingredient of ingredients) {
    const name = ingredient.name || ingredient.ingredientName;
    const unit = ingredient.unit;
    const key = nameKey(name);
    const m = measure(unit);
    const id = JSON.stringify([key, m?.type]);
    const row = needs.get(id) ?? { id, name, unit, key, measure: m, required: 0 };
    const qty = Number(ingredient.quantity);
    row.required += m && qty > 0 && Number.isFinite(qty) ? qty * m.scale * multiplier : NaN;
    needs.set(id, row);
  }
  return Array.from(needs.values(), (row) => {
    const { key, measure: m, required } = row;
    let available = 0;
    let uncertain = false;
    for (const item of stock) {
      if (nameKey(item.name) !== key) continue;
      const other = measure(item.unit);
      if (
        item.quantity == null ||
        item.quantity === '' ||
        !other ||
        other.type !== m?.type ||
        !Number.isFinite(Number(item.quantity)) ||
        item.quantity < 0
      )
        uncertain = true;
      else available += Number(item.quantity) * other.scale;
    }
    if (!key || !m || !Number.isFinite(required)) return { ...row, status: 'unknown' };
    if (round(available) >= round(required)) return { ...row, status: 'available' };
    if (uncertain) return { ...row, status: 'unknown' };
    return {
      ...row,
      status: available ? 'short' : 'missing',
      quantity: round((required - available) / m.scale),
    };
  });
}

// Use the shopping API's decimal strings. Preserve existing categories and checked purchases.
export function shoppingChange(row, items) {
  const existing = items.find(
    (item) =>
      !item.isChecked &&
      nameKey(item.ingredientName) === row.key &&
      measure(item.unit)?.type === row.measure.type &&
      Number.isFinite(Number(item.quantity)),
  );
  if (!existing)
    return {
      body: {
        ingredient_name: row.name,
        quantity: String(row.quantity),
        unit: row.unit,
        category: 'Other',
      },
    };
  const delta = (row.quantity * row.measure.scale) / measure(existing.unit).scale;
  return { id: existing.id, body: { quantity: String(round(Number(existing.quantity) + delta)) } };
}
