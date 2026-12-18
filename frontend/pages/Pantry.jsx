import { useState } from 'react';
import { Pencil, Trash2, Hourglass, PackageOpen, CalendarX2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import ArrowFillButton from '../components/ArrowFillButton';
import Mascot from '../components/Mascot';
import { usePantry, useToday } from '../components/usePantry';
import { expiry, formatAmount } from '../components/ingredients';
import toast from 'react-hot-toast';
import api from '../services/api';
import { Modal, Page, Empty, Loading, SearchBox, Choices } from '../components/Kitchen';
import ItemForm from '../components/ItemForm';
import { categories, categoryIcons } from '../components/inventory';
import './inventory.css';

function QuantityEditor({ item, onClose, onSave }) {
  const [value, setValue] = useState(item.quantity);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  async function save(event) {
    event.preventDefault();
    if (saving) return;
    if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(value) || !Number.isFinite(Number(value)))
      return setError('Enter a non-negative decimal number.');
    setSaving(true);
    setError('');
    try {
      const response = await api.patch('/pantry/quantity/' + item.id, { quantity: value });
      onSave(response.data.data);
      toast.success('Quantity updated');
    } catch {
      setError('Couldn’t update the quantity. Please try again.');
      setSaving(false);
    }
  }
  return (
    <Modal
      title="Edit quantity"
      onClose={(event) => {
        if (saving) event?.preventDefault();
        else onClose();
      }}
    >
      <form className="stack" onSubmit={save}>
        <h3>{item.name}</h3>
        <label className="field">
          Quantity ({item.unit})
          <input
            required
            inputMode="decimal"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            disabled={saving}
          />
        </label>
        {error && (
          <p className="danger" role="alert">
            {error}
          </p>
        )}
        <div className="split">
          <button type="button" className="btn light" disabled={saving} onClick={onClose}>
            Cancel
          </button>
          <ArrowFillButton disabled={saving}>{saving ? 'Saving…' : 'Save quantity'}</ArrowFillButton>
        </div>
      </form>
    </Modal>
  );
}

export default function Pantry() {
  const { items, setItems, status, reload } = usePantry();
  const today = useToday();
  const [editing, setEditing] = useState(null);
  const [show, setShow] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [range, setRange] = useState(null);
  async function remove(id) {
    try {
      await api.delete('/pantry/delete/' + id);
      setItems((list) => list.filter((x) => x.id !== id));
      toast.success('Item removed');
    } catch {
      toast.error('Failed to remove item');
    }
  }
  const options = [...new Set([...categories, ...items.map((i) => i.category || 'Other')])];

  const dated = items.map((item) => ({ ...item, ...expiry(item, today) }));
  const soon = dated.filter((item) => item.soon).length;
  const expired = dated.filter((item) => item.expired).length;
  const selected = range === 'soon' && soon ? 'soon' : range === 'expired' && expired ? 'expired' : null;
  const visible = dated.filter(
    (item) =>
      (!selected || item[selected]) &&
      (filter === 'All' || (item.category || 'Other') === filter) &&
      item.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  function view(group) {
    setRange(selected === group ? null : group);
    setQuery('');
    setFilter('All');
  }
  return (
    <Page
      title="My pantry"
      kicker="Ingredient inventory"
      action={
        <div className="pantry-add">
          <div className="peek">
            <Mascot />
          </div>
          <ArrowFillButton onClick={() => setShow(true)}>Add item</ArrowFillButton>
        </div>
      }
    >
      <div className="stack">
        <AnimatePresence initial={false}>
          {[
            [soon, 'soon', Hourglass, 'expiring within the next 7 days.'],
            [expired, 'expired', CalendarX2, 'already expired.'],
          ].map(
            ([count, kind, Icon, message]) =>
              count > 0 && (
                <motion.aside
                  key={kind}
                  className={'useSoon split ' + kind}
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <div className="row">
                    <Icon aria-hidden size={21} />
                    <strong>
                      {count} {count === 1 ? 'ingredient is' : 'ingredients are'} {message}
                    </strong>
                  </div>
                  <button className="chip" aria-pressed={selected === kind} onClick={() => view(kind)}>
                    {selected === kind ? 'Show all' : 'View items'}
                  </button>
                </motion.aside>
              ),
          )}
        </AnimatePresence>
        <SearchBox placeholder="Search ingredients" value={query} onChange={setQuery} />
        <Choices options={['All', ...options]} selected={filter} onChange={setFilter} />
        {status === 'loading' ? (
          <Loading />
        ) : status === 'failed' ? (
          <Empty>
            Couldn’t load your pantry.{' '}
            <button className="text-link" onClick={reload}>
              Retry
            </button>
          </Empty>
        ) : !visible.length ? (
          <Empty icon={PackageOpen}>
            {items.length
              ? 'No ingredients match these filters.'
              : 'Add an ingredient to start tracking your pantry.'}
          </Empty>
        ) : (
          options.map((cat) => {
            const group = visible.filter((item) => (item.category || 'Other') === cat);
            const Icon = Object.hasOwn(categoryIcons, cat) ? categoryIcons[cat] : PackageOpen;
            return group.length ? (
              <section className="stock stack" key={cat}>
                <h2 className="row">
                  <Icon />
                  {cat} <small>{group.length}</small>
                </h2>
                <div className="stockList">
                  {group.map((item) => {
                    return (
                      <article key={item.id} className="panel split">
                        <div>
                          <h3>{item.name}</h3>
                          <p>{formatAmount(item.quantity, item.unit)}</p>
                          {item.label && (
                            <small
                              title={item.date}
                              className={item.expired ? 'danger' : item.soon ? 'rush' : ''}
                            >
                              {item.label}
                            </small>
                          )}
                          {Number(item.quantity) === 0 ? (
                            <p className="rush">Out of stock</p>
                          ) : (
                            (item.isRunningLow || item.is_running_low) && (
                              <p className="rush">Running low</p>
                            )
                          )}
                        </div>
                        <div className="row stock-actions">
                          <button
                            className="icon"
                            aria-label={'Edit quantity for ' + item.name}
                            onClick={() => setEditing(item)}
                          >
                            <Pencil />
                          </button>
                          <button
                            className="icon danger"
                            aria-label={'Delete ' + item.name}
                            onClick={() => remove(item.id)}
                          >
                            <Trash2 />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ) : null;
          })
        )}
      </div>
      {editing && (
        <QuantityEditor
          item={editing}
          onClose={() => setEditing(null)}
          onSave={(saved) => {
            setItems((list) => list.map((item) => (item.id === saved.id ? saved : item)));
            setEditing(null);
          }}
        />
      )}
      {show && (
        <ItemForm
          pantry
          categories={options}
          onClose={() => setShow(false)}
          onSuccess={() => {
            setShow(false);
            reload();
          }}
        />
      )}
    </Page>
  );
}
