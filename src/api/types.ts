export type Item = {
  name: string;
  unitString: string;
  amount: number;
  fresh: boolean;
};

export type ShoppingListEntry = {
  name: string;
  amount: number;
};

export type RecipeItemSnapshot = {
  name: string;
  defaultUnit: string;
  defaultAmount: number;
  fresh: boolean;
};

export type RecipeIngredient = {
  item: RecipeItemSnapshot;
  amount: number;
  unit: string;
};

export type Recipe = {
  name: string;
  ingredients: RecipeIngredient[];
  prep: string[];
  process: string[];
  notes: string[];
};

export type RecipeInput = {
  name: string;
  ingredients: {
    name: string;
    amount: number;
    unit: string;
  }[];
  prep: string[];
  process: string[];
  notes: string[];
};

export type LoginResult = {
  authenticated: boolean;
  name?: string | null;
};
