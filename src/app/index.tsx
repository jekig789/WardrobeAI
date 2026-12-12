import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OutfitCard } from '@/components/outfit-card';
import { Colors } from '@/constants/theme';
import { useWardrobe } from '@/context/wardrobe-context';
import { generateOutfitsFromCloset } from '@/services/gemini';
import { weatherIconName } from '@/services/weather';
import { STYLE_PRESETS } from '@/types/wardrobe';

export default function OutfitsScreen() {
  const scheme = useColorScheme();
  const theme = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const router = useRouter();

  const {
    closet,
    settings,
    outfits,
    weather,
    weatherLoading,
    weatherError,
    refreshWeather,
    updateSettings,
    saveGeneratedOutfits,
    toggleFavoriteOutfit,
  } = useWardrobe();

  const [occasion, setOccasion] = useState('');
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [showCityPrompt, setShowCityPrompt] = useState(false);
  const [cityDraft, setCityDraft] = useState(settings.manualCity);

  const closetMap = useMemo(() => new Map(closet.map((item) => [item.id, item])), [closet]);

  const handleGenerate = async () => {
    setGenerateError(null);
    if (!settings.geminiApiKey.trim()) {
      setGenerateError('Add your Gemini API key in Settings first.');
      return;
    }
    if (closet.length < 2) {
      setGenerateError('Scan or upload at least 2 clothing items to your Closet first.');
      return;
    }
    let activeWeather = weather;
    if (!activeWeather) {
      activeWeather = await refreshWeather();
    }
    if (!activeWeather) {
      setGenerateError(
        weatherError || 'Weather is needed first. Tap the weather card to allow GPS or set a city.'
      );
      return;
    }

    setGenerating(true);
    try {
      const results = await generateOutfitsFromCloset({
        closet,
        weather: activeWeather,
        style: settings.selectedStyle,
        occasion,
        customNote: settings.customStyleNote,
        height: settings.height,
        useWebSearch: settings.useWebSearch,
        useCelsius: settings.useCelsius,
        apiKey: settings.geminiApiKey,
        model: settings.geminiModel,
      });
      await saveGeneratedOutfits(results);
    } catch (err) {
      setGenerateError(err instanceof Error ? err.message : 'Failed to generate outfits.');
    } finally {
      setGenerating(false);
    }
  };

  const handleApplyCity = async () => {
    const trimmed = cityDraft.trim();
    await updateSettings({ manualCity: trimmed });
    setShowCityPrompt(false);
    await refreshWeather(trimmed);
  };

  const displayTemp = weather
    ? settings.useCelsius
      ? `${weather.temperatureC}°C`
      : `${weather.temperatureF}°F`
    : '--';
  const displayRange = weather
    ? settings.useCelsius
      ? `H ${weather.highC}° • L ${weather.lowC}° • Feels ${weather.feelsLikeC}°`
      : `H ${weather.highF}° • L ${weather.lowF}° • Feels ${weather.feelsLikeF}°`
    : '';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.topHeader}>
          <View>
            <Text style={[styles.appTitle, { color: theme.text }]}>ClosetCast</Text>
            <Text style={[styles.appSubtitle, { color: theme.textSecondary }]}>
              {closet.length} {closet.length === 1 ? 'item' : 'items'} in your wardrobe
              {settings.height ? ` • ${settings.height}` : ''}
            </Text>
          </View>
          <Pressable
            onPress={() => router.push('/scan')}
            style={({ pressed }) => [
              styles.quickAddBtn,
              { backgroundColor: theme.accentSoft },
              pressed && { opacity: 0.75 },
            ]}>
            <Ionicons name="add" size={18} color={theme.accentText} />
            <Text style={[styles.quickAddText, { color: theme.accentText }]}>Add Clothes</Text>
          </Pressable>
        </View>

        {/* Live Weather Card */}
        <View
          style={[
            styles.weatherCard,
            { backgroundColor: theme.backgroundElement, borderColor: theme.border },
          ]}>
          <View style={styles.weatherTopRow}>
            <View style={styles.weatherLeft}>
              <Ionicons
                name={(weather ? weatherIconName(weather.weatherCode) : 'partly-sunny-outline') as never}
                size={30}
                color={theme.accent}
              />
              <View style={styles.weatherCityBlock}>
                <Text style={[styles.weatherCity, { color: theme.text }]} numberOfLines={1}>
                  {weather ? weather.city : weatherLoading ? 'Checking weather...' : 'Weather unavailable'}
                </Text>
                <Text style={[styles.weatherCondition, { color: theme.textSecondary }]}>
                  {weather
                    ? `${weather.condition} • ${weather.precipProb}% rain • ${
                        settings.useCelsius
                          ? `${weather.windKmh ?? Math.round(weather.windMph * 1.60934)} km/h`
                          : `${weather.windMph} mph`
                      }`
                    : weatherError || 'Tap refresh or set city'}
                </Text>
              </View>
            </View>

            <View style={styles.weatherRight}>
              <Text style={[styles.weatherTemp, { color: theme.text }]}>{displayTemp}</Text>
              <View style={styles.weatherActions}>
                <Pressable onPress={() => setShowCityPrompt((v) => !v)} hitSlop={8}>
                  <Ionicons name="location-outline" size={18} color={theme.textSecondary} />
                </Pressable>
                <Pressable onPress={() => refreshWeather()} hitSlop={8} disabled={weatherLoading}>
                  {weatherLoading ? (
                    <ActivityIndicator size="small" color={theme.accent} />
                  ) : (
                    <Ionicons name="refresh-outline" size={18} color={theme.textSecondary} />
                  )}
                </Pressable>
              </View>
            </View>
          </View>

          {displayRange ? (
            <Text style={[styles.weatherRange, { color: theme.textSecondary }]}>{displayRange}</Text>
          ) : null}

          {showCityPrompt ? (
            <View style={[styles.cityInputRow, { borderTopColor: theme.border }]}>
              <TextInput
                value={cityDraft}
                onChangeText={setCityDraft}
                placeholder="City name (leave blank for GPS)"
                placeholderTextColor={theme.textSecondary}
                style={[
                  styles.cityInput,
                  { color: theme.text, backgroundColor: theme.background, borderColor: theme.border },
                ]}
                returnKeyType="done"
                onSubmitEditing={handleApplyCity}
              />
              <Pressable
                onPress={handleApplyCity}
                style={[styles.citySaveBtn, { backgroundColor: theme.accent }]}>
                <Text style={styles.citySaveText}>Update</Text>
              </Pressable>
            </View>
          ) : null}
        </View>

        {/* Style & Occasion Picker */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: theme.text }]}>Selected Style</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}>
            {STYLE_PRESETS.map((styleName) => {
              const selected = settings.selectedStyle === styleName;
              return (
                <Pressable
                  key={styleName}
                  onPress={() => updateSettings({ selectedStyle: styleName })}
                  style={[
                    styles.styleChip,
                    {
                      backgroundColor: selected ? theme.accent : theme.backgroundElement,
                      borderColor: selected ? theme.accent : theme.border,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.styleChipText,
                      { color: selected ? '#FFFFFF' : theme.text },
                    ]}>
                    {styleName}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <TextInput
            value={occasion}
            onChangeText={setOccasion}
            placeholder="Optional occasion (e.g., coffee run, rainy commute, dinner)"
            placeholderTextColor={theme.textSecondary}
            style={[
              styles.occasionInput,
              {
                color: theme.text,
                backgroundColor: theme.backgroundElement,
                borderColor: theme.border,
              },
            ]}
          />
        </View>

        {/* Setup Reminders if needed */}
        {!settings.geminiApiKey.trim() || closet.length < 2 ? (
          <View
            style={[
              styles.setupCard,
              { backgroundColor: theme.backgroundElement, borderColor: theme.border },
            ]}>
            <Text style={[styles.setupTitle, { color: theme.text }]}>Quick Setup</Text>
            {!settings.geminiApiKey.trim() ? (
              <Pressable
                onPress={() => router.push('/settings')}
                style={[styles.setupRow, { backgroundColor: theme.warningSoft }]}>
                <Ionicons name="key-outline" size={18} color={theme.warning} />
                <Text style={[styles.setupRowText, { color: theme.text }]}>
                  Add your free Gemini API key in Settings
                </Text>
                <Ionicons name="chevron-forward" size={16} color={theme.textSecondary} />
              </Pressable>
            ) : null}
            {closet.length < 2 ? (
              <Pressable
                onPress={() => router.push('/scan')}
                style={[styles.setupRow, { backgroundColor: theme.accentSoft }]}>
                <Ionicons name="camera-outline" size={18} color={theme.accent} />
                <Text style={[styles.setupRowText, { color: theme.text }]}>
                  Scan at least 2 clothes into your Closet ({closet.length}/2)
                </Text>
                <Ionicons name="chevron-forward" size={16} color={theme.textSecondary} />
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {/* Generate CTA */}
        <Pressable
          onPress={handleGenerate}
          disabled={generating}
          style={({ pressed }) => [
            styles.generateBtn,
            { backgroundColor: theme.accent },
            (pressed || generating) && { opacity: 0.85 },
          ]}>
          {generating ? (
            <>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text style={styles.generateBtnText}>
                {settings.useWebSearch
                  ? 'Checking weather style tips & your closet...'
                  : 'Styling outfits from your closet...'}
              </Text>
            </>
          ) : (
            <>
              <Ionicons name="sparkles" size={19} color="#FFFFFF" />
              <Text style={styles.generateBtnText}>Make Outfits from My Closet</Text>
            </>
          )}
        </Pressable>

        {generateError ? (
          <View style={[styles.errorBox, { backgroundColor: theme.dangerSoft }]}>
            <Ionicons name="alert-circle" size={18} color={theme.danger} />
            <Text style={[styles.errorText, { color: theme.danger }]}>{generateError}</Text>
          </View>
        ) : null}

        {/* Outfit Results */}
        <View style={styles.outfitsList}>
          {outfits.length === 0 ? (
            <View
              style={[
                styles.emptyState,
                { backgroundColor: theme.backgroundElement, borderColor: theme.border },
              ]}>
              <Ionicons name="shirt-outline" size={34} color={theme.textSecondary} />
              <Text style={[styles.emptyTitle, { color: theme.text }]}>No outfits generated yet</Text>
              <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
                Scan clothes in your closet, pick a style above, and tap Make Outfits. Every outfit
                only uses items you uploaded.
              </Text>
            </View>
          ) : (
            outfits.map((outfit) => (
              <OutfitCard
                key={outfit.id}
                outfit={outfit}
                closetMap={closetMap}
                onToggleFavorite={toggleFavoriteOutfit}
              />
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 36,
    gap: 16,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  appTitle: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  appSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 2,
  },
  quickAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  quickAddText: {
    fontSize: 13,
    fontWeight: '700',
  },
  weatherCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  weatherTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  weatherLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  weatherCityBlock: {
    flex: 1,
    gap: 2,
  },
  weatherCity: {
    fontSize: 16,
    fontWeight: '700',
  },
  weatherCondition: {
    fontSize: 13,
    fontWeight: '500',
  },
  weatherRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  weatherTemp: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  weatherActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  weatherRange: {
    fontSize: 12,
    fontWeight: '500',
  },
  cityInputRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  cityInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
  },
  citySaveBtn: {
    borderRadius: 12,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  citySaveText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  section: {
    gap: 10,
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
  chipsRow: {
    gap: 8,
  },
  styleChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  styleChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  occasionInput: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  setupCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  setupTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  setupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: 12,
  },
  setupRowText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  generateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    paddingHorizontal: 18,
    borderRadius: 16,
  },
  generateBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 14,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  outfitsList: {
    gap: 14,
  },
  emptyState: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 26,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptyBody: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
});
