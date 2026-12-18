import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check } from 'lucide-react';
import api from '../services/api';
import ArrowFillButton from './ArrowFillButton';
import { useToday } from './usePantry';
import { compareIngredients, shoppingChange, formatAmount } from './ingredients';

export default function MissingIngredients({ ingredients, pantry, multiplier }) {
  const today = useToday();
  const { items, status, reload } = pantry;
  const rows = compareIngredients(ingredients, items, multiplier, today);
  return (
    <section className="panel stack missing" aria-label="Missing ingredients">
      <h2>Missing ingredients</h2>
      {status === 'loading' ? (
        <p role="status">Checking pantry…</p>
      ) : status === 'failed' ? (
        <p role="alert">
          Couldn’t check your pantry.{' '}
          <button className="text-link" onClick={reload}>
            Retry
          </button>
        </p>
      ) : (
        <ShoppingChoices rows={rows} key={today.getTime()} />
      )}
      <Link to="/shopping-list" className="text-link">
        View shopping list <ArrowUpRight />
      </Link>
    </section>
  );
}

function ShoppingChoices({ rows }) {
  const [selected, setSelected] = useState([]);
  const [added, setAdded] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const needed = rows.filter((row) => row.status === 'missing' || row.status === 'short');
  const available = rows.filter((row) => row.status === 'available');
  const unknown = rows.filter((row) => row.status === 'unknown');
  const pending = needed.filter((row) => !added.includes(row.id));
  const all = pending.length > 0 && selected.length === pending.length;

  async function add() {
    if (saving || !selected.length) return;
    setSaving(true);
    setError('');
    const completed = [];
    try {
      const { data } = await api.get('/shopping-list/');
      for (const row of pending) {
        if (!selected.includes(row.id)) continue;
        const { id, body } = shoppingChange(row, data.data);
        if (id) await api.patch('/shopping-list/update/' + id, body);
        else await api.post('/shopping-list/create', body);
        completed.push(row.id);
      }
    } catch {
      setError('Couldn’t finish updating the list. Check your shopping list before retrying.');
    } finally {
      setAdded((prev) => [...prev, ...completed]);
      setSelected((prev) => prev.filter((id) => !completed.includes(id)));
      setSaving(false);
    }
  }
  return (
    <>
      {needed.length > 0 && (
        <>
          <p>
            You need {needed.length} more {needed.length === 1 ? 'ingredient' : 'ingredients'}.
          </p>
          <fieldset className="stack" disabled={saving}>
            <legend className="sr-only">Choose ingredients for your shopping list</legend>
            {pending.length > 0 && (
              <label className="row">
                <input
                  type="checkbox"
                  checked={all}
                  onChange={() => setSelected(all ? [] : pending.map((row) => row.id))}
                />
                Select all missing
              </label>
            )}
            <div>
              {needed.map((row) => {
                const done = added.includes(row.id);
                return (
                  <label key={row.id} className="row need">
                    {done ? (
                      <Check size={19} aria-label="Added" />
                    ) : (
                      <input
                        type="checkbox"
                        checked={selected.includes(row.id)}
                        onChange={(e) =>
                          setSelected((prev) =>
                            e.target.checked ? [...prev, row.id] : prev.filter((id) => id !== row.id),
                          )
                        }
                      />
                    )}
                    <span>
                      {row.name} <strong> · {formatAmount(row.quantity, row.unit)}</strong>
                      <small>
                        {done
                          ? 'Added to list'
                          : row.status === 'short'
                            ? 'Pantry shortfall'
                            : 'Missing'}
                      </small>
                    </span>
                  </label>
                );
              })}
            </div>
            {pending.length > 0 && (
              <ArrowFillButton onClick={add} disabled={!selected.length || saving}>
                {saving ? 'Adding…' : 'Add to shopping list'}
              </ArrowFillButton>
            )}
          </fieldset>
        </>
      )}
      {added.length > 0 && (
        <p role="status">
          {added.length} {added.length === 1 ? 'item' : 'items'} added to your shopping list.
        </p>
      )}
      {error && (
        <p role="alert" className="danger">
          {error}
        </p>
      )}
      {available.length > 0 && (
        <p>
          <strong>Available</strong> · {available.map((item) => item.name).join(', ')}
        </p>
      )}
      {unknown.length > 0 && (
        <p>
          <strong>Check quantities</strong> · {unknown.map((item) => item.name).join(', ')}
          <small>We couldn’t reliably compare these amounts or units.</small>
        </p>
      )}
    </>
  );
}
