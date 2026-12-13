import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import type { Item } from '../api/types';
import { Icon } from '../components/Icon';
import { useToast } from '../components/ToastProvider';
import { errorMessage, formatItem } from '../lib/format';

export function ShoppingListPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [selectedItems, setSelectedItems] = useState<Item[]>([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const notify = useToast();

  const loadData = useCallback(async () => {
    const [allItems, listItems] = await Promise.all([
      api.getAllItems(),
      api.getShoppingList(),
    ]);
    setItems(allItems);
    setSelectedItems(listItems);
  }, []);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    loadData()
      .catch((error) => {
        if (!cancelled) {
          notify(errorMessage(error), 'error');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [loadData, notify]);

  const filteredItems = useMemo(() => {
    const query = filter.trim().toLowerCase();
    if (!query) {
      return items;
    }
    return items.filter((item) => item.name.toLowerCase().includes(query));
  }, [filter, items]);

  async function changeList(item: Item, mode: 'add' | 'remove') {
    if (busy[item.name]) {
      return;
    }

    setBusy((current) => ({ ...current, [item.name]: true }));

    try {
      const entry = { name: item.name, amount: item.amount };
      if (mode === 'add') {
        await api.addItemsToList([entry]);
      } else {
        await api.removeItemsFromList([entry]);
      }
      setSelectedItems(await api.getShoppingList());
    } catch (error) {
      notify(errorMessage(error), 'error');
    } finally {
      setBusy((current) => {
        const next = { ...current };
        delete next[item.name];
        return next;
      });
    }
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Shopping List</h1>
          <p className="subtitle">
            Tap an item to move it between your list and the pantry.
          </p>
        </div>
      </div>

      <section className="card">
        <div className="section-head">
          <h2>Your list</h2>
          <span className="pill">
            {selectedItems.length} {selectedItems.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {loading ? (
          <p className="muted">Loading shopping list…</p>
        ) : selectedItems.length === 0 ? (
          <p className="empty">
            Your list is empty. Select an item below to add it.
          </p>
        ) : (
          <div className="item-grid">
            {selectedItems.map((item) => (
              <button
                key={item.name}
                type="button"
                className="tile tile-selected"
                disabled={busy[item.name]}
                onClick={() => void changeList(item, 'remove')}
                title={`Remove ${item.name} from list`}
              >
                {formatItem(item)}
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <div className="section-head">
          <h2>All items</h2>
          <span className="muted">{filteredItems.length} available</span>
        </div>

        <div className="search-field">
          <Icon name="search" size={18} />
          <input
            className="input"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Search items"
            aria-label="Search items"
          />
        </div>

        {loading ? (
          <p className="muted">Loading items…</p>
        ) : filteredItems.length === 0 ? (
          <p className="empty">No items match your search.</p>
        ) : (
          <div className="item-grid">
            {filteredItems.map((item) => (
              <button
                key={item.name}
                type="button"
                className="tile tile-primary"
                disabled={busy[item.name]}
                onClick={() => void changeList(item, 'add')}
                title={`Add ${item.name} to list`}
              >
                {formatItem(item)}
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
