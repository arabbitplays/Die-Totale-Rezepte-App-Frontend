import type {
  Item,
  LoginResult,
  Recipe,
  RecipeInput,
  ShoppingListEntry,
} from './types';

const TOKEN_KEY = 'token';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081'
).replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  sessionStorage.removeItem(TOKEN_KEY);
}

export function createBasicToken(username: string, password: string): string {
  const bytes = new TextEncoder().encode(`${username}:${password}`);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return `Basic ${btoa(binary)}`;
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  /** Send the stored session token with this request. */
  auth?: boolean;
  /** Send an explicit token instead of the stored one. */
  token?: string;
};

async function request<T>(
  path: string,
  { method = 'GET', body, auth = false, token }: RequestOptions = {},
): Promise<T> {
  const headers = new Headers();

  if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  const authToken = token ?? (auth ? getToken() : null);
  if (authToken) {
    headers.set('Authorization', authToken);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Server not reachable.');
  }

  const text = await response.text();

  if (!response.ok) {
    throw new ApiError(
      response.status,
      text.trim() || `Server error (${response.status})`,
    );
  }

  if (!text) {
    return undefined as T;
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiError(response.status, 'Invalid response from server.');
  }
}

function recipePath(name: string): string {
  return `/recipe/${encodeURIComponent(name)}`;
}

export const api = {
  getAllRecipeNames(): Promise<string[]> {
    return request<string[]>('/recipe/getAllNames');
  },

  async getRecipeByName(name: string): Promise<Recipe | null> {
    const recipe = await request<Recipe | undefined>(recipePath(name));
    return recipe ?? null;
  },

  saveRecipe(recipe: RecipeInput): Promise<void> {
    return request<void>('/recipe', {
      method: 'POST',
      body: recipe,
      auth: true,
    });
  },

  getAllItems(): Promise<Item[]> {
    return request<Item[]>('/item/getAllItems');
  },

  getShoppingList(): Promise<Item[]> {
    return request<Item[]>('/item/list');
  },

  addItemsToList(items: ShoppingListEntry[]): Promise<void> {
    return request<void>('/item/addItems', {
      method: 'PUT',
      body: items,
    });
  },

  removeItemsFromList(items: ShoppingListEntry[]): Promise<void> {
    return request<void>('/item/removeItems', {
      method: 'PUT',
      body: items,
    });
  },

  saveItem(item: Item): Promise<void> {
    return request<void>('/item', {
      method: 'POST',
      body: item,
      auth: true,
    });
  },

  async login(username: string, password: string): Promise<LoginResult> {
    const token = createBasicToken(username, password);

    try {
      return await request<LoginResult>('/login', {
        method: 'POST',
        body: {},
        token,
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        return { authenticated: false };
      }
      throw error;
    }
  },

  logout(): Promise<void> {
    return request<void>('/logout', { method: 'POST', auth: true });
  },
};
