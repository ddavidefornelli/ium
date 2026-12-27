// Riconoscimento degli ingredienti da una foto (frigo, dispensa, scontrino) tramite OpenRouter.
import { z } from 'zod';
import { ingredients } from './data.js';

export type ImageType = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif';

const ids = ingredients.map((i) => i.id) as [string, ...string[]];

const ScanSchema = z.object({
  items: z.array(
    z.object({
      /** Id del catalogo, oppure "altro" se l'ingrediente non è nel catalogo */
      id: z.enum([...ids, 'altro']),
      /** Nome in italiano, al plurale se si tratta di più pezzi */
      name: z.string(),
      confidence: z.enum(['alta', 'media', 'bassa']),
    }),
  ),
});

export type ScanItem = z.infer<typeof ScanSchema>['items'][number];

const catalogText = ingredients.map((i) => `- ${i.id}: ${i.name}`).join('\n');

export type ScanMode = 'frigo' | 'scontrino';

const COMMON = `Regole comuni:
- Se un ingrediente corrisponde a una voce del catalogo qui sotto, usa il suo id (es. pomodorini → "pomodori", spaghetti → "pasta", grana → "parmigiano"). Altrimenti usa "altro" e scrivi un nome breve e leggibile in italiano.
- Non ripetere lo stesso ingrediente due volte.
- Se non trovi alimenti, restituisci una lista vuota.
- Rispondi solo con JSON nel formato {"items": [{"id": "...", "name": "...", "confidence": "alta|media|bassa"}]}.

Catalogo (id: nome):
${catalogText}`;

const SYSTEM: Record<ScanMode, string> = {
  frigo: `Sei l'assistente di cucina dell'app ChefAI. Ricevi la foto di un frigorifero, di una dispensa o di un piano di lavoro ed elenchi gli ingredienti alimentari visibili, che serviranno a suggerire ricette.

- Elenca solo cibi e ingredienti realmente visibili (anche in confezioni, barattoli o scatole se si capisce cosa contengono). Ignora gli oggetti non alimentari.
- confidence: "alta" se si vede chiaramente, "media" se è probabile, "bassa" se stai deducendo (es. da una confezione poco leggibile).

${COMMON}`,
  scontrino: `Sei l'assistente di cucina dell'app ChefAI. Ricevi la foto di uno scontrino di un supermercato italiano e trasformi le righe di acquisto in ingredienti da aggiungere alla dispensa.

- Le descrizioni sono spesso abbreviate e in maiuscolo: interpretale (es. "POMOD. CILIEG." → pomodori, "MOZZ. FDL" → mozzarella, "SPAGH. N5" → pasta, "PARM. REGG." → parmigiano, "PETTO POLLO" → pollo, "LATTE PS UHT" → latte).
- Ignora le righe che non sono alimenti: sacchetti/shopper, detersivi, prodotti per la casa o la persona, sconti, punti fedeltà, totali, IVA, resto, metodi di pagamento, intestazione del negozio.
- Ignora anche bevande non usate in cucina (acqua minerale, bibite, alcolici), salvo vino o birra se plausibilmente per cucinare: in quel caso puoi includerli come "altro".
- Se lo stesso prodotto compare più volte, riportalo una volta sola.
- confidence: "alta" se la riga è chiara, "media" se l'abbreviazione è probabile, "bassa" se stai indovinando.

${COMMON}`,
};

// Lo schema JSON derivato da zod, senza la chiave $schema che alcuni provider rifiutano
const { $schema: _ignored, ...JSON_SCHEMA } = z.toJSONSchema(ScanSchema);

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL = 'anthropic/claude-opus-5.5';

export async function scanImage(data: string, mediaType: ImageType, mode: ScanMode = 'frigo'): Promise<ScanItem[]> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new ScanError('Riconoscimento non configurato: manca OPENROUTER_API_KEY sul server.', 503);

  const res = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'X-Title': 'ChefAI',
    },
    body: JSON.stringify({
      model: process.env.OPENROUTER_MODEL || DEFAULT_MODEL,
      messages: [
        { role: 'system', content: SYSTEM[mode] },
        {
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: `data:${mediaType};base64,${data}` } },
            {
              type: 'text',
              text:
                mode === 'scontrino'
                  ? 'Quali ingredienti ho comprato secondo questo scontrino?'
                  : 'Quali ingredienti vedi in questa foto?',
            },
          ],
        },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: { name: 'ingredienti', strict: true, schema: JSON_SCHEMA },
      },
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    console.error('Errore OpenRouter:', res.status, detail.slice(0, 500));
    if (res.status === 401 || res.status === 403) throw new ScanError('Chiave OpenRouter non valida.', 503);
    if (res.status === 402) throw new ScanError('Credito OpenRouter esaurito.', 503);
    if (res.status === 429) throw new ScanError('Troppe richieste, riprova tra poco.', 429);
    throw new ScanError('Il servizio di riconoscimento non è disponibile.', 502);
  }

  const body = (await res.json()) as { choices?: Array<{ message?: { content?: string | null } }> };
  const text = body.choices?.[0]?.message?.content ?? '';
  const parsed = ScanSchema.safeParse(parseJson(text));
  if (!parsed.success) {
    console.error('Risposta non valida dal modello:', text.slice(0, 500));
    throw new ScanError('Risposta del modello non valida, riprova.', 502);
  }

  // Deduplica per id del catalogo (gli "altro" per nome)
  const seen = new Set<string>();
  return parsed.data.items.filter((item) => {
    const key = item.id === 'altro' ? `altro:${item.name.toLowerCase().trim()}` : item.id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Alcuni modelli racchiudono il JSON in ```json ... ```: lo estraiamo. */
function parseJson(text: string): unknown {
  const match = /\{[\s\S]*\}/.exec(text);
  try {
    return JSON.parse(match ? match[0] : text);
  } catch {
    return null;
  }
}

export class ScanError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
