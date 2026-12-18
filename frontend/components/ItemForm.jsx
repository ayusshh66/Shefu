import ArrowFillButton from './ArrowFillButton';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Modal } from './Kitchen';
import api from '../services/api';

const units = {
  pieces: 'Pieces',
  kg: 'Kilograms',
  g: 'Grams',
  l: 'Litres',
  ml: 'Millilitres',
  cups: 'Cups',
  tbsp: 'Tablespoons',
  tsp: 'Teaspoons',
};
export default function ItemForm({ pantry = false, categories, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (loading) return;
    const form = new FormData(event.currentTarget);
    const { name, quantity, unit, category, expiry_date } = Object.fromEntries(form);
    setLoading(true);
    try {
      if (pantry)
        await api.post('/pantry/create', {
          name,
          quantity: parseFloat(quantity),
          unit,
          category,
          expiry_date: expiry_date || null,
          is_running_low: form.has('low'),
        });
      else await api.post('/shopping-list/create', { ingredient_name: name, quantity, unit, category });
      toast.success(pantry ? 'Item added to pantry' : 'Item added to shopping list');
      onSuccess();
    } catch {
      toast.error('Failed to add item');
    } finally {
      setLoading(false);
    }
  }
  return (
    <Modal title={pantry ? 'Add pantry item' : 'Add shopping item'} onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <label className="field">
          Item name
          <input name="name" required placeholder="e.g. Fresh basil" />
        </label>
        <div className="pair">
          <label className="field">
            Quantity
            <input name="quantity" type="number" step="any" min="0" required />
          </label>
          <label className="field">
            Unit
            <select name="unit">
              {Object.entries(units).map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="field">
          Category
          <select name="category" defaultValue="Other">
            {categories.map((cat) => (
              <option key={cat}>{cat}</option>
            ))}
          </select>
        </label>
        {pantry && (
          <>
            <label className="field">
              Expiry date (optional)
              <input type="date" name="expiry_date" />
            </label>
            <label className="row">
              <input name="low" type="checkbox" />
              Mark as running low
            </label>
          </>
        )}
        <div className="split">
          <button type="button" className="btn light" onClick={onClose}>
            Cancel
          </button>
          <ArrowFillButton disabled={loading}>
            {loading ? 'Adding…' : pantry ? 'Add item' : 'Add to list'}
          </ArrowFillButton>
        </div>
      </form>
    </Modal>
  );
}
