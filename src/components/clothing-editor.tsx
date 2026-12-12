import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';

import { Colors } from '@/constants/theme';
import {
  CATEGORIES,
  STYLE_PRESETS,
  WARMTH_OPTIONS,
  type ClothingAnalysis,
  type ClothingCategory,
  type WarmthLevel,
} from '@/types/wardrobe';

export interface ClothingDraft extends ClothingAnalysis {
  imageUri: string;
}

interface ClothingEditorProps {
  draft: ClothingDraft;
  onChange: (next: ClothingDraft) => void;
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  dangerLabel?: string;
  onDanger?: () => void;
}

export function ClothingEditor({
  draft,
  onChange,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
  dangerLabel,
  onDanger,
}: ClothingEditorProps) {
  const scheme = useColorScheme();
  const theme = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const toggleStyle = (styleName: string) => {
    const exists = draft.styles.includes(styleName);
    const nextStyles = exists
      ? draft.styles.filter((s) => s !== styleName)
      : [...draft.styles, styleName];
    onChange({ ...draft, styles: nextStyles });
  };

  return (
    <View style={styles.container}>
      <View style={styles.previewWrap}>
        <Image source={{ uri: draft.imageUri }} style={styles.previewImage} contentFit="cover" />
      </View>

      {!draft.isClothing ? (
        <View style={[styles.warningBanner, { backgroundColor: theme.warningSoft }]}>
          <Ionicons name="warning-outline" size={18} color={theme.warning} />
          <Text style={[styles.warningText, { color: theme.text }]}>
            Gemini wasn&apos;t sure this is clothing—you can still edit the details and save it.
          </Text>
        </View>
      ) : null}

      <View style={styles.field}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>Item Name</Text>
        <TextInput
          value={draft.name}
          onChangeText={(name) => onChange({ ...draft, name })}
          placeholder="e.g., Charcoal Oversized Hoodie"
          placeholderTextColor={theme.textSecondary}
          style={[
            styles.input,
            { color: theme.text, backgroundColor: theme.background, borderColor: theme.border },
          ]}
        />
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>Category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {CATEGORIES.map((cat) => {
            const selected = draft.category === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => onChange({ ...draft, category: cat.id as ClothingCategory })}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected ? theme.accent : theme.background,
                    borderColor: selected ? theme.accent : theme.border,
                  },
                ]}>
                <Text style={[styles.chipText, { color: selected ? '#FFFFFF' : theme.text }]}>
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>Colors (comma-separated)</Text>
        <TextInput
          value={draft.colors.join(', ')}
          onChangeText={(raw) =>
            onChange({
              ...draft,
              colors: raw
                .split(',')
                .map((c) => c.trim())
                .filter(Boolean),
            })
          }
          placeholder="e.g., Black, Cream"
          placeholderTextColor={theme.textSecondary}
          style={[
            styles.input,
            { color: theme.text, backgroundColor: theme.background, borderColor: theme.border },
          ]}
        />
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>Warmth Level</Text>
        <View style={styles.warmthRow}>
          {WARMTH_OPTIONS.map((opt) => {
            const selected = draft.warmth === opt.id;
            return (
              <Pressable
                key={opt.id}
                onPress={() => onChange({ ...draft, warmth: opt.id as WarmthLevel })}
                style={[
                  styles.warmthBtn,
                  {
                    backgroundColor: selected ? theme.accentSoft : theme.background,
                    borderColor: selected ? theme.accent : theme.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.warmthTitle,
                    { color: selected ? theme.accentText : theme.text },
                  ]}>
                  {opt.label}
                </Text>
                <Text style={[styles.warmthHint, { color: theme.textSecondary }]}>{opt.hint}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>Matching Styles</Text>
        <View style={styles.wrapRow}>
          {STYLE_PRESETS.map((s) => {
            const selected = draft.styles.includes(s);
            return (
              <Pressable
                key={s}
                onPress={() => toggleStyle(s)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected ? theme.accent : theme.background,
                    borderColor: selected ? theme.accent : theme.border,
                  },
                ]}>
                <Text style={[styles.chipText, { color: selected ? '#FFFFFF' : theme.text }]}>
                  {s}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View
        style={[
          styles.switchRow,
          { backgroundColor: theme.background, borderColor: theme.border },
        ]}>
        <View style={styles.switchLabelWrap}>
          <Text style={[styles.switchTitle, { color: theme.text }]}>Water-resistant / Rain-safe</Text>
          <Text style={[styles.switchHint, { color: theme.textSecondary }]}>
            Helpful when recommending outfits on rainy days
          </Text>
        </View>
        <Switch
          value={draft.waterResistant}
          onValueChange={(waterResistant) => onChange({ ...draft, waterResistant })}
          trackColor={{ false: theme.backgroundSelected, true: theme.accent }}
        />
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>Notes (fit, fabric, occasion)</Text>
        <TextInput
          value={draft.notes}
          onChangeText={(notes) => onChange({ ...draft, notes })}
          placeholder="Optional details..."
          placeholderTextColor={theme.textSecondary}
          style={[
            styles.input,
            { color: theme.text, backgroundColor: theme.background, borderColor: theme.border },
          ]}
        />
      </View>

      <View style={styles.actionsRow}>
        {secondaryLabel && onSecondary ? (
          <Pressable
            onPress={onSecondary}
            style={[
              styles.secondaryBtn,
              { backgroundColor: theme.background, borderColor: theme.border },
            ]}>
            <Text style={[styles.secondaryText, { color: theme.text }]}>{secondaryLabel}</Text>
          </Pressable>
        ) : null}

        <Pressable
          onPress={onPrimary}
          style={[styles.primaryBtn, { backgroundColor: theme.accent }]}>
          <Text style={styles.primaryText}>{primaryLabel}</Text>
        </Pressable>
      </View>

      {dangerLabel && onDanger ? (
        <Pressable
          onPress={onDanger}
          style={[styles.dangerBtn, { backgroundColor: theme.dangerSoft }]}>
          <Ionicons name="trash-outline" size={16} color={theme.danger} />
          <Text style={[styles.dangerText, { color: theme.danger }]}>{dangerLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  previewWrap: {
    alignItems: 'center',
  },
  previewImage: {
    width: '100%',
    height: 230,
    borderRadius: 16,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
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
    fontSize: 14,
  },
  chipsRow: {
    gap: 8,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  warmthRow: {
    flexDirection: 'row',
    gap: 8,
  },
  warmthBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    gap: 2,
  },
  warmthTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  warmthHint: {
    fontSize: 11,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  switchLabelWrap: {
    flex: 1,
    gap: 2,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  switchHint: {
    fontSize: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  secondaryBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryText: {
    fontSize: 14,
    fontWeight: '700',
  },
  primaryBtn: {
    flex: 2,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  dangerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 14,
    paddingVertical: 13,
  },
  dangerText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
