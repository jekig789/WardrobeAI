import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AppSettings, ClothingItem, OutfitRecommendation } from '@/types/wardrobe';

const CLOSET_KEY = 'closetcast:closet:v1';
const SETTINGS_KEY = 'closetcast:settings:v1';
const OUTFITS_KEY = 'closetcast:outfits:v1';

export const DEFAULT_SETTINGS: AppSettings = {
  hasCompletedOnboarding: false,
  geminiApiKey: process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '',
  geminiModel: 'gemini-4-hydrogen',
  selectedStyle: 'Casual',
  customStyleNote: '',
  height: '',
  useCelsius: false,
  manualCity: '',
  useWebSearch: true,
};

export async function loadCloset(): Promise<ClothingItem[]> {
  try {
    const raw = await AsyncStorage.getItem(CLOSET_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveCloset(items: ClothingItem[]): Promise<void> {
  await AsyncStorage.setItem(CLOSET_KEY, JSON.stringify(items));
}

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      geminiApiKey: parsed.geminiApiKey || DEFAULT_SETTINGS.geminiApiKey,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export async function loadOutfits(): Promise<OutfitRecommendation[]> {
  try {
    const raw = await AsyncStorage.getItem(OUTFITS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveOutfits(outfits: OutfitRecommendation[]): Promise<void> {
  await AsyncStorage.setItem(OUTFITS_KEY, JSON.stringify(outfits));
}
