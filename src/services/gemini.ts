import {
  CATEGORIES,
  STYLE_PRESETS,
  type ClothingAnalysis,
  type ClothingCategory,
  type ClothingItem,
  type GroundingSource,
  type OutfitRecommendation,
  type WarmthLevel,
  type WeatherInfo,
} from '@/types/wardrobe';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

interface GeminiPart {
  text?: string;
}

interface GeminiGroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
}

interface GeminiResponse {
  candidates?: {
    content?: {
      parts?: GeminiPart[];
    };
    groundingMetadata?: {
      webSearchQueries?: string[];
      groundingChunks?: GeminiGroundingChunk[];
    };
  }[];
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

function getCandidateText(response: GeminiResponse): string {
  const parts = response.candidates?.[0]?.content?.parts ?? [];
  return parts
    .map((p) => p.text ?? '')
    .join('\n')
    .trim();
}

function extractJsonObject<T>(rawText: string): T {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1]?.trim() ?? trimmed;

  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('Gemini returned an unexpected response format. Please try again.');
  }
  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as T;
}

async function callGemini(
  model: string,
  apiKey: string,
  body: Record<string, unknown>
): Promise<GeminiResponse> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('Add your Gemini API key in Settings first.');
  }

  const endpoint = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cleanKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = (await res.json()) as GeminiResponse;
  if (!res.ok || data.error) {
    const message = data.error?.message || `Gemini API error (${res.status})`;
    if (res.status === 400 && message.toLowerCase().includes('api key')) {
      throw new Error('Your Gemini API key appears invalid. Double-check it in Settings.');
    }
    if (res.status === 404) {
      throw new Error(
        `Model "${model}" was unavailable for your key. Try switching the model in Settings (e.g. Gemini 3.8 Flash).`
      );
    }
    throw new Error(message);
  }

  return data;
}

const VALID_CATEGORIES = new Set<ClothingCategory>(CATEGORIES.map((c) => c.id));
const VALID_WARMTH = new Set<WarmthLevel>(['light', 'medium', 'heavy']);

export async function testGeminiKey(apiKey: string, model: string): Promise<string> {
  const res = await callGemini(model, apiKey, {
    contents: [{ role: 'user', parts: [{ text: 'Reply with just: OK' }] }],
    generationConfig: { temperature: 0, maxOutputTokens: 16 },
  });
  return getCandidateText(res) || 'OK';
}

export async function scanClothingPhoto(params: {
  base64Jpeg: string;
  apiKey: string;
  model: string;
}): Promise<ClothingAnalysis> {
  const prompt = `Analyze this photo of a clothing item or accessory for a personal wardrobe app.
Return ONLY valid JSON with this exact shape:
{
  "isClothing": true,
  "name": "Short descriptive item name like Navy Relaxed Hoodie or White Leather Sneakers",
  "category": "top" | "bottom" | "outerwear" | "shoes" | "dress" | "accessory",
  "subCategory": "specific type like t-shirt, jeans, puffer jacket, loafers, cap",
  "colors": ["primary color", "optional secondary color"],
  "warmth": "light" | "medium" | "heavy",
  "styles": ["1 to 3 matching styles from: ${STYLE_PRESETS.join(', ')}"],
  "waterResistant": false,
  "notes": "brief fabric/fit/season note in <= 12 words"
}
If the image does not show wearable clothing, shoes, or accessories, set "isClothing": false and give a polite placeholder name.`;

  const res = await callGemini(params.model, params.apiKey, {
    contents: [
      {
        role: 'user',
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: params.base64Jpeg,
            },
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
    },
  });

  const parsed = extractJsonObject<Partial<ClothingAnalysis>>(getCandidateText(res));

  const category = VALID_CATEGORIES.has(parsed.category as ClothingCategory)
    ? (parsed.category as ClothingCategory)
    : 'top';
  const warmth = VALID_WARMTH.has(parsed.warmth as WarmthLevel)
    ? (parsed.warmth as WarmthLevel)
    : 'medium';

  return {
    isClothing: parsed.isClothing !== false,
    name: (parsed.name ?? 'Scanned Clothing Item').trim(),
    category,
    subCategory: (parsed.subCategory ?? category).trim(),
    colors: Array.isArray(parsed.colors) && parsed.colors.length > 0
      ? parsed.colors.map((c) => String(c).trim()).filter(Boolean).slice(0, 3)
      : ['Neutral'],
    warmth,
    styles: Array.isArray(parsed.styles) && parsed.styles.length > 0
      ? parsed.styles.map((s) => String(s).trim()).filter(Boolean).slice(0, 4)
      : ['Casual'],
    waterResistant: Boolean(parsed.waterResistant),
    notes: (parsed.notes ?? '').trim(),
  };
}

interface RawGeminiOutfitPayload {
  outfits?: {
    title?: string;
    itemIds?: string[];
    reasoning?: string;
    webStyleTip?: string;
    missingNote?: string;
  }[];
}

export async function generateOutfitsFromCloset(params: {
  closet: ClothingItem[];
  weather: WeatherInfo;
  style: string;
  occasion: string;
  customNote: string;
  height?: string;
  useWebSearch: boolean;
  useCelsius: boolean;
  apiKey: string;
  model: string;
}): Promise<OutfitRecommendation[]> {
  if (params.closet.length < 2) {
    throw new Error('Upload at least 2 clothing items to your Closet first.');
  }

  const closetCatalog = params.closet.map((item) => ({
    id: item.id,
    name: item.name,
    category: item.category,
    subCategory: item.subCategory,
    colors: item.colors,
    warmth: item.warmth,
    styles: item.styles,
    waterResistant: item.waterResistant,
    notes: item.notes,
  }));

  const tempDisplay = params.useCelsius
    ? `${params.weather.temperatureC}°C (feels like ${params.weather.feelsLikeC}°C, high ${params.weather.highC}°C / low ${params.weather.lowC}°C)`
    : `${params.weather.temperatureF}°F (feels like ${params.weather.feelsLikeF}°F, high ${params.weather.highF}°F / low ${params.weather.lowF}°F)`;

  const windDisplay = params.useCelsius
    ? `${params.weather.windKmh} km/h wind`
    : `${params.weather.windMph} mph wind`;

  const weatherSummary = `${tempDisplay}, ${params.weather.condition}, ${params.weather.precipProb}% precip chance, ${windDisplay} in ${params.weather.city}`;

  const prompt = `You are a personal wardrobe stylist.
${params.useWebSearch ? 'First, search online for current styling, color-pairing, and weather-layering advice matching the style and weather below.' : ''}

WEATHER & LOCATION:
${weatherSummary}

SELECTED STYLE: ${params.style}
OCCASION / CONTEXT: ${params.occasion.trim() || 'Everyday wear'}
USER HEIGHT (FOR PROPORTIONS): ${params.height?.trim() || 'Not specified'}
EXTRA PREFERENCES: ${params.customNote.trim() || 'None'}

USER'S UPLOADED CLOSET (STRICT INVENTORY — ONLY USE THESE ITEM IDs):
${JSON.stringify(closetCatalog, null, 2)}

CRITICAL RULES:
1. You MUST ONLY build outfits using item IDs present in USER'S UPLOADED CLOSET above.
2. NEVER invent, assume, or add any clothing item that is not in the closet JSON.
3. Make the outfits genuinely look good together by balancing:
   - Color harmony (neutral base + intentional contrast or monochrome cohesion; avoid clashing colors or competing loud patterns).
   - Proportions & silhouette for the user's height (balance top/jacket length and bulk with bottoms, avoid overwhelming shorter frames or looking awkward on taller frames).
   - Formality & style cohesion (match shoes, bottoms, tops, and outerwear to "${params.style}" and each other).
   - Weather & layering (match warmth level and water resistance to temperature, wind, and rain chance).
4. Build up to 3 distinct outfits using available items (e.g., top + bottom + optional outerwear + shoes + optional accessory, or dress + optional outerwear + shoes). If a category (like shoes or outerwear) is missing from their closet, still build the best partial outfit from what they own and note what's missing in "missingNote".
4. Return ONLY valid JSON (no extra prose outside JSON) in this exact format:
{
  "outfits": [
    {
      "title": "Short catchy outfit name",
      "itemIds": ["exact-id-1", "exact-id-2"],
      "reasoning": "2-3 concise sentences explaining why these exact pieces pair well for the weather and style.",
      "webStyleTip": "1-2 sentences of styling/layering guidance informed by current style best practices for this weather.",
      "missingNote": "Optional short note only if a needed piece like rain jacket or shoes is missing from their closet, otherwise empty string."
    }
  ]
}`;

  const body: Record<string, unknown> = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.4,
    },
  };

  if (params.useWebSearch) {
    // Gemini API rule: google_search cannot be mixed with non-search tools or forced JSON mode on all endpoints.
    body.tools = [{ google_search: {} }];
  } else {
    (body.generationConfig as Record<string, unknown>).responseMimeType = 'application/json';
  }

  const res = await callGemini(params.model, params.apiKey, body);
  const parsed = extractJsonObject<RawGeminiOutfitPayload>(getCandidateText(res));

  const closetIds = new Set(params.closet.map((c) => c.id));
  const metadata = res.candidates?.[0]?.groundingMetadata;
  const searchQueries = metadata?.webSearchQueries ?? [];
  const rawSources = metadata?.groundingChunks ?? [];
  const dedupedSources: GroundingSource[] = [];
  const seenUris = new Set<string>();

  for (const chunk of rawSources) {
    const uri = chunk.web?.uri;
    const title = chunk.web?.title || uri;
    if (uri && title && !seenUris.has(uri)) {
      seenUris.add(uri);
      dedupedSources.push({ title, uri });
    }
  }

  const now = Date.now();
  const validOutfits: OutfitRecommendation[] = (parsed.outfits ?? [])
    .map((raw, index) => {
      // Strictly filter itemIds so only items actually uploaded by the user can ever appear.
      const filteredIds = Array.from(
        new Set((raw.itemIds ?? []).filter((id) => closetIds.has(id)))
      );
      return {
        id: `outfit_${now}_${index}`,
        title: (raw.title ?? `Outfit ${index + 1}`).trim(),
        itemIds: filteredIds,
        reasoning: (raw.reasoning ?? '').trim(),
        webStyleTip: (raw.webStyleTip ?? '').trim(),
        missingNote: raw.missingNote?.trim() || undefined,
        sources: dedupedSources.slice(0, 4),
        searchQueries,
        style: params.style,
        occasion: params.occasion.trim() || 'Everyday wear',
        weatherSummary,
        createdAt: now,
      };
    })
    .filter((o) => o.itemIds.length > 0);

  if (validOutfits.length === 0) {
    throw new Error(
      'Could not assemble an outfit from your current closet items. Try scanning a couple more tops, bottoms, or shoes.'
    );
  }

  return validOutfits;
}
