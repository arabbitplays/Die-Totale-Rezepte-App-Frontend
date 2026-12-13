import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from '../api/client';
import { errorMessage } from '../lib/format';

type RecipeListContextValue = {
  names: string[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
};

const RecipeListContext = createContext<RecipeListContextValue | null>(null);

export function RecipeListProvider({ children }: { children: ReactNode }) {
  const [names, setNames] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      setNames(await api.getAllRecipeNames());
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const value = useMemo<RecipeListContextValue>(
    () => ({ names, loading, error, reload }),
    [names, loading, error, reload],
  );

  return (
    <RecipeListContext.Provider value={value}>
      {children}
    </RecipeListContext.Provider>
  );
}

export function useRecipeList(): RecipeListContextValue {
  const context = useContext(RecipeListContext);
  if (!context) {
    throw new Error('useRecipeList must be used inside RecipeListProvider');
  }
  return context;
}
