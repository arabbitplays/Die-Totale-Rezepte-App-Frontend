import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import type { Recipe } from '../api/types';
import { CollapsibleSection } from '../components/CollapsibleSection';
import { Icon } from '../components/Icon';
import { IngredientDialog } from '../components/IngredientDialog';
import { errorMessage, formatItem } from '../lib/format';

export function RecipePage() {
  const { name } = useParams<{ name: string }>();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    if (!name) {
      setRecipe(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setRecipe(null);

    api
      .getRecipeByName(name)
      .then((loadedRecipe) => {
        if (!cancelled) {
          setRecipe(loadedRecipe);
        }
      })
      .catch((requestError) => {
        if (!cancelled) {
          setError(errorMessage(requestError));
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
  }, [name]);

  if (loading) {
    return <p className="muted">Loading recipe…</p>;
  }

  if (error) {
    return (
      <div className="card">
        <h1>Could not load recipe</h1>
        <p className="error-text">{error}</p>
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="card empty-state">
        <h1>Recipe not found</h1>
        <p className="muted">This recipe does not exist (anymore).</p>
        <Link className="button button-primary" to="/">
          Back to shopping list
        </Link>
      </div>
    );
  }

  const sections = [
    { title: 'Preparation', lines: recipe.prep },
    { title: 'Process', lines: recipe.process },
    { title: 'Notes', lines: recipe.notes },
  ];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{recipe.name}</h1>
          <p className="subtitle">
            {recipe.ingredients.length}{' '}
            {recipe.ingredients.length === 1 ? 'ingredient' : 'ingredients'}
          </p>
        </div>

        <button
          type="button"
          className="button button-warn"
          onClick={() => setDialogOpen(true)}
          disabled={recipe.ingredients.length === 0}
        >
          <Icon name="plus" size={18} />
          Add to list
        </button>
      </div>

      <CollapsibleSection title="Ingredients" defaultOpen>
        {recipe.ingredients.length === 0 ? (
          <p className="muted">No ingredients listed.</p>
        ) : (
          <ul className="plain-list">
            {recipe.ingredients.map((ingredient, index) => (
              <li key={`${index}-${ingredient.item.name}`}>
                <span className="ingredient-name">
                  {formatItem({
                    name: ingredient.item.name,
                    amount: ingredient.amount,
                    unitString: ingredient.unit,
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CollapsibleSection>

      {sections.map((section) => (
        <CollapsibleSection key={section.title} title={section.title}>
          {section.lines.length === 0 ? (
            <p className="muted">Nothing here yet.</p>
          ) : (
            <ul className="bullet-list">
              {section.lines.map((line, index) => (
                <li key={`${section.title}-${index}`}>{line || '…'}</li>
              ))}
            </ul>
          )}
        </CollapsibleSection>
      ))}

      {dialogOpen && (
        <IngredientDialog
          ingredients={recipe.ingredients}
          onClose={() => setDialogOpen(false)}
        />
      )}
    </div>
  );
}
