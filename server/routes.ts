import { Router } from 'express';
import { scanImage, ScanError, type ImageType, type ScanMode } from './scan.js';
import { ingredients, recipes, type Diet, type Recipe } from './data.js';

export const apiRouter = Router();

const staples = new Set(ingredients.filter((i) => i.staple).map((i) => i.id));
const MAX_MISSING = 3;

export interface MatchRequest {
  ingredients: string[];
  diet?: Diet | null;
  maxTime?: number | null;
  /** Se true, sale/olio/pepe si considerano già disponibili */
  pantry?: boolean;
}

export interface MatchResult {
  recipe: Recipe;
  have: string[];
  missing: string[];
  /** Percentuale degli ingredienti necessari già disponibili (0-100) */
  score: number;
}

function fitsDiet(recipe: Recipe, diet: Diet | null | undefined): boolean {
  if (!diet) return true;
  return recipe.diets.includes(diet);
}

export function matchRecipes(req: MatchRequest): MatchResult[] {
  const pantry = req.pantry ?? true;
  const have = new Set(req.ingredients);
  if (pantry) staples.forEach((s) => have.add(s));

  const results: MatchResult[] = [];
  for (const recipe of recipes) {
    if (!fitsDiet(recipe, req.diet)) continue;
    if (req.maxTime && recipe.time > req.maxTime) continue;

    const required = recipe.ingredients.filter((i) => !i.optional).map((i) => i.id);
    const haveReq = required.filter((id) => have.has(id));
    const missing = required.filter((id) => !have.has(id));
    // Serve almeno un ingrediente "vero" (non di dispensa) fornito dall'utente
    const userHits = recipe.ingredients.filter((i) => !staples.has(i.id) && req.ingredients.includes(i.id));
    if (userHits.length === 0 || missing.length > MAX_MISSING) continue;

    results.push({
      recipe,
      have: recipe.ingredients.filter((i) => have.has(i.id)).map((i) => i.id),
      missing,
      score: Math.round((haveReq.length / required.length) * 100),
    });
  }

  return results.sort(
    (a, b) => a.missing.length - b.missing.length || b.score - a.score || a.recipe.time - b.recipe.time,
  );
}

apiRouter.get('/ingredients', (_req, res) => {
  res.json(ingredients);
});

apiRouter.get('/recipes/:id', (req, res) => {
  const recipe = recipes.find((r) => r.id === req.params.id);
  if (!recipe) {
    res.status(404).json({ error: 'Ricetta non trovata' });
    return;
  }
  res.json(recipe);
});

apiRouter.post('/recipes/match', (req, res) => {
  const body = req.body as Partial<MatchRequest>;
  if (!Array.isArray(body?.ingredients)) {
    res.status(400).json({ error: 'ingredients deve essere un array' });
    return;
  }
  res.json(
    matchRecipes({
      ingredients: body.ingredients.filter((x): x is string => typeof x === 'string'),
      diet: body.diet ?? null,
      maxTime: typeof body.maxTime === 'number' ? body.maxTime : null,
      pantry: body.pantry ?? true,
    }),
  );
});

const IMAGE_TYPES: ImageType[] = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/**
 * Riconosce gli ingredienti in una foto.
 * Body: { image: "data:image/jpeg;base64,...", mode?: "frigo" | "scontrino" }
 */
apiRouter.post('/scan', async (req, res) => {
  const { image, mode: rawMode } = (req.body ?? {}) as { image?: unknown; mode?: unknown };
  const mode: ScanMode = rawMode === 'scontrino' ? 'scontrino' : 'frigo';
  const m = typeof image === 'string' ? /^data:(image\/[a-z]+);base64,(.+)$/.exec(image) : null;
  if (!m || !IMAGE_TYPES.includes(m[1] as ImageType)) {
    res.status(400).json({ error: 'Immagine non valida (servono JPEG, PNG, WebP o GIF).' });
    return;
  }
  try {
    res.json({ items: await scanImage(m[2], m[1] as ImageType, mode) });
  } catch (err) {
    if (err instanceof ScanError) {
      res.status(err.status).json({ error: err.message });
    } else {
      console.error(err);
      res.status(502).json({ error: 'Il servizio di riconoscimento non è raggiungibile.' });
    }
  }
});
