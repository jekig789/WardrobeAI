import * as SplashScreen from 'expo-splash-screen';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

import { deletePersistedImage } from '@/services/image-storage';
import {
  DEFAULT_SETTINGS,
  loadCloset,
  loadOutfits,
  loadSettings,
  saveCloset,
  saveOutfits,
  saveSettings,
} from '@/services/storage';
import { fetchLocalWeather } from '@/services/weather';
import type { AppSettings, ClothingItem, OutfitRecommendation, WeatherInfo } from '@/types/wardrobe';

interface WardrobeContextValue {
  isHydrated: boolean;
  closet: ClothingItem[];
  settings: AppSettings;
  outfits: OutfitRecommendation[];
  weather: WeatherInfo | null;
  weatherLoading: boolean;
  weatherError: string | null;
  refreshWeather: (overrideCity?: string) => Promise<WeatherInfo | null>;
  addClosetItem: (item: ClothingItem) => Promise<void>;
  updateClosetItem: (item: ClothingItem) => Promise<void>;
  deleteClosetItem: (id: string) => Promise<void>;
  clearCloset: () => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  saveGeneratedOutfits: (newOutfits: OutfitRecommendation[]) => Promise<void>;
  toggleFavoriteOutfit: (outfitId: string) => Promise<void>;
}

const WardrobeContext = createContext<WardrobeContextValue | null>(null);

export function WardrobeProvider({ children }: { children: React.ReactNode }) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [closet, setCloset] = useState<ClothingItem[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [outfits, setOutfits] = useState<OutfitRecommendation[]>([]);
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const refreshWeather = useCallback(
    async (overrideCity?: string): Promise<WeatherInfo | null> => {
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const city = overrideCity !== undefined ? overrideCity : settings.manualCity;
        const info = await fetchLocalWeather(city);
        setWeather(info);
        return info;
      } catch (err) {
        setWeatherError(err instanceof Error ? err.message : 'Unable to fetch weather.');
        return null;
      } finally {
        setWeatherLoading(false);
      }
    },
    [settings.manualCity]
  );

  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      const [loadedCloset, loadedSettings, loadedOutfits] = await Promise.all([
        loadCloset(),
        loadSettings(),
        loadOutfits(),
      ]);
      if (!mounted) return;
      setCloset(loadedCloset);
      setSettings(loadedSettings);
      setOutfits(loadedOutfits);
      setIsHydrated(true);
      SplashScreen.hideAsync().catch(() => {});
    }
    hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated || !settings.hasCompletedOnboarding) {
      return;
    }
    let active = true;
    setWeatherLoading(true);
    fetchLocalWeather(settings.manualCity)
      .then((info) => {
        if (active) setWeather(info);
      })
      .catch((err) => {
        if (active) {
          setWeatherError(err instanceof Error ? err.message : 'Unable to fetch weather.');
        }
      })
      .finally(() => {
        if (active) setWeatherLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isHydrated, settings.hasCompletedOnboarding, settings.manualCity]);

  const addClosetItem = useCallback(async (item: ClothingItem) => {
    setCloset((prev) => {
      const next = [item, ...prev];
      saveCloset(next).catch(() => {});
      return next;
    });
  }, []);

  const updateClosetItem = useCallback(async (updated: ClothingItem) => {
    setCloset((prev) => {
      const next = prev.map((item) => (item.id === updated.id ? updated : item));
      saveCloset(next).catch(() => {});
      return next;
    });
  }, []);

  const deleteClosetItem = useCallback(async (id: string) => {
    let targetUri = '';
    setCloset((prev) => {
      const target = prev.find((item) => item.id === id);
      targetUri = target?.imageUri ?? '';
      const next = prev.filter((item) => item.id !== id);
      saveCloset(next).catch(() => {});
      return next;
    });
    if (targetUri) {
      await deletePersistedImage(targetUri);
    }
    setOutfits((prev) => {
      const next = prev
        .map((outfit) => ({
          ...outfit,
          itemIds: outfit.itemIds.filter((itemId) => itemId !== id),
        }))
        .filter((outfit) => outfit.itemIds.length > 0);
      saveOutfits(next).catch(() => {});
      return next;
    });
  }, []);

  const clearCloset = useCallback(async () => {
    const current = [...closet];
    setCloset([]);
    setOutfits([]);
    await Promise.all([
      saveCloset([]),
      saveOutfits([]),
      ...current.map((item) => deletePersistedImage(item.imageUri)),
    ]);
  }, [closet]);

  const updateSettings = useCallback(async (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next).catch(() => {});
      return next;
    });
  }, []);

  const saveGeneratedOutfits = useCallback(async (newOutfits: OutfitRecommendation[]) => {
    setOutfits((prev) => {
      const favorites = prev.filter((o) => o.isFavorite);
      const merged = [...newOutfits, ...favorites].slice(0, 12);
      saveOutfits(merged).catch(() => {});
      return merged;
    });
  }, []);

  const toggleFavoriteOutfit = useCallback(async (outfitId: string) => {
    setOutfits((prev) => {
      const next = prev.map((o) =>
        o.id === outfitId ? { ...o, isFavorite: !o.isFavorite } : o
      );
      saveOutfits(next).catch(() => {});
      return next;
    });
  }, []);

  return (
    <WardrobeContext.Provider
      value={{
        isHydrated,
        closet,
        settings,
        outfits,
        weather,
        weatherLoading,
        weatherError,
        refreshWeather,
        addClosetItem,
        updateClosetItem,
        deleteClosetItem,
        clearCloset,
        updateSettings,
        saveGeneratedOutfits,
        toggleFavoriteOutfit,
      }}>
      {children}
    </WardrobeContext.Provider>
  );
}

export function useWardrobe(): WardrobeContextValue {
  const ctx = useContext(WardrobeContext);
  if (!ctx) {
    throw new Error('useWardrobe must be used inside WardrobeProvider.');
  }
  return ctx;
}
