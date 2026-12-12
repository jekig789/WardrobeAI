import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';
import type { ClothingItem, OutfitRecommendation } from '@/types/wardrobe';

interface OutfitCardProps {
  outfit: OutfitRecommendation;
  closetMap: Map<string, ClothingItem>;
  onToggleFavorite: (id: string) => void;
}

export function OutfitCard({ outfit, closetMap, onToggleFavorite }: OutfitCardProps) {
  const scheme = useColorScheme();
  const theme = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const items = outfit.itemIds
    .map((id) => closetMap.get(id))
    .filter((item): item is ClothingItem => Boolean(item));

  if (items.length === 0) {
    return null;
  }

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.backgroundElement,
          borderColor: theme.border,
        },
      ]}>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <View style={styles.badgeRow}>
            <View style={[styles.badge, { backgroundColor: theme.accentSoft }]}>
              <Text style={[styles.badgeText, { color: theme.accentText }]}>{outfit.style}</Text>
            </View>
            {outfit.occasion ? (
              <Text style={[styles.occasionText, { color: theme.textSecondary }]} numberOfLines={1}>
                • {outfit.occasion}
              </Text>
            ) : null}
          </View>
          <Text style={[styles.title, { color: theme.text }]}>{outfit.title}</Text>
        </View>

        <Pressable
          onPress={() => onToggleFavorite(outfit.id)}
          hitSlop={10}
          style={({ pressed }) => [styles.favButton, pressed && { opacity: 0.6 }]}>
          <Ionicons
            name={outfit.isFavorite ? 'heart' : 'heart-outline'}
            size={22}
            color={outfit.isFavorite ? theme.danger : theme.textSecondary}
          />
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.itemsStrip}>
        {items.map((item) => (
          <View
            key={item.id}
            style={[
              styles.itemChip,
              {
                backgroundColor: theme.background,
                borderColor: theme.border,
              },
            ]}>
            <Image source={{ uri: item.imageUri }} style={styles.itemImage} contentFit="cover" />
            <View style={styles.itemMeta}>
              <Text style={[styles.itemCategory, { color: theme.accentText }]}>
                {item.category.toUpperCase()}
              </Text>
              <Text style={[styles.itemName, { color: theme.text }]} numberOfLines={2}>
                {item.name}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>

      {outfit.reasoning ? (
        <Text style={[styles.reasoning, { color: theme.text }]}>{outfit.reasoning}</Text>
      ) : null}

      {outfit.webStyleTip ? (
        <View style={[styles.tipBox, { backgroundColor: theme.background, borderColor: theme.border }]}>
          <View style={styles.tipHeader}>
            <Ionicons name="globe-outline" size={15} color={theme.accent} />
            <Text style={[styles.tipTitle, { color: theme.accentText }]}>
              Online Style & Weather Note
            </Text>
          </View>
          <Text style={[styles.tipBody, { color: theme.textSecondary }]}>{outfit.webStyleTip}</Text>

          {outfit.sources.length > 0 ? (
            <View style={styles.sourcesWrap}>
              {outfit.sources.map((src) => (
                <Pressable
                  key={src.uri}
                  onPress={() => WebBrowser.openBrowserAsync(src.uri)}
                  style={({ pressed }) => [
                    styles.sourcePill,
                    { backgroundColor: theme.backgroundSelected },
                    pressed && { opacity: 0.7 },
                  ]}>
                  <Ionicons name="open-outline" size={12} color={theme.textSecondary} />
                  <Text
                    style={[styles.sourceText, { color: theme.textSecondary }]}
                    numberOfLines={1}>
                    {src.title}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {outfit.missingNote ? (
        <View style={[styles.missingBox, { backgroundColor: theme.warningSoft }]}>
          <Ionicons name="alert-circle-outline" size={16} color={theme.warning} />
          <Text style={[styles.missingText, { color: theme.text }]}>{outfit.missingNote}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: {
    flex: 1,
    gap: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  occasionText: {
    fontSize: 12,
    fontWeight: '500',
    flexShrink: 1,
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  favButton: {
    padding: 4,
  },
  itemsStrip: {
    gap: 10,
    paddingVertical: 2,
  },
  itemChip: {
    width: 118,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  itemImage: {
    width: '100%',
    height: 118,
  },
  itemMeta: {
    padding: 8,
    gap: 2,
  },
  itemCategory: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  itemName: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  reasoning: {
    fontSize: 14,
    lineHeight: 20,
  },
  tipBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tipTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  tipBody: {
    fontSize: 13,
    lineHeight: 18,
  },
  sourcesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  sourcePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    maxWidth: 180,
  },
  sourceText: {
    fontSize: 11,
    fontWeight: '500',
  },
  missingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
  },
  missingText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
});
