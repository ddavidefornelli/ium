// Tipi condivisi con il server (server/data.ts e server/routes.ts)

export type Diet = 'vegetariana' | 'vegana' | 'senza-glutine';

export interface Ingredient {
  id: string;
  name: string;
  emoji: string;
  staple?: boolean;
  popular?: boolean;
  aliases?: string[];
}

export interface RecipeIngredient {
  id: string;
  qty?: number;
  unit?: string;
  optional?: boolean;
}

export interface Step {
  text: string;
  timer?: number;
}

export interface DishIcon {
  base: 'plate' | 'bowl' | 'pan' | 'pot' | 'tray' | 'board' | 'glass' | 'mug';
  kind: string;
  food: string;
  accents?: string[];
  garnish?: boolean;
}

export interface Recipe {
  id: string;
  name: string;
  emoji: string;
  icon: DishIcon;
  description: string;
  time: number;
  difficulty: 'Facile' | 'Media';
  servings: number;
  diets: Diet[];
  ingredients: RecipeIngredient[];
  steps: Step[];
}

export interface MatchResult {
  recipe: Recipe;
  have: string[];
  missing: string[];
  score: number;
}

export interface MatchRequest {
  ingredients: string[];
  diet: Diet | null;
  maxTime: number | null;
  pantry: boolean;
}

const OFFLINE = 'Connessione assente. Controlla la rete e riprova.';

/** Come fetch, ma se manca la rete l'errore dice cosa fare (non "Failed to fetch"). */
async function safeFetch(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch {
    throw new Error(OFFLINE);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await safeFetch(url, init);
  if (res.status === 404) throw new Error('Questa ricetta non esiste più. Torna indietro e scegline un’altra.');
  if (!res.ok) throw new Error('Il servizio non risponde. Riprova tra qualche istante.');
  return (await res.json()) as T;
}

export const getIngredients = () => request<Ingredient[]>('/api/ingredients');

export const getRecipe = (id: string) => request<Recipe>(`/api/recipes/${encodeURIComponent(id)}`);

export const matchRecipes = (body: MatchRequest) =>
  request<MatchResult[]>('/api/recipes/match', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

export type ScanMode = 'frigo' | 'scontrino';

export interface ScanItem {
  /** Id del catalogo, oppure "altro" */
  id: string;
  name: string;
  confidence: 'alta' | 'media' | 'bassa';
}

export async function scanPhoto(image: string, mode: ScanMode): Promise<ScanItem[]> {
  const res = await safeFetch('/api/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image, mode }),
  });
  const body = (await res.json().catch(() => ({}))) as { items?: ScanItem[]; error?: string };
  if (!res.ok || !body.items) throw new Error(body.error ?? 'Il riconoscimento non risponde. Riprova tra qualche istante.');
  return body.items;
}
