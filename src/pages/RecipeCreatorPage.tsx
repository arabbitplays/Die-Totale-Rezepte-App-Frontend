import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { api } from '../api/client';
import type { Item } from '../api/types';
import { Autocomplete } from '../components/Autocomplete';
import { Icon } from '../components/Icon';
import { useRecipeList } from '../components/RecipeListProvider';
import { useToast } from '../components/ToastProvider';
import { errorMessage } from '../lib/format';

type IngredientDraft = {
  key: number;
  name: string;
  amount: string;
  unit: string;
  fresh: boolean;
};

type SectionKey = 'prep' | 'process' | 'notes';
type Sections = Record<SectionKey, string[]>;
type TabKey = 'items' | SectionKey;

const TABS: { key: TabKey; label: string }[] = [
  { key: 'items', label: 'Items' },
  { key: 'prep', label: 'Preparation' },
  { key: 'process', label: 'Process' },
  { key: 'notes', label: 'Notes' },
];

function emptySections(): Sections {
  return { prep: [], process: [], notes: [] };
}

export function RecipeCreatorPage() {
  const { names, reload: reloadRecipes } = useRecipeList();
  const notify = useToast();
  const [items, setItems] = useState<Item[]>([]);
  const [selectedRecipe, setSelectedRecipe] = useState('');
  const [name, setName] = useState('');
  const [ingredients, setIngredients] = useState<IngredientDraft[]>([]);
  const [sections, setSections] = useState<Sections>(emptySections);
  const [tab, setTab] = useState<TabKey>('items');
  const [saving, setSaving] = useState(false);
  const [loadingRecipe, setLoadingRecipe] = useState(false);
  const nextIngredientKey = useRef(1);

  const itemsByName = useMemo(
    () => new Map(items.map((item) => [item.name, item])),
    [items],
  );
  const itemNames = useMemo(() => items.map((item) => item.name), [items]);

  const refreshItems = useCallback(async () => {
    setItems(await api.getAllItems());
  }, []);

  useEffect(() => {
    let cancelled = false;

    api
      .getAllItems()
      .then((loadedItems) => {
        if (!cancelled) {
          setItems(loadedItems);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          notify(errorMessage(error), 'error');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [notify]);

  function resetForm() {
    setSelectedRecipe('');
    setName('');
    setIngredients([]);
    setSections(emptySections());
    setTab('items');
  }

  async function selectRecipe(recipeName: string) {
    setSelectedRecipe(recipeName);

    if (!recipeName) {
      resetForm();
      return;
    }

    setLoadingRecipe(true);
    try {
      const recipe = await api.getRecipeByName(recipeName);
      if (!recipe) {
        notify('Recipe not found.', 'error');
        return;
      }

      setName(recipe.name);
      setIngredients(
        recipe.ingredients.map((ingredient) => ({
          key: nextIngredientKey.current++,
          name: ingredient.item.name,
          amount: String(ingredient.amount),
          unit: ingredient.unit,
          fresh: ingredient.item.fresh,
        })),
      );
      setSections({
        prep: [...recipe.prep],
        process: [...recipe.process],
        notes: [...recipe.notes],
      });
      setTab('items');
    } catch (error) {
      notify(errorMessage(error), 'error');
    } finally {
      setLoadingRecipe(false);
    }
  }

  function addIngredient() {
    setIngredients((current) => [
      ...current,
      {
        key: nextIngredientKey.current++,
        name: '',
        amount: '',
        unit: '',
        fresh: false,
      },
    ]);
  }

  function updateIngredient(key: number, patch: Partial<IngredientDraft>) {
    setIngredients((current) =>
      current.map((ingredient) =>
        ingredient.key === key ? { ...ingredient, ...patch } : ingredient,
      ),
    );
  }

  function selectIngredientItem(key: number, itemName: string) {
    const item = itemsByName.get(itemName);

    if (!item) {
      updateIngredient(key, {
        name: '',
        amount: '',
        unit: '',
        fresh: false,
      });
      return;
    }

    updateIngredient(key, {
      name: item.name,
      amount: String(item.amount),
      unit: item.unitString,
      fresh: item.fresh,
    });
  }

  function removeIngredient(key: number) {
    setIngredients((current) =>
      current.filter((ingredient) => ingredient.key !== key),
    );
  }

  function updateSteps(
    section: SectionKey,
    update: (lines: string[]) => string[],
  ) {
    setSections((current) => ({
      ...current,
      [section]: update(current[section]),
    }));
  }

  function addStep(section: SectionKey) {
    updateSteps(section, (lines) => [...lines, '']);
  }

  function setStep(section: SectionKey, index: number, value: string) {
    updateSteps(section, (lines) =>
      lines.map((line, lineIndex) => (lineIndex === index ? value : line)),
    );
  }

  function removeStep(section: SectionKey, index: number) {
    updateSteps(section, (lines) =>
      lines.filter((_, lineIndex) => lineIndex !== index),
    );
  }

  async function saveRecipe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = name.trim();
    if (!trimmedName) {
      notify('Recipe name must not be empty.', 'error');
      return;
    }

    if (ingredients.some((ingredient) => !ingredient.name)) {
      notify('Select an item for every ingredient.', 'error');
      return;
    }

    setSaving(true);
    try {
      await api.saveRecipe({
        name: trimmedName,
        ingredients: ingredients.map((ingredient) => ({
          name: ingredient.name,
          amount: Number(ingredient.amount) || 0,
          unit: ingredient.unit,
        })),
        prep: sections.prep,
        process: sections.process,
        notes: sections.notes,
      });

      notify(selectedRecipe ? 'Recipe updated.' : 'Recipe added.', 'success');
      resetForm();
      await reloadRecipes();
    } catch (error) {
      notify(errorMessage(error), 'error');
    } finally {
      setSaving(false);
    }
  }

  function renderIngredients() {
    return (
      <>
        <div className="editor-toolbar">
          <button
            type="button"
            className="button button-primary"
            onClick={addIngredient}
          >
            <Icon name="plus" size={18} />
            Add Ingredient
          </button>
        </div>

        {ingredients.length === 0 ? (
          <p className="empty">No ingredients yet. Add the first one.</p>
        ) : (
          <div className="ingredient-list">
            {ingredients.map((ingredient) => (
              <div className="ingredient-row" key={ingredient.key}>
                <div className="ingredient-select">
                  <Autocomplete
                    value={ingredient.name}
                    options={itemNames}
                    onChange={(value) =>
                      selectIngredientItem(ingredient.key, value)
                    }
                    placeholder="Select ingredient"
                    ariaLabel="Ingredient"
                  />
                </div>

                {ingredient.name && (
                  <>
                    <label className="compact-field">
                      <span>Amount</span>
                      <input
                        className="input"
                        type="number"
                        step="any"
                        value={ingredient.amount}
                        onChange={(event) =>
                          updateIngredient(ingredient.key, {
                            amount: event.target.value,
                          })
                        }
                      />
                    </label>

                    <label className="compact-field">
                      <span>Unit</span>
                      <input
                        className="input"
                        value={ingredient.unit}
                        onChange={(event) =>
                          updateIngredient(ingredient.key, {
                            unit: event.target.value,
                          })
                        }
                      />
                    </label>
                  </>
                )}

                <button
                  type="button"
                  className="icon-button icon-button-quiet ingredient-remove"
                  aria-label={`Remove ${ingredient.name || 'ingredient'}`}
                  onClick={() => removeIngredient(ingredient.key)}
                >
                  <Icon name="x" size={18} />
                </button>
              </div>
            ))}
          </div>
        )}
      </>
    );
  }

  function renderSteps(section: SectionKey) {
    const lines = sections[section];

    return (
      <>
        <div className="editor-toolbar">
          <button
            type="button"
            className="button button-primary"
            onClick={() => addStep(section)}
          >
            <Icon name="plus" size={18} />
            Add Step
          </button>
        </div>

        {lines.length === 0 ? (
          <p className="empty">No steps yet.</p>
        ) : (
          <div className="step-list">
            {lines.map((line, index) => (
              <div className="step-row" key={index}>
                <textarea
                  className="textarea"
                  rows={2}
                  value={line}
                  onChange={(event) =>
                    setStep(section, index, event.target.value)
                  }
                  placeholder="Use __Item name__ to insert an ingredient"
                />
                <button
                  type="button"
                  className="icon-button icon-button-quiet"
                  aria-label={`Remove step ${index + 1}`}
                  onClick={() => removeStep(section, index)}
                >
                  <Icon name="x" size={18} />
                </button>
              </div>
            ))}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Recipe Creator</h1>
          <p className="subtitle">
            Add or update recipes and the items they reference.
          </p>
        </div>
      </div>

      <div className="creator-grid">
        <form className="card creator-card" onSubmit={saveRecipe}>
          <div className="field">
            <label htmlFor="recipe-to-update">Recipe to update</label>
            <select
              id="recipe-to-update"
              className="input select"
              value={selectedRecipe}
              onChange={(event) => void selectRecipe(event.target.value)}
              disabled={loadingRecipe}
            >
              <option value="">None</option>
              {names.map((recipeName) => (
                <option key={recipeName} value={recipeName}>
                  {recipeName}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="recipe-name">Name</label>
            <input
              id="recipe-name"
              className="input"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          <div className="tabs" role="tablist" aria-label="Recipe sections">
            {TABS.map((entry) => (
              <button
                key={entry.key}
                type="button"
                role="tab"
                aria-selected={tab === entry.key}
                className={`tab${tab === entry.key ? ' is-active' : ''}`}
                onClick={() => setTab(entry.key)}
              >
                {entry.label}
              </button>
            ))}
          </div>

          {loadingRecipe ? (
            <p className="muted">Loading recipe…</p>
          ) : tab === 'items' ? (
            renderIngredients()
          ) : (
            renderSteps(tab)
          )}

          <div className="form-actions">
            <button
              type="submit"
              className="button button-warn"
              disabled={saving || loadingRecipe}
            >
              {saving
                ? 'Saving…'
                : selectedRecipe
                  ? 'Update recipe'
                  : 'Add recipe'}
            </button>
          </div>
        </form>

        <ItemEditor items={items} onItemsChanged={refreshItems} />
      </div>
    </div>
  );
}

function ItemEditor({
  items,
  onItemsChanged,
}: {
  items: Item[];
  onItemsChanged: () => Promise<void>;
}) {
  const notify = useToast();
  const [editName, setEditName] = useState('');
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('1');
  const [unit, setUnit] = useState('');
  const [fresh, setFresh] = useState(true);
  const [saving, setSaving] = useState(false);

  const itemNames = useMemo(() => items.map((item) => item.name), [items]);

  function resetItem() {
    setEditName('');
    setName('');
    setAmount('1');
    setUnit('');
    setFresh(true);
  }

  function selectItem(itemName: string) {
    setEditName(itemName);

    const item = items.find((entry) => entry.name === itemName);
    if (!item) {
      resetItem();
      return;
    }

    setName(item.name);
    setAmount(String(item.amount));
    setUnit(item.unitString);
    setFresh(item.fresh);
  }

  async function saveItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = name.trim();
    if (!trimmedName) {
      notify('Item name must not be empty.', 'error');
      return;
    }

    setSaving(true);
    try {
      await api.saveItem({
        name: trimmedName,
        unitString: unit,
        amount: Number(amount) || 0,
        fresh,
      });
      notify(editName ? 'Item updated.' : 'Item added.', 'success');
      resetItem();
      await onItemsChanged();
    } catch (error) {
      notify(errorMessage(error), 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card creator-card" onSubmit={saveItem}>
      <div className="card-title">
        <h2>Item Creator</h2>
        <p className="muted">Items are the building blocks of recipes.</p>
      </div>

      <div className="field">
        <label>Edit existing item</label>
        <Autocomplete
          value={editName}
          options={itemNames}
          onChange={selectItem}
          placeholder="Search items"
          ariaLabel="Edit existing item"
        />
      </div>

      <div className="field">
        <label htmlFor="item-name">Name</label>
        <input
          id="item-name"
          className="input"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </div>

      <div className="form-grid">
        <div className="field">
          <label htmlFor="item-amount">Default Amount</label>
          <input
            id="item-amount"
            className="input"
            type="number"
            step="any"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="item-unit">Default Unit</label>
          <input
            id="item-unit"
            className="input"
            value={unit}
            onChange={(event) => setUnit(event.target.value)}
          />
        </div>
      </div>

      <label className="checkbox">
        <input
          type="checkbox"
          checked={fresh}
          onChange={(event) => setFresh(event.target.checked)}
        />
        Is Fresh
      </label>

      <div className="form-actions">
        <button
          type="submit"
          className="button button-warn"
          disabled={saving}
        >
          {saving ? 'Saving…' : editName ? 'Update item' : 'Add item'}
        </button>

        {(editName || name || unit || amount !== '1' || !fresh) && (
          <button
            type="button"
            className="button button-ghost"
            onClick={resetItem}
          >
            New item
          </button>
        )}
      </div>
    </form>
  );
}
