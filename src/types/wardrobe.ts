export type ClothingCategory =
  | 'top'
  | 'bottom'
  | 'outerwear'
  | 'shoes'
  | 'dress'
  | 'accessory';

export type WarmthLevel = 'light' | 'medium' | 'heavy';

export const STYLE_PRESETS = [
  'Casual',
  'Streetwear',
  'Smart Casual',
  'Minimalist',
  'Business',
  'Athleisure',
  'Cozy',
  'Night Out',
] as const;

export type StylePreset = (typeof STYLE_PRESETS)[number];

export const CATEGORIES: { id: ClothingCategory; label: string; plural: string }[] = [
  { id: 'top', label: 'Top', plural: 'Tops' },
  { id: 'bottom', label: 'Bottom', plural: 'Bottoms' },
  { id: 'outerwear', label: 'Outerwear', plural: 'Outerwear' },
  { id: 'shoes', label: 'Shoes', plural: 'Shoes' },
  { id: 'dress', label: 'Dress / One-Piece', plural: 'Dresses' },
  { id: 'accessory', label: 'Accessory', plural: 'Accessories' },
];

export const WARMTH_OPTIONS: { id: WarmthLevel; label: string; hint: string }[] = [
  { id: 'light', label: 'Light', hint: 'Warm / Summer' },
  { id: 'medium', label: 'Medium', hint: 'Mild / Layering' },
  { id: 'heavy', label: 'Heavy', hint: 'Cold / Winter' },
];

export const GEMINI_MODELS = [
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Fast & Current)' },
  { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Stable Workhorse)' },
  { id: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro (Deep Reasoning)' },
] as const;

export interface ClothingAnalysis {
  isClothing: boolean;
  name: string;
  category: ClothingCategory;
  subCategory: string;
  colors: string[];
  warmth: WarmthLevel;
  styles: string[];
  waterResistant: boolean;
  notes: string;
}

export interface ClothingItem extends ClothingAnalysis {
  id: string;
  imageUri: string;
  createdAt: number;
}

export interface WeatherInfo {
  city: string;
  latitude: number;
  longitude: number;
  temperatureF: number;
  temperatureC: number;
  feelsLikeF: number;
  feelsLikeC: number;
  highF: number;
  lowF: number;
  highC: number;
  lowC: number;
  windMph: number;
  windKmh: number;
  precipProb: number;
  weatherCode: number;
  condition: string;
  fetchedAt: number;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface OutfitRecommendation {
  id: string;
  title: string;
  itemIds: string[];
  reasoning: string;
  webStyleTip: string;
  missingNote?: string;
  sources: GroundingSource[];
  searchQueries: string[];
  style: string;
  occasion: string;
  weatherSummary: string;
  createdAt: number;
  isFavorite?: boolean;
}

export interface AppSettings {
  hasCompletedOnboarding: boolean;
  geminiApiKey: string;
  geminiModel: string;
  selectedStyle: string;
  customStyleNote: string;
  height: string;
  useCelsius: boolean;
  manualCity: string;
  useWebSearch: boolean;
}
