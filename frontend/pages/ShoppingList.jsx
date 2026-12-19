import { Skeleton, LoadError } from '../components/Loading';
import { formatAmount } from '../components/ingredients';
import ArrowFillButton from '../components/ArrowFillButton';
import { useEffect, useState } from 'react';
import { ShoppingBasket, Trash2, Check, ArrowUpRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { Page, Empty } from '../components/Kitchen';
import ItemForm from '../components/ItemForm';
import { categories } from '../components/inventory';
import toast from 'react-hot-toast';
import api from '../services/api';
import './inventory.css';
export default function ShoppingList() {
  const [failed, setFailed] = useState(false);
  const [groupedItems, setGroupedItems] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadShoppingList();
  }, []);

  const loadShoppingList = async () => {
    setLoading(true);
    setFailed(false);
    try {
      const response = await api.get('/shopping-list/grouped');
      const groups = response.data?.data;
      if (
        !Array.isArray(groups) ||
        !groups.every((group) => Array.isArray(group?.items) && group.items.every((item) => item?.id != null))
      ) {
        throw new Error('Invalid shopping list response');
      }
      setGroupedItems(groups);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleChecked = async (item) => {
    try {
      await api.patch(`/shopping-list/update/${item.id}`, {
        is_checked: !item.is_checked,
      });
      loadShoppingList();
    } catch {
      toast.error('Failed to update item');
    }
  };

  const handleDeleteItem = async (id) => {
    if (!confirm('Remove this item?')) return;
    try {
      await api.delete(`/shopping-list/delete/${id}`);
      loadShoppingList();
      toast.success('Item removed');
    } catch {
      toast.error('Failed to remove item');
    }
  };

  const handleAddToPantry = async () => {
    if (!confirm('Add all checked items to pantry?')) return;
    try {
      await api.post('/shopping-list/move-to-pantry');
      toast.success('Items moved to pantry!');
      loadShoppingList();
    } catch {
      toast.error('Failed to move items to pantry');
    }
  };

  const totalCount = groupedItems.reduce((acc, group) => acc + group.items.length, 0);
  const checkedCount = groupedItems.reduce(
    (acc, group) => acc + group.items.filter((i) => i.is_checked).length,
    0,
  );

  return (
    <Page
      title="Shopping list"
      kicker="Grocery run"
      action={<ArrowFillButton onClick={() => setShowAddModal(true)}> Add new item</ArrowFillButton>}
    >
      {failed && <LoadError label="your shopping list" retry={loadShoppingList} />}
      {loading && !totalCount ? (
        <Skeleton type="shopping-list" />
      ) : failed && !totalCount ? null : (
        <div className="grocery">
          <aside className="panel stack">
            <ShoppingBasket size={36} />
            <h2>
              {checkedCount} of {totalCount} checked
            </h2>
            <progress max={totalCount || 1} value={checkedCount} aria-label="Shopping completion" />
            <ArrowFillButton disabled={!checkedCount || loading} onClick={handleAddToPantry}>
              Move to pantry ({checkedCount})
            </ArrowFillButton>
          </aside>
          <div className="stack" aria-busy={loading}>
            {!totalCount ? (
              <Empty icon={ShoppingBasket}>Your shopping list is empty.</Empty>
            ) : (
              groupedItems.map((group) => (
                <section className="panel stack" key={group.category}>
                  <h2>{group.category}</h2>
                  {group.items.map((item) => (
                    <article key={item.id} className="groceries row">
                      <button
                        role="checkbox"
                        disabled={loading}
                        className="row"
                        aria-checked={item.is_checked}
                        onClick={() => handleToggleChecked(item)}
                      >
                        <span className="box">
                          {item.is_checked && (
                            <motion.span initial={{ scale: 0.4 }} animate={{ scale: 1 }}>
                              <Check size={17} />
                            </motion.span>
                          )}
                        </span>
                        <span>
                          <strong>{item.ingredient_name}</strong>
                          <small>{formatAmount(item.quantity, item.unit)}</small>
                        </span>
                      </button>
                      <div className="shops row">
                        {[
                          ['Blinkit', 'https://blinkit.com/s/?q='],
                          ['Zepto', 'https://www.zeptonow.com/search?query='],
                        ].map(([shop, url]) => (
                          <a
                            key={shop}
                            className="text-link"
                            href={url + encodeURIComponent(item.ingredient_name)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {shop}
                            <ArrowUpRight />
                          </a>
                        ))}
                      </div>
                      <button
                        className="icon danger"
                        aria-label={'Delete ' + item.ingredient_name}
                        onClick={() => handleDeleteItem(item.id)}
                      >
                        <Trash2 />
                      </button>
                    </article>
                  ))}
                </section>
              ))
            )}
          </div>
        </div>
      )}
      {showAddModal && (
        <ItemForm
          categories={categories}
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false);
            loadShoppingList();
          }}
        />
      )}
    </Page>
  );
}
