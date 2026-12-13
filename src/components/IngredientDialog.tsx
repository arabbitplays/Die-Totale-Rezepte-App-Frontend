import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api/client';
import type { RecipeIngredient } from '../api/types';
import { errorMessage, formatItem } from '../lib/format';
import { Icon } from './Icon';
import { Modal } from './Modal';
import { useToast } from './ToastProvider';

type DialogItem = {
  key: string;
  name: string;
  unitString: string;
  amount: number;
  fresh: boolean;
};

type IngredientDialogProps = {
  ingredients: RecipeIngredient[];
  onClose: () => void;
};

export function IngredientDialog({
  ingredients,
  onClose,
}: IngredientDialogProps) {
  const notify = useToast();
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const autoAdded = useRef(false);

  const items = useMemo<DialogItem[]>(
    () =>
      ingredients.map((ingredient, index) => ({
        key: `${index}-${ingredient.item.name}`,
        name: ingredient.item.name,
        unitString: ingredient.unit,
        amount: ingredient.amount,
        fresh: ingredient.item.fresh,
      })),
    [ingredients],
  );

  const freshItems = useMemo(() => items.filter((item) => item.fresh), [items]);
  const otherItems = useMemo(() => items.filter((item) => !item.fresh), [items]);

  useEffect(() => {
    if (autoAdded.current) {
      return;
    }
    autoAdded.current = true;

    if (freshItems.length === 0) {
      return;
    }

    const freshKeys = freshItems.map((item) => item.key);
    setSelected((current) => {
      const next = { ...current };
      for (const key of freshKeys) {
        next[key] = true;
      }
      return next;
    });

    api
      .addItemsToList(
        freshItems.map((item) => ({ name: item.name, amount: item.amount })),
      )
      .catch((error) => {
        setSelected((current) => {
          const next = { ...current };
          for (const key of freshKeys) {
            next[key] = false;
          }
          return next;
        });
        notify(`Fresh ingredients: ${errorMessage(error)}`, 'error');
      });
  }, [freshItems, notify]);

  async function toggleItem(item: DialogItem) {
    if (busy[item.key]) {
      return;
    }

    const isSelected = selected[item.key] === true;
    setBusy((current) => ({ ...current, [item.key]: true }));

    try {
      const entry = { name: item.name, amount: item.amount };
      if (isSelected) {
        await api.removeItemsFromList([entry]);
      } else {
        await api.addItemsToList([entry]);
      }
      setSelected((current) => ({ ...current, [item.key]: !isSelected }));
    } catch (error) {
      notify(errorMessage(error), 'error');
    } finally {
      setBusy((current) => {
        const next = { ...current };
        delete next[item.key];
        return next;
      });
    }
  }

  function renderGroup(title: string, group: DialogItem[]) {
    if (group.length === 0) {
      return null;
    }

    return (
      <div className="dialog-group">
        <h3>{title}</h3>
        <div className="item-grid">
          {group.map((item) => {
            const isSelected = selected[item.key] === true;
            return (
              <button
                key={item.key}
                type="button"
                className={`tile ${isSelected ? 'tile-selected' : 'tile-primary'}`}
                disabled={busy[item.key]}
                onClick={() => void toggleItem(item)}
              >
                {formatItem(item)}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <Modal
      title="Add to shopping list"
      onClose={onClose}
      footer={
        <button type="button" className="button button-primary" onClick={onClose}>
          <Icon name="check" size={18} />
          Done
        </button>
      }
    >
      <p className="muted dialog-hint">
        Fresh ingredients are added automatically. Tap an item to toggle it.
      </p>

      {items.length === 0 ? (
        <p className="empty">This recipe has no ingredients.</p>
      ) : (
        <>
          {renderGroup('Fresh ingredients', freshItems)}
          {renderGroup('Pantry items', otherItems)}
        </>
      )}
    </Modal>
  );
}
