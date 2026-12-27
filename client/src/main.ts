import '@fontsource/libre-baskerville/400.css';
import './style.css';
import { camera3d, logo3d, preloadIcons, receipt3d } from './icons3d';
import { dish3d } from './dishes3d';
import { playStepVideo, stopStepVideo } from './cookvideo';
import {
  getIngredients,
  getRecipe,
  matchRecipes,
  scanPhoto,
  type Diet,
  type ScanItem,
  type ScanMode,
  type Ingredient,
  type MatchResult,
  type Recipe,
} from './api';

/* ------------------------------------------------------------------ */
/* Stato                                                               */
/* ------------------------------------------------------------------ */

interface Prefs {
  diet: Diet | null;
  maxTime: number | null;
  pantry: boolean;
}

interface Saved {
  selected: string[];
  custom: Record<string, string>;
  prefs: Prefs;
}

const STORAGE_KEY = 'chefai:v1';

function load(): Saved {
  const fallback: Saved = { selected: [], custom: {}, prefs: { diet: null, maxTime: null, pantry: true } };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<Saved>;
    return {
      selected: parsed.selected ?? [],
      custom: parsed.custom ?? {},
      prefs: { ...fallback.prefs, ...parsed.prefs },
    };
  } catch {
    return fallback;
  }
}

const saved = load();

const state = {
  catalog: new Map<string, Ingredient>(),
  catalogList: [] as Ingredient[],
  selected: saved.selected,
  custom: saved.custom,
  prefs: saved.prefs,
  prefsOpen: false,
  query: '',
  results: null as MatchResult[] | null,
  resultsKey: '',
  filter: 'all' as 'all' | 'ready',
  recipes: new Map<string, Recipe>(),
  servings: new Map<string, number>(),
  cook: null as null | { id: string; step: number },
  timer: null as null | { step: number; total: number; left: number; running: boolean; handle: number | null },
  scan: null as null | {
    mode: ScanMode;
    status: 'loading' | 'review' | 'error';
    preview: string;
    image: string;
    items: ScanItem[];
    picked: Set<number>;
    error: string;
  },
  dialog: null as null | { kind: 'help' } | { kind: 'confirm'; title: string; text: string; ok: string; onOk: () => void },
};

function persist() {
  const data: Saved = { selected: state.selected, custom: state.custom, prefs: state.prefs };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

/* ------------------------------------------------------------------ */
/* Utility                                                             */
/* ------------------------------------------------------------------ */

const app = document.querySelector<HTMLDivElement>('#app')!;
const toastEl = document.querySelector<HTMLDivElement>('#toast')!;

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, ' ')
    .trim();
}

function slug(s: string): string {
  return 'custom-' + norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function ingName(id: string): string {
  return state.catalog.get(id)?.name ?? state.custom[id] ?? id;
}

let toastTimer = 0;
/** Messaggio breve. Con `undo` mostra "Annulla" e resta visibile più a lungo. */
function toast(msg: string, undo?: () => void) {
  toastEl.textContent = msg;
  toastEl.classList.toggle('with-action', !!undo);
  if (undo) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-action';
    btn.textContent = 'Annulla';
    btn.addEventListener('click', () => {
      toastEl.classList.remove('show');
      undo();
    });
    toastEl.append(btn);
  }
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), undo ? 10000 : 2200);
}

function haptic(ms = 10) {
  navigator.vibrate?.(ms);
}

const icon = {
  gallery:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><circle cx="9" cy="10" r="1.6" /><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5" /></svg>',
  help: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.8M12 16.6v.1" /></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>',
  minus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>',
  sliders: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z" fill="currentColor" stroke="none" /></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h3v14H8zM13 5h3v14h-3z" fill="currentColor" stroke="none" /></svg>',
  reset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4" /></svg>',
};

/* ------------------------------------------------------------------ */
/* Router (hash + history, così il tasto "indietro" del telefono funziona) */
/* ------------------------------------------------------------------ */

type Route =
  | { name: 'home' }
  | { name: 'results' }
  | { name: 'recipe'; id: string }
  | { name: 'cook'; id: string }
  | { name: 'done'; id: string };

function parseRoute(): Route {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'ricette') return { name: 'results' };
  if (parts[0] === 'ricetta' && parts[1]) return { name: 'recipe', id: decodeURIComponent(parts[1]) };
  if (parts[0] === 'cucina' && parts[1]) return { name: 'cook', id: decodeURIComponent(parts[1]) };
  if (parts[0] === 'fatto' && parts[1]) return { name: 'done', id: decodeURIComponent(parts[1]) };
  return { name: 'home' };
}

function go(hash: string, replace = false) {
  if (replace) history.replaceState({ app: true }, '', hash);
  else history.pushState({ app: true }, '', hash);
  render({ scrollTop: true });
}

/** Torna indietro nella cronologia se la pagina precedente è dell'app, altrimenti va al genitore logico. */
function back(parent: string) {
  if ((history.state as { app?: boolean } | null)?.app) history.back();
  else go(parent, true);
}

window.addEventListener('popstate', () => render({ scrollTop: true }));

/* ------------------------------------------------------------------ */
/* Logica ricette                                                      */
/* ------------------------------------------------------------------ */

function haveSet(): Set<string> {
  const s = new Set(state.selected);
  if (state.prefs.pantry) state.catalogList.filter((i) => i.staple).forEach((i) => s.add(i.id));
  return s;
}

function feasibility(recipe: Recipe) {
  const have = haveSet();
  const required = recipe.ingredients.filter((i) => !i.optional);
  const missing = required.filter((i) => !have.has(i.id)).map((i) => i.id);
  return { missing, have };
}

function matchKey(): string {
  return JSON.stringify([state.selected, state.prefs]);
}

async function ensureResults(): Promise<MatchResult[]> {
  const key = matchKey();
  if (state.results && state.resultsKey === key) return state.results;
  const results = await matchRecipes({
    ingredients: state.selected,
    diet: state.prefs.diet,
    maxTime: state.prefs.maxTime,
    pantry: state.prefs.pantry,
  });
  results.forEach((r) => state.recipes.set(r.recipe.id, r.recipe));
  state.results = results;
  state.resultsKey = key;
  return results;
}

async function ensureRecipe(id: string): Promise<Recipe> {
  const cached = state.recipes.get(id);
  if (cached) return cached;
  const r = await getRecipe(id);
  state.recipes.set(id, r);
  return r;
}

function formatQty(qty: number | undefined, unit: string | undefined, factor: number): string {
  if (qty === undefined) return 'q.b.';
  let q = qty * factor;
  if (unit === 'g' || unit === 'ml') q = q >= 50 ? Math.round(q / 10) * 10 : Math.round(q / 5) * 5 || Math.round(q);
  else q = Math.round(q * 2) / 2;
  if (q === 0) q = 0.5;
  const whole = Math.floor(q);
  const str = q % 1 === 0.5 ? (whole ? `${whole}½` : '½') : String(q);
  const unitLabel: Record<string, [string, string]> = {
    pz: ['', ''],
    cucchiai: ['cucchiaio', 'cucchiai'],
    spicchi: ['spicchio', 'spicchi'],
    fette: ['fetta', 'fette'],
    foglie: ['foglia', 'foglie'],
  };
  if (!unit || unit === 'pz') return str;
  if (unitLabel[unit]) return `${str} ${q <= 1 ? unitLabel[unit][0] : unitLabel[unit][1]}`;
  return `${str} ${unit}`;
}

const dietLabels: Record<Diet, string> = {
  vegetariana: 'Vegetariana',
  vegana: 'Vegana',
  'senza-glutine': 'Senza glutine',
};

/* ------------------------------------------------------------------ */
/* Schermata 1: ingredienti                                            */
/* ------------------------------------------------------------------ */

function searchMatches(q: string): Ingredient[] {
  const nq = norm(q);
  if (!nq) return [];
  const scored: Array<[number, Ingredient]> = [];
  for (const ing of state.catalogList) {
    if (state.selected.includes(ing.id)) continue;
    const names = [ing.name, ...(ing.aliases ?? [])].map(norm);
    let best = -1;
    for (const n of names) {
      if (n.startsWith(nq)) best = Math.max(best, 2);
      else if (n.includes(nq)) best = Math.max(best, 1);
    }
    if (best >= 0) scored.push([best, ing]);
  }
  return scored
    .sort((a, b) => b[0] - a[0] || Number(!!b[1].popular) - Number(!!a[1].popular) || a[1].name.localeCompare(b[1].name))
    .map(([, i]) => i)
    .slice(0, 6);
}

function suggestionsHtml(): string {
  const q = state.query.trim();
  if (!q) return '';
  const matches = searchMatches(q);
  const exact = matches.some((m) => norm(m.name) === norm(q));
  const items = matches
    .map(
      (m) => `<li><button type="button" class="sugg" data-action="add" data-id="${m.id}"><span>${esc(m.name)}</span>${icon.plus}</button></li>`,
    )
    .join('');
  const custom = exact
    ? ''
    : `<li><button type="button" class="sugg sugg-custom" data-action="add-custom"><span>Aggiungi “${esc(q)}”</span>${icon.plus}</button></li>`;
  return `<ul class="sugg-list" aria-label="Ingredienti trovati">${items}${custom}</ul>`;
}

function selectedHtml(): string {
  if (state.selected.length === 0) return `<p class="empty-line">Dispensa vuota</p>`;
  const chips = state.selected
    .map(
      (id) => `<button type="button" class="chip chip-on" data-action="remove" data-id="${esc(id)}" aria-label="Rimuovi ${esc(ingName(id))}">${esc(ingName(id))}<span class="chip-x">${icon.close}</span></button>`,
    )
    .join('');
  return `<div class="section-head">
      <h2>Dispensa <span class="count">${state.selected.length}</span></h2>
      <button type="button" class="link" data-action="clear">Svuota</button>
    </div>
    <div class="chips">${chips}</div>`;
}

function quickHtml(): string {
  const popular = state.catalogList.filter((i) => i.popular && !state.selected.includes(i.id));
  if (popular.length === 0) return '';
  return `<h2 class="section-title">Suggeriti</h2>
    <div class="chips">${popular
      .map((i) => `<button type="button" class="chip" data-action="add" data-id="${i.id}">${icon.plus}${esc(i.name)}</button>`)
      .join('')}</div>`;
}

function prefsSummary(): string {
  const p = state.prefs;
  const parts: string[] = [];
  if (p.diet) parts.push(dietLabels[p.diet]);
  if (p.maxTime) parts.push(`${p.maxTime} min`);
  if (!p.pantry) parts.push('senza sale/olio');
  return parts.join(' · ');
}

function seg<T extends string | number | null>(name: string, label: string, value: T, options: Array<[T, string]>, cols = options.length): string {
  return `<div class="seg" style="--cols:${cols}" role="radiogroup" aria-label="${label}">${options
    .map(
      ([v, label]) =>
        `<button type="button" role="radio" aria-checked="${v === value}" class="seg-btn${v === value ? ' on' : ''}" data-action="pref" data-pref="${name}" data-value="${v ?? ''}">${label}</button>`,
    )
    .join('')}</div>`;
}

function prefsHtml(): string {
  const p = state.prefs;
  const summary = prefsSummary();
  return `<section class="prefs${state.prefsOpen ? ' open' : ''}">
    <button type="button" class="prefs-toggle" data-action="toggle-prefs" aria-expanded="${state.prefsOpen}">
      <span class="prefs-text">Preferenze${summary ? `<small>${esc(summary)}</small>` : ''}</span>
      <span class="caret"></span>
    </button>
    <div class="prefs-body">
      <span class="field-label">Dieta</span>
      ${seg('diet', 'Dieta', p.diet, [
        [null, 'Tutto'],
        ['vegetariana', 'Vegetariana'],
        ['vegana', 'Vegana'],
        ['senza-glutine', 'Senza glutine'],
      ], 2)}
      <span class="field-label">Tempo</span>
      ${seg('maxTime', 'Tempo massimo', p.maxTime, [
        [null, 'Libero'],
        [15, '15′'],
        [30, '30′'],
        [45, '45′'],
      ])}
      <label class="switch-row">
        <span>Ho sale, olio e pepe</span>
        <input type="checkbox" class="switch" data-action="pantry" ${p.pantry ? 'checked' : ''} />
      </label>
    </div>
  </section>`;
}

function findLabel(n: number): string {
  return n === 0 ? 'Trova ricette' : `Trova ricette <span class="btn-badge">${n}</span>`;
}

/** Riquadro di scansione: tocco = fotocamera posteriore; icona in alto a destra = galleria */
function scanCard(mode: ScanMode, label: string, art: string): string {
  return `<div class="scan-card">
      <label class="scan-btn">
        <input type="file" accept="image/*" capture="environment" data-scan="${mode}" hidden />
        <span class="scan-icon">${art}</span>
        <span class="scan-label">${label}</span>
      </label>
      <label class="scan-gallery" aria-label="${label}: scegli dalla galleria">
        <input type="file" accept="image/*" data-scan="${mode}" hidden />
        ${icon.gallery}
      </label>
    </div>`;
}

function homeHtml(): string {
  const n = state.selected.length;
  return `<div class="screen home">
    <header class="home-head">
      <div class="brand"><span class="brand-mark">${logo3d()}</span>ChefAI</div>
      <button type="button" class="icon-btn help-btn" data-action="help" aria-label="Come funziona">${icon.help}</button>
      <h1>Cosa c’è in cucina?</h1>
    </header>

    <div class="scan-actions">
      ${scanCard('frigo', 'Frigo', camera3d())}
      ${scanCard('scontrino', 'Scontrino', receipt3d())}
    </div>

    <div class="search-wrap">
      <label class="search">
        ${icon.search}
        <input id="search" type="search" inputmode="search" enterkeyhint="done" autocomplete="off" autocapitalize="none"
          placeholder="Aggiungi a mano" value="${esc(state.query)}" aria-label="Cerca ingrediente" />
      </label>
      <div id="sugg">${suggestionsHtml()}</div>
    </div>

    <section id="selected" class="block">${selectedHtml()}</section>
    <section id="quick" class="block">${quickHtml()}</section>
    ${prefsHtml()}

    <div class="bottom-bar">
      <button type="button" class="btn btn-primary btn-block" data-action="find" ${n === 0 ? 'disabled' : ''}>${findLabel(n)}</button>
    </div>
  </div>`;
}

function refreshHomeParts() {
  const sel = document.querySelector('#selected');
  const quick = document.querySelector('#quick');
  const sugg = document.querySelector('#sugg');
  const find = document.querySelector<HTMLButtonElement>('[data-action="find"]');
  if (!sel || !quick || !sugg || !find) return;
  sel.innerHTML = selectedHtml();
  quick.innerHTML = quickHtml();
  sugg.innerHTML = suggestionsHtml();
  const n = state.selected.length;
  find.disabled = n === 0;
  find.innerHTML = findLabel(n);
}

function addIngredient(id: string, customName?: string) {
  if (customName) state.custom[id] = customName;
  if (!state.selected.includes(id)) state.selected.push(id);
  state.query = '';
  persist();
  haptic();
  const input = document.querySelector<HTMLInputElement>('#search');
  if (input) input.value = '';
  refreshHomeParts();
}

/** Applica una modifica alla dispensa e offre "Annulla" per tornare allo stato precedente. */
function changePantry(msg: string, change: () => void) {
  const before = { selected: [...state.selected], custom: { ...state.custom } };
  const refresh = () => (parseRoute().name === 'home' ? refreshHomeParts() : render());
  change();
  persist();
  haptic();
  refresh();
  toast(msg, () => {
    // Ciò che è stato aggiunto nel frattempo non si perde
    state.selected = [...before.selected, ...state.selected.filter((x) => !before.selected.includes(x))];
    state.custom = { ...state.custom, ...before.custom };
    persist();
    refresh();
  });
}

function removeIngredient(id: string) {
  changePantry(`${ingName(id)} rimosso`, () => {
    state.selected = state.selected.filter((x) => x !== id);
    delete state.custom[id];
  });
}

/* ------------------------------------------------------------------ */
/* Scansione foto (frigo / scontrino)                                  */
/* ------------------------------------------------------------------ */

const sheet = document.querySelector<HTMLDivElement>('#sheet')!;

/** Ridimensiona la foto (max 1600px) e la converte in JPEG: upload più leggero e veloce. */
async function prepareImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const max = 1600;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}

function scanItemId(item: ScanItem): string {
  return item.id === 'altro' ? slug(item.name) : item.id;
}

function scanItemName(item: ScanItem): string {
  return item.id === 'altro' ? item.name.charAt(0).toUpperCase() + item.name.slice(1) : ingName(item.id);
}

async function startScan(file: File, mode: ScanMode) {
  let image: string;
  try {
    image = await prepareImage(file);
  } catch {
    toast('Immagine non leggibile');
    return;
  }
  state.scan = { mode, status: 'loading', preview: image, image, items: [], picked: new Set(), error: '' };
  renderSheet();
  await runScan();
}

async function runScan() {
  const scan = state.scan;
  if (!scan) return;
  scan.status = 'loading';
  renderSheet();
  try {
    const items = await scanPhoto(scan.image, scan.mode);
    if (state.scan !== scan) return; // annullata nel frattempo
    scan.items = items;
    // Preselezionati: tutto ciò che non è già in dispensa e non è un'ipotesi azzardata
    scan.picked = new Set(
      items.flatMap((it, i) => (it.confidence !== 'bassa' && !state.selected.includes(scanItemId(it)) ? [i] : [])),
    );
    scan.status = 'review';
    haptic(20);
  } catch (err) {
    if (state.scan !== scan) return;
    scan.status = 'error';
    scan.error = (err as Error).message;
  }
  renderSheet();
}

function confirmScan() {
  const scan = state.scan;
  if (!scan) return;
  let added = 0;
  scan.items.forEach((it, i) => {
    if (!scan.picked.has(i)) return;
    const id = scanItemId(it);
    if (it.id === 'altro') state.custom[id] = scanItemName(it);
    if (!state.selected.includes(id)) {
      state.selected.push(id);
      added++;
    }
  });
  persist();
  closeSheet();
  if (parseRoute().name === 'home') refreshHomeParts();
  toast(added ? `Aggiunt${added === 1 ? 'o 1 ingrediente' : `i ${added} ingredienti`}` : 'Nessuna modifica');
}

function scanSheetHtml(): string {
  const scan = state.scan;
  if (!scan) return '';
  const title = scan.mode === 'scontrino' ? 'Scontrino' : 'Frigo';
  let body: string;
  let footer = '';

  if (scan.status === 'loading') {
    body = `<div class="scan-loading">
      <div class="scan-preview"><img src="${scan.preview}" alt="" /><span class="scan-beam"></span></div>
      <p>Analisi in corso…</p>
    </div>`;
    footer = `<button type="button" class="btn btn-ghost btn-block" data-sheet="close">Annulla</button>`;
  } else if (scan.status === 'error') {
    body = `<div class="empty compact"><h2>Non riuscito</h2><p>${esc(scan.error)}</p></div>`;
    footer = `<button type="button" class="btn btn-primary btn-block" data-sheet="retry">Riprova</button>
      <button type="button" class="btn btn-ghost btn-block" data-sheet="close">Chiudi</button>`;
  } else if (scan.items.length === 0) {
    body = `<div class="empty compact"><h2>Nessun ingrediente trovato</h2><p>Prova con più luce o più da vicino.</p></div>`;
    footer = `<button type="button" class="btn btn-ghost btn-block" data-sheet="close">Chiudi</button>`;
  } else {
    const rows = scan.items
      .map((it, i) => {
        const id = scanItemId(it);
        const already = state.selected.includes(id);
        const on = scan.picked.has(i);
        const note = already
          ? '<span class="ing-tag">già presente</span>'
          : it.confidence === 'bassa'
            ? '<span class="ing-tag warn">incerto</span>'
            : '';
        return `<li><button type="button" class="ing${on || already ? ' ok' : ''}" data-sheet="toggle" data-i="${i}" aria-pressed="${on}" ${already ? 'disabled' : ''}>
          <span class="ing-check">${on || already ? icon.check : ''}</span>
          <span class="ing-name">${esc(scanItemName(it))}${note}</span>
        </button></li>`;
      })
      .join('');
    const n = scan.picked.size;
    body = `<ul class="ing-list">${rows}</ul>`;
    footer = `<button type="button" class="btn btn-primary btn-block" data-sheet="confirm" ${n === 0 ? 'disabled' : ''}>Aggiungi${n ? ` ${n}` : ''}</button>
      <button type="button" class="btn btn-ghost btn-block" data-sheet="close">Annulla</button>`;
  }

  return `<div class="sheet-backdrop" data-sheet="${scan.status === 'loading' ? '' : 'close'}"></div>
    <section class="sheet" role="dialog" aria-modal="true" aria-label="${title}">
      <div class="sheet-grip"></div>
      <header class="sheet-head"><h2>${title}</h2>
        <button type="button" class="icon-btn sm" data-sheet="close" aria-label="Chiudi">${icon.close}</button></header>
      <div class="sheet-body">${body}</div>
      <div class="sheet-foot">${footer}</div>
    </section>`;
}

function dialogHtml(): string {
  const d = state.dialog;
  if (!d) return '';
  const title = d.kind === 'help' ? 'Come funziona' : d.title;
  const body =
    d.kind === 'help'
      ? `<ol class="help-list">
          <li><strong>Riempi la dispensa</strong><span>Fotografa il frigo o lo scontrino, oppure scrivi gli ingredienti. Puoi sempre correggere ciò che l’app riconosce.</span></li>
          <li><strong>Scegli la ricetta</strong><span>In cima trovi quelle per cui hai già tutto. Per le altre leggi subito cosa manca.</span></li>
          <li><strong>Controlla gli ingredienti</strong><span>Tocca un ingrediente se ce l’hai o se è finito. Con − e + cambi le porzioni.</span></li>
          <li><strong>Cucina un passo alla volta</strong><span>Scorri o premi Avanti. Se serve, avvia il timer: ti avvisa anche se cambi passo.</span></li>
        </ol>`
      : `<p class="sheet-text">${esc(d.text)}</p>`;
  const footer =
    d.kind === 'help'
      ? `<button type="button" class="btn btn-primary btn-block" data-sheet="close">Ho capito</button>`
      : `<button type="button" class="btn btn-primary btn-block" data-sheet="close">Annulla</button>
         <button type="button" class="btn btn-ghost btn-block" data-sheet="ok">${esc(d.ok)}</button>`;
  return `<div class="sheet-backdrop" data-sheet="close"></div>
    <section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet-grip"></div>
      <header class="sheet-head"><h2>${esc(title)}</h2>
        <button type="button" class="icon-btn sm" data-sheet="close" aria-label="Chiudi">${icon.close}</button></header>
      <div class="sheet-body">${body}</div>
      <div class="sheet-foot">${footer}</div>
    </section>`;
}

function openDialog(d: NonNullable<typeof state.dialog>) {
  state.dialog = d;
  renderSheet();
}

function closeSheet() {
  state.scan = null;
  state.dialog = null;
  renderSheet();
}

/** Elemento che aveva il focus prima di aprire il pannello: lo riottiene alla chiusura */
let focusBefore: HTMLElement | null = null;

function renderSheet() {
  const wasOpen = sheet.classList.contains('open');
  const open = !!(state.scan || state.dialog);
  const bodyEl = sheet.querySelector('.sheet-body');
  const scrollTop = bodyEl?.scrollTop ?? 0;
  const focused = sheet.contains(document.activeElement) ? focusKey(document.activeElement) : null;
  if (open && !wasOpen) focusBefore = document.activeElement as HTMLElement | null;
  sheet.innerHTML = state.scan ? scanSheetHtml() : dialogHtml();
  sheet.classList.toggle('open', open);
  document.body.classList.toggle('no-scroll', open);
  if (open) toastEl.classList.remove('show'); // non deve coprire i comandi del pannello
  app.inert = open; // con il pannello aperto il resto non è raggiungibile da tastiera e screen reader
  const newBody = sheet.querySelector('.sheet-body');
  if (newBody) newBody.scrollTop = scrollTop;
  if (open) {
    const same = focused && sheet.querySelector<HTMLElement>(focused);
    (same || sheet.querySelector<HTMLElement>('.sheet-foot button:not(:disabled)'))?.focus({ preventScroll: true });
  } else if (wasOpen) {
    if (focusBefore?.isConnected) focusBefore.focus({ preventScroll: true });
    focusBefore = null;
  }
}

/** Selettore che ritrova lo stesso comando dopo che l'HTML è stato rigenerato. */
function focusKey(el: Element | null): string | null {
  if (!(el instanceof HTMLElement)) return null;
  const attrs = Object.entries(el.dataset);
  if (!attrs.length) return null;
  return attrs
    .map(([k, v]) => `[data-${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}="${CSS.escape(v ?? '')}"]`)
    .join('');
}

sheet.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-sheet]');
  if (!el || (el as HTMLButtonElement).disabled) return;
  if (state.dialog) {
    const onOk = el.dataset.sheet === 'ok' && state.dialog.kind === 'confirm' ? state.dialog.onOk : null;
    closeSheet();
    onOk?.();
    return;
  }
  if (!state.scan) return;
  switch (el.dataset.sheet) {
    case 'close':
      closeSheet();
      break;
    case 'retry':
      runScan();
      break;
    case 'toggle': {
      const i = Number(el.dataset.i);
      if (state.scan.picked.has(i)) state.scan.picked.delete(i);
      else state.scan.picked.add(i);
      haptic();
      renderSheet();
      break;
    }
    case 'confirm':
      confirmScan();
      break;
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && (state.dialog || (state.scan && state.scan.status !== 'loading'))) closeSheet();
});

/* ------------------------------------------------------------------ */
/* Schermata 2: risultati                                              */
/* ------------------------------------------------------------------ */

function topBar(title: string, backTo: string, extra = ''): string {
  return `<header class="topbar">
    <button type="button" class="icon-btn" data-action="back" data-to="${backTo}" aria-label="Indietro">${icon.back}</button>
    <div class="topbar-title">${title}</div>
    <div class="topbar-extra">${extra}</div>
  </header>`;
}

function resultCard(r: MatchResult): string {
  const { recipe, missing } = r;
  const status = missing.length
    ? `<span class="warn-text">Manca ${missing.map((m) => esc(ingName(m).toLowerCase())).join(', ')}</span>`
    : `<span class="ok-text">Pronta</span>`;
  return `<li>
    <button type="button" class="recipe-card" data-action="open" data-id="${recipe.id}">
      <span class="recipe-thumb">${dish3d(recipe)}</span>
      <span class="recipe-body">
        <span class="recipe-name">${esc(recipe.name)}</span>
        <span class="recipe-meta">${recipe.time} min · ${status}</span>
      </span>
    </button>
  </li>`;
}

function resultsHtml(results: MatchResult[]): string {
  const ready = results.filter((r) => r.missing.length === 0);
  const list = state.filter === 'ready' ? ready : results;
  const filters = `<div class="tabs" role="tablist">
      <button type="button" role="tab" class="tab${state.filter === 'all' ? ' on' : ''}" data-action="filter" data-value="all" aria-selected="${state.filter === 'all'}">Tutte <span>${results.length}</span></button>
      <button type="button" role="tab" class="tab${state.filter === 'ready' ? ' on' : ''}" data-action="filter" data-value="ready" aria-selected="${state.filter === 'ready'}">Pronte <span>${ready.length}</span></button>
    </div>`;

  const summary = [state.prefs.diet && dietLabels[state.prefs.diet], state.prefs.maxTime && `entro ${state.prefs.maxTime} min`]
    .filter(Boolean)
    .join(' · ');
  const active = summary
    ? `<p class="active-filters"><span>${esc(summary)}</span><button type="button" class="link" data-action="clear-prefs">Togli filtri</button></p>`
    : '';

  let body: string;
  if (results.length === 0 && summary) {
    body = `<div class="empty">
      <h2>Nessuna ricetta</h2>
      <p>Con questi ingredienti non c’è nulla per “${esc(summary)}”. Togli i filtri o aggiungi qualche ingrediente.</p>
      <button type="button" class="btn btn-primary" data-action="clear-prefs">Togli filtri</button>
      <button type="button" class="btn btn-secondary" data-action="back" data-to="#/">Modifica</button>
    </div>`;
  } else if (results.length === 0) {
    body = `<div class="empty">
      <h2>Nessuna ricetta</h2>
      <p>Aggiungi qualche ingrediente.</p>
      <button type="button" class="btn btn-secondary" data-action="back" data-to="#/">Modifica</button>
    </div>`;
  } else if (list.length === 0) {
    body = `<div class="empty">
      <h2>Nessuna ricetta completa</h2>
      <button type="button" class="btn btn-secondary" data-action="filter" data-value="all">Vedi tutte</button>
    </div>`;
  } else {
    body = `<ul class="recipe-list">${list.map(resultCard).join('')}</ul>`;
  }

  return `<div class="screen">
    ${topBar('Ricette', '#/')}
    ${results.length ? filters + active : ''}
    ${body}
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Schermata 3: dettaglio ricetta                                      */
/* ------------------------------------------------------------------ */

/** Passo a cui si era arrivati uscendo dalla cucina (0 = si parte dall'inizio) */
function resumeStep(recipe: Recipe): number {
  return state.cook?.id === recipe.id ? state.cook.step : 0;
}

function recipeHtml(recipe: Recipe): string {
  const servings = state.servings.get(recipe.id) ?? recipe.servings;
  const factor = servings / recipe.servings;
  const { missing, have } = feasibility(recipe);
  const rank = (ri: Recipe['ingredients'][number]) => (have.has(ri.id) ? 1 : ri.optional ? 2 : 0);

  const status =
    missing.length === 0
      ? `<span class="ok-text">Hai tutto</span>`
      : `<span class="warn-text">${missing.length === 1 ? 'Manca 1 ingrediente' : `Mancano ${missing.length} ingredienti`}</span>`;

  const rows = recipe.ingredients
    .slice()
    // Prima ciò che manca davvero, poi ciò che hai, in fondo i facoltativi mancanti
    .sort((a, b) => rank(a) - rank(b))
    .map((ri) => {
      const ok = have.has(ri.id);
      const staple = state.catalog.get(ri.id)?.staple;
      const cls = ok ? 'ing ok' : ri.optional ? 'ing opt' : 'ing missing';
      const tag = ok ? '' : ri.optional ? '<span class="ing-tag">facoltativo</span>' : '';
      const action = ok
        ? staple && state.prefs.pantry
          ? ''
          : `data-action="toggle-have" data-id="${ri.id}"`
        : `data-action="toggle-have" data-id="${ri.id}"`;
      return `<li><button type="button" class="${cls}" ${action} ${action ? '' : 'disabled'} aria-pressed="${ok}">
        <span class="ing-check">${ok ? icon.check : ''}</span>
        <span class="ing-name">${esc(ingName(ri.id))}${tag}</span>
        <span class="ing-qty">${formatQty(ri.qty, ri.unit, factor)}</span>
      </button></li>`;
    })
    .join('');

  const steps = recipe.steps
    .map(
      (s, i) =>
        `<li><span class="step-n">${i + 1}</span><p>${esc(s.text)}${s.timer ? ` <span class="step-timer">${s.timer}′</span>` : ''}</p></li>`,
    )
    .join('');

  return `<div class="screen recipe">
    ${topBar('', '#/ricette')}
    <div class="hero">
      <div class="hero-emoji">${dish3d(recipe)}</div>
      <h1>${esc(recipe.name)}</h1>
      <p class="meta-line">${recipe.time} min · ${recipe.difficulty} · ${status}</p>
    </div>

    <section class="block">
      <div class="section-head">
        <h2>Ingredienti</h2>
        <div class="stepper" aria-label="Porzioni">
          <button type="button" class="icon-btn sm" data-action="servings" data-delta="-1" aria-label="Meno porzioni" ${servings <= 1 ? 'disabled' : ''}>${icon.minus}</button>
          <span aria-live="polite">${servings} pers.</span>
          <button type="button" class="icon-btn sm" data-action="servings" data-delta="1" aria-label="Più porzioni" ${servings >= 12 ? 'disabled' : ''}>${icon.plus}</button>
        </div>
      </div>
      <ul class="ing-list">${rows}</ul>
    </section>

    <section class="block">
      <h2 class="section-title">Procedimento</h2>
      <ol class="steps">${steps}</ol>
    </section>

    <div class="bottom-bar">
      <button type="button" class="btn btn-primary btn-block" data-action="start" data-id="${recipe.id}">
        ${resumeStep(recipe) ? `Riprendi dal passo ${resumeStep(recipe) + 1}` : 'Inizia'}
      </button>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Schermata 4: modalità cucina                                        */
/* ------------------------------------------------------------------ */

let wakeLock: { release: () => Promise<void> } | null = null;

async function keepAwake(on: boolean) {
  try {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    if (on && !wakeLock && nav.wakeLock) wakeLock = await nav.wakeLock.request('screen');
    if (!on && wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch {
    /* non supportato: pazienza */
  }
}

function fmtTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

function stopTimer() {
  if (state.timer?.handle) clearInterval(state.timer.handle);
  state.timer = null;
}

function beep() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.35, 0.7].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.25, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.3);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.3);
    });
  } catch {
    /* audio non disponibile */
  }
}

function timerHtml(minutes: number, step: number): string {
  const t = state.timer && state.timer.step === step ? state.timer : null;
  const total = minutes * 60;
  const left = t ? t.left : total;
  const pct = ((total - left) / total) * 100;
  const done = t && t.left === 0;
  const mainBtn = done
    ? `<button type="button" class="timer-btn" data-action="timer-reset" aria-label="Ricomincia timer">${icon.reset}</button>`
    : `<button type="button" class="timer-btn" data-action="timer-toggle" aria-label="${t?.running ? 'Pausa' : 'Avvia timer'}">${t?.running ? icon.pause : icon.play}</button>`;
  return `<div class="timer${t?.running ? ' running' : ''}${done ? ' done' : ''}" id="timer" style="--p:${pct}%">
    <div class="timer-ring"><span id="timer-left">${done ? '0:00' : fmtTime(left)}</span></div>
    ${mainBtn}
  </div>`;
}

/** Timer di un altro passo: sempre visibile in alto, un tocco riporta a quel passo. */
function timerPillHtml(step: number): string {
  const t = state.timer;
  if (!t || t.step === step) return '';
  const label = t.left === 0 ? 'scaduto' : `mancano ${fmtTime(t.left)}`;
  return `<button type="button" class="timer-pill${t.left === 0 ? ' done' : ''}" data-action="timer-goto" aria-label="Timer del passo ${t.step + 1}, ${label}">${icon.clock}${fmtTime(t.left)}</button>`;
}

function updateTimerDom(minutes: number, step: number) {
  if (state.cook && state.cook.step !== step) {
    const extra = document.querySelector('.cook-top .topbar-extra');
    if (extra) extra.innerHTML = timerPillHtml(state.cook.step);
    return;
  }
  const el = document.querySelector('#timer');
  if (el) el.outerHTML = timerHtml(minutes, step);
}

function toggleTimer(recipe: Recipe, step: number) {
  const minutes = recipe.steps[step].timer;
  if (!minutes) return;
  if (state.timer && state.timer.left > 0 && state.timer.step !== step) {
    openDialog({
      kind: 'confirm',
      title: 'Sostituire il timer?',
      text: `Il timer del passo ${state.timer.step + 1} segna ancora ${fmtTime(state.timer.left)}. Avviando questo, l’altro si azzera.`,
      ok: 'Sostituisci',
      onOk: () => {
        stopTimer();
        render();
        toggleTimer(recipe, step);
      },
    });
    return;
  }
  if (!state.timer || state.timer.step !== step) {
    stopTimer();
    state.timer = { step, total: minutes * 60, left: minutes * 60, running: false, handle: null };
  }
  const t = state.timer;
  if (t.running) {
    t.running = false;
    if (t.handle) clearInterval(t.handle);
    t.handle = null;
  } else {
    t.running = true;
    t.handle = window.setInterval(() => {
      t.left = Math.max(0, t.left - 1);
      if (t.left === 0) {
        t.running = false;
        if (t.handle) clearInterval(t.handle);
        t.handle = null;
        beep();
        navigator.vibrate?.([300, 150, 300, 150, 300]);
        toast(`Tempo scaduto: passo ${step + 1}`);
      }
      updateTimerDom(minutes, step);
    }, 1000);
  }
  haptic();
  updateTimerDom(minutes, step);
}

/** Esegue subito l'azione, ma chiede conferma se farebbe perdere un timer attivo. */
function confirmIfTimer(title: string, ok: string, onOk: () => void) {
  if (!state.timer?.running) return onOk();
  openDialog({ kind: 'confirm', title, text: `Il timer segna ancora ${fmtTime(state.timer.left)} e si fermerà.`, ok, onOk });
}

function cookHtml(recipe: Recipe, step: number): string {
  const total = recipe.steps.length;
  const s = recipe.steps[step];
  const last = step === total - 1;
  const dots = recipe.steps
    .map((_, i) => `<span class="dot${i < step ? ' past' : ''}${i === step ? ' now' : ''}"></span>`)
    .join('');
  return `<div class="screen cook">
    <header class="topbar cook-top">
      <button type="button" class="icon-btn" data-action="exit-cook" aria-label="Esci">${icon.close}</button>
      <div class="topbar-title" aria-label="Passo ${step + 1} di ${total}">${step + 1} / ${total}</div>
      <div class="topbar-extra">${timerPillHtml(step)}</div>
    </header>
    <div class="progress">${dots}</div>

    <main class="cook-main" data-swipe>
      <div class="step-video"><canvas width="160" height="96" aria-hidden="true"></canvas></div>
      <p class="cook-text">${esc(s.text)}</p>
      ${s.timer ? timerHtml(s.timer, step) : ''}
    </main>

    <div class="cook-nav">
      <button type="button" class="btn btn-secondary" data-action="prev-step" ${step === 0 ? 'disabled' : ''}>Indietro</button>
      <button type="button" class="btn btn-primary" data-action="next-step">${last ? 'Fine' : 'Avanti'}</button>
    </div>
  </div>`;
}

function doneHtml(recipe: Recipe): string {
  return `<div class="screen done">
    <div class="done-inner">
      <div class="done-emoji">${dish3d(recipe)}</div>
      <h1>Buon appetito.</h1>
    </div>
    <div class="bottom-bar stack">
      <button type="button" class="btn btn-primary btn-block" data-action="home">Home</button>
      <button type="button" class="btn btn-ghost btn-block" data-action="open" data-id="${recipe.id}">Rivedi ricetta</button>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Render                                                              */
/* ------------------------------------------------------------------ */

function loadingHtml(title = '', backTo = '#/'): string {
  return `<div class="screen">${title !== null ? topBar(title, backTo) : ''}
    <div class="skeletons">${'<div class="skeleton"></div>'.repeat(4)}</div></div>`;
}

function errorHtml(msg: string): string {
  return `<div class="screen">${topBar('', '#/')}
    <div class="empty"><h2>Errore</h2><p>${esc(msg)}</p>
    <button type="button" class="btn btn-secondary" data-action="retry">Riprova</button></div></div>`;
}

let renderToken = 0;

async function render(opts: { scrollTop?: boolean } = {}) {
  const token = ++renderToken;
  const route = parseRoute();
  const keepScroll = !opts.scrollTop ? window.scrollY : 0;

  if (route.name !== 'cook') {
    stopStepVideo();
    stopTimer();
    keepAwake(false);
  }

  const paint = (html: string) => {
    if (token !== renderToken) return;
    const focused = !opts.scrollTop && app.contains(document.activeElement) ? focusKey(document.activeElement) : null;
    app.innerHTML = html;
    if (focused) app.querySelector<HTMLElement>(focused)?.focus({ preventScroll: true });
    app.dataset.route = route.name;
    window.scrollTo(0, keepScroll);
  };

  try {
    switch (route.name) {
      case 'home':
        paint(homeHtml());
        break;
      case 'results': {
        if (state.selected.length === 0) return go('#/', true);
        if (!state.results || state.resultsKey !== matchKey()) paint(loadingHtml('Ricette per te'));
        paint(resultsHtml(await ensureResults()));
        break;
      }
      case 'recipe': {
        if (!state.recipes.has(route.id)) paint(loadingHtml('', '#/ricette'));
        paint(recipeHtml(await ensureRecipe(route.id)));
        break;
      }
      case 'cook': {
        const recipe = await ensureRecipe(route.id);
        if (!state.cook || state.cook.id !== route.id) state.cook = { id: route.id, step: 0 };
        state.cook.step = Math.min(state.cook.step, recipe.steps.length - 1);
        paint(cookHtml(recipe, state.cook.step));
        const video = app.querySelector<HTMLCanvasElement>('.step-video canvas');
        if (video) playStepVideo(video, recipe, recipe.steps[state.cook.step].text);
        keepAwake(true);
        break;
      }
      case 'done':
        paint(doneHtml(await ensureRecipe(route.id)));
        break;
    }
  } catch (err) {
    paint(errorHtml((err as Error).message));
  }
}

/* ------------------------------------------------------------------ */
/* Eventi                                                              */
/* ------------------------------------------------------------------ */

app.addEventListener('click', async (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-action]');
  if (!el || (el as HTMLButtonElement).disabled) return;
  const { action, id } = el.dataset;
  const route = parseRoute();

  switch (action) {
    case 'add':
      if (id) addIngredient(id);
      document.querySelector<HTMLInputElement>('#search')?.blur();
      break;
    case 'add-custom': {
      const name = state.query.trim();
      if (name) addIngredient(slug(name), name.charAt(0).toUpperCase() + name.slice(1));
      break;
    }
    case 'remove':
      if (id) removeIngredient(id);
      break;
    case 'clear':
      changePantry('Dispensa svuotata', () => {
        state.selected = [];
        state.custom = {};
      });
      break;
    case 'help':
      openDialog({ kind: 'help' });
      break;
    case 'clear-prefs':
      state.prefs.diet = null;
      state.prefs.maxTime = null;
      persist();
      render();
      break;
    case 'toggle-prefs':
      state.prefsOpen = !state.prefsOpen;
      el.closest('.prefs')?.classList.toggle('open', state.prefsOpen);
      el.setAttribute('aria-expanded', String(state.prefsOpen));
      break;
    case 'pref': {
      const key = el.dataset.pref as 'diet' | 'maxTime';
      const raw = el.dataset.value ?? '';
      if (key === 'diet') state.prefs.diet = (raw || null) as Diet | null;
      if (key === 'maxTime') state.prefs.maxTime = raw ? Number(raw) : null;
      persist();
      haptic();
      render();
      break;
    }
    case 'find':
      state.filter = 'all';
      go('#/ricette');
      break;
    case 'back':
      back(el.dataset.to ?? '#/');
      break;
    case 'filter':
      state.filter = el.dataset.value === 'ready' ? 'ready' : 'all';
      render();
      break;
    case 'open':
      if (id) go(`#/ricetta/${encodeURIComponent(id)}`);
      break;
    case 'toggle-have': {
      if (!id || route.name !== 'recipe') break;
      if (state.selected.includes(id)) {
        removeIngredient(id);
        break;
      }
      state.selected.push(id);
      toast(`${ingName(id)} aggiunto`);
      persist();
      haptic();
      render();
      break;
    }
    case 'servings': {
      if (route.name !== 'recipe') break;
      const recipe = state.recipes.get(route.id);
      if (!recipe) break;
      const cur = state.servings.get(recipe.id) ?? recipe.servings;
      const next = Math.min(12, Math.max(1, cur + Number(el.dataset.delta)));
      state.servings.set(recipe.id, next);
      haptic();
      render();
      break;
    }
    case 'start':
      if (id) {
        if (state.cook?.id !== id) state.cook = { id, step: 0 };
        go(`#/cucina/${encodeURIComponent(id)}`);
      }
      break;
    case 'exit-cook':
      if (route.name !== 'cook') break;
      confirmIfTimer('Uscire dalla cucina?', 'Esci', () => back(`#/ricetta/${encodeURIComponent(route.id)}`));
      break;
    case 'timer-goto':
      if (route.name === 'cook' && state.cook && state.timer) {
        state.cook.step = state.timer.step;
        haptic();
        render({ scrollTop: true });
      }
      break;
    case 'prev-step':
    case 'next-step': {
      if (route.name !== 'cook' || !state.cook) break;
      const recipe = state.recipes.get(route.id);
      if (!recipe) break;
      if (action === 'next-step' && state.cook.step === recipe.steps.length - 1) {
        confirmIfTimer('Hai finito?', 'Concludi', () => {
          state.cook = null;
          go(`#/fatto/${encodeURIComponent(route.id)}`, true);
        });
        break;
      }
      state.cook.step += action === 'next-step' ? 1 : -1;
      // Cambiando passo il timer resta (si vede in alto); si toglie solo se è già scaduto
      if (state.timer?.left === 0 && state.timer.step !== state.cook.step) stopTimer();
      haptic();
      render({ scrollTop: true });
      break;
    }
    case 'timer-toggle':
      if (route.name === 'cook' && state.cook) toggleTimer(state.recipes.get(route.id)!, state.cook.step);
      break;
    case 'timer-reset':
      if (route.name === 'cook' && state.cook) {
        stopTimer();
        toggleTimer(state.recipes.get(route.id)!, state.cook.step);
      }
      break;
    case 'home':
      go('#/');
      break;
    case 'retry':
      location.reload();
      break;
  }
});

app.addEventListener('input', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.id === 'search') {
    state.query = t.value;
    const sugg = document.querySelector('#sugg');
    if (sugg) sugg.innerHTML = suggestionsHtml();
  }
});

app.addEventListener('change', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.dataset.scan && t.files?.[0]) {
    const file = t.files[0];
    t.value = ''; // permette di riscegliere la stessa foto
    startScan(file, t.dataset.scan === 'scontrino' ? 'scontrino' : 'frigo');
    return;
  }
  if (t.dataset.action === 'pantry') {
    state.prefs.pantry = t.checked;
    persist();
    haptic();
    const small = document.querySelector('.prefs-text small');
    if (small) small.textContent = prefsSummary();
  }
});

app.addEventListener('keydown', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.id !== 'search' || e.key !== 'Enter') return;
  e.preventDefault();
  const q = state.query.trim();
  if (!q) {
    t.blur();
    return;
  }
  const first = searchMatches(q)[0];
  if (first) addIngredient(first.id);
  else addIngredient(slug(q), q.charAt(0).toUpperCase() + q.slice(1));
});

// Swipe orizzontale nella modalità cucina per cambiare passo
let touchX = 0;
let touchY = 0;
app.addEventListener('touchstart', (e) => {
  touchX = e.touches[0].clientX;
  touchY = e.touches[0].clientY;
}, { passive: true });
app.addEventListener('touchend', (e) => {
  if (parseRoute().name !== 'cook') return;
  if (!(e.target as HTMLElement).closest('[data-swipe]')) return;
  const dx = e.changedTouches[0].clientX - touchX;
  const dy = e.changedTouches[0].clientY - touchY;
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  const btn = document.querySelector<HTMLButtonElement>(dx < 0 ? '[data-action="next-step"]' : '[data-action="prev-step"]');
  if (btn && !btn.disabled) btn.click();
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && parseRoute().name === 'cook') keepAwake(true);
});

/* ------------------------------------------------------------------ */
/* Avvio                                                               */
/* ------------------------------------------------------------------ */

async function init() {
  history.scrollRestoration = 'manual';
  await preloadIcons();
  app.innerHTML = `<div class="splash"><span class="brand-mark big">${logo3d()}</span></div>`;
  try {
    const list = await getIngredients();
    state.catalogList = list;
    list.forEach((i) => state.catalog.set(i.id, i));
  } catch {
    app.innerHTML = errorHtml('Server non raggiungibile.');
    return;
  }
  // Una ricetta in modalità cucina non sopravvive al refresh: si riparte dal dettaglio
  const route = parseRoute();
  if (route.name === 'cook') history.replaceState(null, '', `#/ricetta/${encodeURIComponent(route.id)}`);
  render({ scrollTop: true });
}

init();
