import { Ionicons } from '@expo/vector-icons';
import * as Updates from 'expo-updates';
import * as WebBrowser from 'expo-web-browser';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/theme';
import { useWardrobe } from '@/context/wardrobe-context';
import { testGeminiKey } from '@/services/gemini';
import { GEMINI_MODELS } from '@/types/wardrobe';

export default function SettingsScreen() {
  const scheme = useColorScheme();
  const theme = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const { settings, closet, updateSettings, refreshWeather, clearCloset } = useWardrobe();

  const [apiKeyDraft, setApiKeyDraft] = useState(settings.geminiApiKey);
  const [cityDraft, setCityDraft] = useState(settings.manualCity);
  const [heightDraft, setHeightDraft] = useState(settings.height);
  const [styleNoteDraft, setStyleNoteDraft] = useState(settings.customStyleNote);
  const [showKey, setShowKey] = useState(false);
  const [testingKey, setTestingKey] = useState(false);
  const [keyStatus, setKeyStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateNote, setUpdateNote] = useState<string | null>(null);

  useEffect(() => {
    setApiKeyDraft(settings.geminiApiKey);
    setCityDraft(settings.manualCity);
    setHeightDraft(settings.height);
    setStyleNoteDraft(settings.customStyleNote);
  }, [settings.geminiApiKey, settings.manualCity, settings.height, settings.customStyleNote]);

  const handleSaveKey = async () => {
    const cleaned = apiKeyDraft.trim();
    await updateSettings({ geminiApiKey: cleaned });
    setKeyStatus({ ok: true, text: cleaned ? 'API key saved on this device.' : 'API key cleared.' });
  };

  const handleTestKey = async () => {
    const cleaned = apiKeyDraft.trim();
    if (!cleaned) {
      setKeyStatus({ ok: false, text: 'Paste your Gemini API key first.' });
      return;
    }
    setTestingKey(true);
    setKeyStatus(null);
    try {
      await updateSettings({ geminiApiKey: cleaned });
      await testGeminiKey(cleaned, settings.geminiModel);
      setKeyStatus({ ok: true, text: `Connected to ${settings.geminiModel} successfully.` });
    } catch (err) {
      setKeyStatus({
        ok: false,
        text: err instanceof Error ? err.message : 'Key test failed.',
      });
    } finally {
      setTestingKey(false);
    }
  };

  const handleSaveCity = async () => {
    const cleaned = cityDraft.trim();
    await updateSettings({ manualCity: cleaned });
    await refreshWeather(cleaned);
    Alert.alert(
      'Location Updated',
      cleaned ? `Weather set to ${cleaned}.` : 'Switched back to automatic iPhone GPS weather.'
    );
  };

  const handleCheckUpdates = async () => {
    if (!Updates.isEnabled) {
      setUpdateNote('OTA updates apply when running your standalone SideStore app build.');
      return;
    }
    setCheckingUpdate(true);
    setUpdateNote(null);
    try {
      const check = await Updates.checkForUpdateAsync();
      if (!check.isAvailable) {
        setUpdateNote('You are already on the latest version.');
      } else {
        setUpdateNote('Downloading update...');
        await Updates.fetchUpdateAsync();
        Alert.alert('Update Ready', 'Restart ClosetCast now to apply the latest fixes.', [
          { text: 'Later', style: 'cancel' },
          { text: 'Restart Now', onPress: () => Updates.reloadAsync() },
        ]);
      }
    } catch (err) {
      setUpdateNote(err instanceof Error ? err.message : 'Could not check for updates.');
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleClearCloset = () => {
    Alert.alert(
      'Clear Entire Closet?',
      `This deletes all ${closet.length} uploaded clothing photos and saved outfits from this device.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: () => clearCloset(),
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>Settings</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            All keys, clothes, and photos stay locally on your phone
          </Text>
        </View>

        {/* Gemini API Section */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.backgroundElement, borderColor: theme.border },
          ]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Google Gemini API</Text>
            <Pressable
              onPress={() => WebBrowser.openBrowserAsync('https://aistudio.google.com/apikey')}
              style={[styles.linkPill, { backgroundColor: theme.accentSoft }]}>
              <Text style={[styles.linkPillText, { color: theme.accentText }]}>Get Free Key</Text>
              <Ionicons name="open-outline" size={13} color={theme.accentText} />
            </Pressable>
          </View>

          <View style={styles.keyInputRow}>
            <TextInput
              value={apiKeyDraft}
              onChangeText={setApiKeyDraft}
              placeholder="Paste AIza... Gemini API key"
              placeholderTextColor={theme.textSecondary}
              secureTextEntry={!showKey}
              autoCapitalize="none"
              autoCorrect={false}
              style={[
                styles.input,
                styles.keyInput,
                { color: theme.text, backgroundColor: theme.background, borderColor: theme.border },
              ]}
            />
            <Pressable
              onPress={() => setShowKey((v) => !v)}
              style={[
                styles.eyeBtn,
                { backgroundColor: theme.background, borderColor: theme.border },
              ]}>
              <Ionicons
                name={showKey ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={theme.textSecondary}
              />
            </Pressable>
          </View>

          <View style={styles.btnRow}>
            <Pressable
              onPress={handleSaveKey}
              style={[
                styles.btnSecondary,
                { backgroundColor: theme.background, borderColor: theme.border },
              ]}>
              <Text style={[styles.btnSecondaryText, { color: theme.text }]}>Save Key</Text>
            </Pressable>
            <Pressable
              onPress={handleTestKey}
              disabled={testingKey}
              style={[styles.btnPrimary, { backgroundColor: theme.accent }]}>
              {testingKey ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.btnPrimaryText}>Save & Test</Text>
              )}
            </Pressable>
          </View>

          {keyStatus ? (
            <View
              style={[
                styles.statusPill,
                { backgroundColor: keyStatus.ok ? theme.successSoft : theme.dangerSoft },
              ]}>
              <Ionicons
                name={keyStatus.ok ? 'checkmark-circle' : 'alert-circle'}
                size={16}
                color={keyStatus.ok ? theme.success : theme.danger}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: keyStatus.ok ? theme.success : theme.danger },
                ]}>
                {keyStatus.text}
              </Text>
            </View>
          ) : null}

          <Text style={[styles.subLabel, { color: theme.textSecondary }]}>Gemini Model</Text>
          <View style={styles.modelList}>
            {GEMINI_MODELS.map((m) => {
              const selected = settings.geminiModel === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => updateSettings({ geminiModel: m.id })}
                  style={[
                    styles.modelOption,
                    {
                      backgroundColor: selected ? theme.accentSoft : theme.background,
                      borderColor: selected ? theme.accent : theme.border,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.modelLabel,
                      { color: selected ? theme.accentText : theme.text },
                    ]}>
                    {m.label}
                  </Text>
                  {selected ? (
                    <Ionicons name="checkmark-circle" size={18} color={theme.accent} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.switchRow, { borderTopColor: theme.border }]}>
            <View style={styles.switchTextWrap}>
              <Text style={[styles.switchTitle, { color: theme.text }]}>
                Online Style Research (Google Search)
              </Text>
              <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
                Lets Gemini look up weather-dressing & style tips online while strictly using your
                closet
              </Text>
            </View>
            <Switch
              value={settings.useWebSearch}
              onValueChange={(useWebSearch) => updateSettings({ useWebSearch })}
              trackColor={{ false: theme.backgroundSelected, true: theme.accent }}
            />
          </View>
        </View>

        {/* Weather & Preferences */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.backgroundElement, borderColor: theme.border },
          ]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Weather & Style Preferences</Text>

          <View style={styles.switchRowPlain}>
            <View style={styles.switchTextWrap}>
              <Text style={[styles.switchTitle, { color: theme.text }]}>
                Irish / Metric Weather (°C &amp; km/h)
              </Text>
              <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
                On = °C &amp; km/h • Off = °F &amp; mph (height stays in feet)
              </Text>
            </View>
            <Switch
              value={settings.useCelsius}
              onValueChange={(useCelsius) => updateSettings({ useCelsius })}
              trackColor={{ false: theme.backgroundSelected, true: theme.accent }}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.subLabel, { color: theme.textSecondary }]}>
              Manual City Override (leave blank for GPS)
            </Text>
            <View style={styles.cityRow}>
              <TextInput
                value={cityDraft}
                onChangeText={setCityDraft}
                placeholder="e.g., Austin, TX"
                placeholderTextColor={theme.textSecondary}
                style={[
                  styles.input,
                  styles.cityInput,
                  { color: theme.text, backgroundColor: theme.background, borderColor: theme.border },
                ]}
              />
              <Pressable
                onPress={handleSaveCity}
                style={[styles.cityBtn, { backgroundColor: theme.accent }]}>
                <Text style={styles.btnPrimaryText}>Apply</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.field}>
            <Text style={[styles.subLabel, { color: theme.textSecondary }]}>
              Height (for outfit proportions)
            </Text>
            <TextInput
              value={heightDraft}
              onChangeText={setHeightDraft}
              onBlur={() => updateSettings({ height: heightDraft.trim() })}
              placeholder={`e.g., 5'10" or 178 cm`}
              placeholderTextColor={theme.textSecondary}
              style={[
                styles.input,
                { color: theme.text, backgroundColor: theme.background, borderColor: theme.border },
              ]}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.subLabel, { color: theme.textSecondary }]}>
              Personal Style Notes
            </Text>
            <TextInput
              value={styleNoteDraft}
              onChangeText={setStyleNoteDraft}
              onBlur={() => updateSettings({ customStyleNote: styleNoteDraft.trim() })}
              placeholder="e.g., I prefer neutral colors, hate tight collars, run cold"
              placeholderTextColor={theme.textSecondary}
              multiline
              style={[
                styles.input,
                styles.multilineInput,
                { color: theme.text, backgroundColor: theme.background, borderColor: theme.border },
              ]}
            />
          </View>

          <Pressable
            onPress={() => updateSettings({ hasCompletedOnboarding: false })}
            style={[
              styles.btnSecondary,
              { backgroundColor: theme.background, borderColor: theme.border },
            ]}>
            <Text style={[styles.btnSecondaryText, { color: theme.text }]}>
              Re-run Style &amp; Height Setup
            </Text>
          </Pressable>
        </View>

        {/* App Updates & Wardrobe Data */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.backgroundElement, borderColor: theme.border },
          ]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>App Updates &amp; Data</Text>
          <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
            {Updates.isEnabled
              ? `Connected to ${Updates.channel || 'production'} channel for instant fixes.`
              : 'Running in Expo Go / dev mode (updates stream live from your PC).'}
          </Text>
          <Pressable
            onPress={handleCheckUpdates}
            disabled={checkingUpdate}
            style={[
              styles.btnSecondary,
              { backgroundColor: theme.background, borderColor: theme.border },
            ]}>
            {checkingUpdate ? (
              <ActivityIndicator size="small" color={theme.accent} />
            ) : (
              <Text style={[styles.btnSecondaryText, { color: theme.text }]}>
                Check for App Updates
              </Text>
            )}
          </Pressable>
          {updateNote ? (
            <Text style={[styles.switchSub, { color: theme.accentText }]}>{updateNote}</Text>
          ) : null}
          <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
            {closet.length} clothing {closet.length === 1 ? 'item' : 'items'} stored locally on this
            device.
          </Text>
          <Pressable
            onPress={handleClearCloset}
            disabled={closet.length === 0}
            style={[
              styles.dangerBtn,
              { backgroundColor: theme.dangerSoft },
              closet.length === 0 && { opacity: 0.45 },
            ]}>
            <Ionicons name="trash-outline" size={16} color={theme.danger} />
            <Text style={[styles.dangerText, { color: theme.danger }]}>Clear Entire Closet</Text>
          </Pressable>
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
  header: {
    gap: 2,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '500',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  linkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  linkPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  keyInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
  },
  keyInput: {
    flex: 1,
  },
  eyeBtn: {
    width: 44,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  btnSecondary: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  btnSecondaryText: {
    fontSize: 14,
    fontWeight: '700',
  },
  btnPrimary: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  btnPrimaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
  },
  statusText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  subLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  modelList: {
    gap: 8,
  },
  modelOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  modelLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 12,
  },
  switchRowPlain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchTextWrap: {
    flex: 1,
    gap: 2,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  switchSub: {
    fontSize: 12,
    lineHeight: 17,
  },
  field: {
    gap: 6,
  },
  cityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  cityInput: {
    flex: 1,
  },
  cityBtn: {
    borderRadius: 12,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  multilineInput: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  dangerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    paddingVertical: 12,
  },
  dangerText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
