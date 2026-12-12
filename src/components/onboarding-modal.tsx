import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/theme';
import { useWardrobe } from '@/context/wardrobe-context';
import { STYLE_PRESETS } from '@/types/wardrobe';

const STYLE_DESCRIPTIONS: Record<string, string> = {
  Casual: 'Relaxed everyday staples, tees, denim, and sneakers',
  Streetwear: 'Hoodies, oversized silhouettes, cargos, statement kicks',
  'Smart Casual': 'Polished layers, knitwear, chinos, clean loafers or sneakers',
  Minimalist: 'Clean lines, neutral palette, timeless understated pieces',
  Business: 'Tailored trousers, button-downs, blazers, dress shoes',
  Athleisure: 'Sporty tech fabrics, joggers, zip layers, runners',
  Cozy: 'Soft knits, fleece, warm textures, easy comfort',
  'Night Out': 'Sharp jackets, darker tones, elevated evening fits',
};

export function OnboardingModal() {
  const scheme = useColorScheme();
  const theme = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const { isHydrated, settings, updateSettings } = useWardrobe();

  const [step, setStep] = useState<0 | 1>(0);
  const [selectedStyle, setSelectedStyle] = useState(settings.selectedStyle);
  const [customStyleNote, setCustomStyleNote] = useState(settings.customStyleNote);
  const [heightUnit, setHeightUnit] = useState<'ft' | 'cm'>('ft');
  const [feet, setFeet] = useState('5');
  const [inches, setInches] = useState('9');
  const [cm, setCm] = useState('175');
  const [apiKey, setApiKey] = useState(settings.geminiApiKey);

  if (!isHydrated || settings.hasCompletedOnboarding) {
    return null;
  }

  const formatHeight = (): string => {
    if (heightUnit === 'cm') {
      const n = parseInt(cm.trim(), 10);
      return Number.isFinite(n) && n > 80 && n < 260 ? `${n} cm` : '';
    }
    const f = parseInt(feet.trim(), 10);
    const inc = parseInt(inches.trim() || '0', 10);
    if (Number.isFinite(f) && f >= 3 && f <= 8) {
      const safeInc = Number.isFinite(inc) && inc >= 0 && inc <= 11 ? inc : 0;
      const totalCm = Math.round((f * 12 + safeInc) * 2.54);
      return `${f}'${safeInc}" (${totalCm} cm)`;
    }
    return '';
  };

  const handleFinish = async () => {
    await updateSettings({
      hasCompletedOnboarding: true,
      selectedStyle,
      customStyleNote: customStyleNote.trim(),
      height: formatHeight() || settings.height,
      geminiApiKey: apiKey.trim() || settings.geminiApiKey,
    });
  };

  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen">
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.progressRow}>
              <View style={[styles.dot, { backgroundColor: theme.accent }]} />
              <View
                style={[
                  styles.dot,
                  { backgroundColor: step === 1 ? theme.accent : theme.border },
                ]}
              />
            </View>

            {step === 0 ? (
              <View style={styles.stepWrap}>
                <View style={[styles.iconBadge, { backgroundColor: theme.accentSoft }]}>
                  <Ionicons name="sparkles" size={26} color={theme.accent} />
                </View>
                <Text style={[styles.title, { color: theme.text }]}>
                  How do you like to dress?
                </Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                  Pick your go-to style once now so ClosetCast tailors outfits to your taste. You
                  can switch anytime.
                </Text>

                <View style={styles.styleGrid}>
                  {STYLE_PRESETS.map((styleName) => {
                    const selected = selectedStyle === styleName;
                    return (
                      <Pressable
                        key={styleName}
                        onPress={() => setSelectedStyle(styleName)}
                        style={[
                          styles.styleCard,
                          {
                            backgroundColor: selected
                              ? theme.accentSoft
                              : theme.backgroundElement,
                            borderColor: selected ? theme.accent : theme.border,
                          },
                        ]}>
                        <View style={styles.styleCardTop}>
                          <Text
                            style={[
                              styles.styleName,
                              { color: selected ? theme.accentText : theme.text },
                            ]}>
                            {styleName}
                          </Text>
                          {selected ? (
                            <Ionicons name="checkmark-circle" size={18} color={theme.accent} />
                          ) : null}
                        </View>
                        <Text
                          style={[styles.styleDesc, { color: theme.textSecondary }]}
                          numberOfLines={2}>
                          {STYLE_DESCRIPTIONS[styleName] ?? ''}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.field}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    Optional Vibe / Fit Notes
                  </Text>
                  <TextInput
                    value={customStyleNote}
                    onChangeText={setCustomStyleNote}
                    placeholder="e.g., boxy tees, earth tones, avoid tight fits"
                    placeholderTextColor={theme.textSecondary}
                    style={[
                      styles.input,
                      {
                        color: theme.text,
                        backgroundColor: theme.backgroundElement,
                        borderColor: theme.border,
                      },
                    ]}
                  />
                </View>

                <Pressable
                  onPress={() => setStep(1)}
                  style={[styles.primaryBtn, { backgroundColor: theme.accent }]}>
                  <Text style={styles.primaryBtnText}>Continue</Text>
                  <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                </Pressable>
              </View>
            ) : (
              <View style={styles.stepWrap}>
                <View style={[styles.iconBadge, { backgroundColor: theme.accentSoft }]}>
                  <Ionicons name="resize-outline" size={26} color={theme.accent} />
                </View>
                <Text style={[styles.title, { color: theme.text }]}>
                  Your height &amp; Gemini key
                </Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                  Your height helps the AI judge proportions—like coat length, cropped layers, and
                  silhouette balance.
                </Text>

                <View
                  style={[
                    styles.card,
                    { backgroundColor: theme.backgroundElement, borderColor: theme.border },
                  ]}>
                  <View style={styles.cardHeader}>
                    <Text style={[styles.cardTitle, { color: theme.text }]}>Height Reference</Text>
                    <View
                      style={[
                        styles.unitToggle,
                        { backgroundColor: theme.background, borderColor: theme.border },
                      ]}>
                      <Pressable
                        onPress={() => setHeightUnit('ft')}
                        style={[
                          styles.unitBtn,
                          heightUnit === 'ft' && { backgroundColor: theme.accent },
                        ]}>
                        <Text
                          style={[
                            styles.unitText,
                            { color: heightUnit === 'ft' ? '#FFFFFF' : theme.textSecondary },
                          ]}>
                          ft / in
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setHeightUnit('cm')}
                        style={[
                          styles.unitBtn,
                          heightUnit === 'cm' && { backgroundColor: theme.accent },
                        ]}>
                        <Text
                          style={[
                            styles.unitText,
                            { color: heightUnit === 'cm' ? '#FFFFFF' : theme.textSecondary },
                          ]}>
                          cm
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  {heightUnit === 'ft' ? (
                    <View style={styles.heightRow}>
                      <View style={styles.heightCol}>
                        <Text style={[styles.label, { color: theme.textSecondary }]}>Feet</Text>
                        <TextInput
                          value={feet}
                          onChangeText={setFeet}
                          keyboardType="number-pad"
                          maxLength={1}
                          style={[
                            styles.input,
                            {
                              color: theme.text,
                              backgroundColor: theme.background,
                              borderColor: theme.border,
                            },
                          ]}
                        />
                      </View>
                      <View style={styles.heightCol}>
                        <Text style={[styles.label, { color: theme.textSecondary }]}>Inches</Text>
                        <TextInput
                          value={inches}
                          onChangeText={setInches}
                          keyboardType="number-pad"
                          maxLength={2}
                          style={[
                            styles.input,
                            {
                              color: theme.text,
                              backgroundColor: theme.background,
                              borderColor: theme.border,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  ) : (
                    <View style={styles.field}>
                      <Text style={[styles.label, { color: theme.textSecondary }]}>
                        Centimeters
                      </Text>
                      <TextInput
                        value={cm}
                        onChangeText={setCm}
                        keyboardType="number-pad"
                        maxLength={3}
                        placeholder="e.g., 175"
                        placeholderTextColor={theme.textSecondary}
                        style={[
                          styles.input,
                          {
                            color: theme.text,
                            backgroundColor: theme.background,
                            borderColor: theme.border,
                          },
                        ]}
                      />
                    </View>
                  )}
                </View>

                <View
                  style={[
                    styles.card,
                    { backgroundColor: theme.backgroundElement, borderColor: theme.border },
                  ]}>
                  <View style={styles.cardHeader}>
                    <Text style={[styles.cardTitle, { color: theme.text }]}>
                      Gemini API Key (Optional now)
                    </Text>
                    <Pressable
                      onPress={() => WebBrowser.openBrowserAsync('https://aistudio.google.com/apikey')}
                      style={[styles.linkPill, { backgroundColor: theme.accentSoft }]}>
                      <Text style={[styles.linkPillText, { color: theme.accentText }]}>
                        Get Key
                      </Text>
                      <Ionicons name="open-outline" size={12} color={theme.accentText} />
                    </Pressable>
                  </View>
                  <TextInput
                    value={apiKey}
                    onChangeText={setApiKey}
                    placeholder="Paste AIza... key (or add later in Settings)"
                    placeholderTextColor={theme.textSecondary}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={[
                      styles.input,
                      {
                        color: theme.text,
                        backgroundColor: theme.background,
                        borderColor: theme.border,
                      },
                    ]}
                  />
                </View>

                <View style={styles.actionsRow}>
                  <Pressable
                    onPress={() => setStep(0)}
                    style={[
                      styles.secondaryBtn,
                      { backgroundColor: theme.backgroundElement, borderColor: theme.border },
                    ]}>
                    <Text style={[styles.secondaryBtnText, { color: theme.text }]}>Back</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleFinish}
                    style={[styles.primaryBtnFlex, { backgroundColor: theme.accent }]}>
                    <Text style={styles.primaryBtnText}>Start Using ClosetCast</Text>
                  </Pressable>
                </View>
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 36,
    gap: 18,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    marginTop: 4,
  },
  dot: {
    width: 28,
    height: 5,
    borderRadius: 999,
  },
  stepWrap: {
    gap: 14,
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  styleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  styleCard: {
    width: '48%',
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 12,
    gap: 4,
  },
  styleCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  styleName: {
    fontSize: 15,
    fontWeight: '700',
  },
  styleDesc: {
    fontSize: 12,
    lineHeight: 16,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
  },
  card: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  unitToggle: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 999,
    padding: 2,
  },
  unitBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  unitText: {
    fontSize: 12,
    fontWeight: '700',
  },
  heightRow: {
    flexDirection: 'row',
    gap: 12,
  },
  heightCol: {
    flex: 1,
    gap: 6,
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
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 16,
    marginTop: 4,
  },
  primaryBtnFlex: {
    flex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    borderRadius: 16,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  secondaryBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
