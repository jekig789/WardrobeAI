import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ClothingEditor, type ClothingDraft } from '@/components/clothing-editor';
import { Colors } from '@/constants/theme';
import { useWardrobe } from '@/context/wardrobe-context';
import { scanClothingPhoto } from '@/services/gemini';
import { deletePersistedImage, prepareAndPersistClothingImage } from '@/services/image-storage';
import type { ClothingItem } from '@/types/wardrobe';

interface PendingItem {
  id: string;
  draft: ClothingDraft;
}

function createEmptyDraft(imageUri: string): ClothingDraft {
  return {
    isClothing: true,
    name: '',
    category: 'top',
    subCategory: 'shirt',
    colors: [],
    warmth: 'medium',
    styles: ['Casual'],
    waterResistant: false,
    notes: '',
    imageUri,
  };
}

export default function ScanScreen() {
  const scheme = useColorScheme();
  const theme = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const router = useRouter();
  const { settings, addClosetItem, closet } = useWardrobe();

  const [scanning, setScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState('');
  const [scanError, setScanError] = useState<string | null>(null);
  const [queue, setQueue] = useState<PendingItem[]>([]);

  const activePending = queue[0] ?? null;

  const processPickedAssets = async (assets: ImagePicker.ImagePickerAsset[]) => {
    if (assets.length === 0) return;
    setScanError(null);
    setScanning(true);

    const prepared: PendingItem[] = [];
    const hasKey = Boolean(settings.geminiApiKey.trim());

    try {
      for (let i = 0; i < assets.length; i += 1) {
        const asset = assets[i];
        const id = `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        setScanStatus(
          assets.length > 1
            ? `Scanning clothing item ${i + 1} of ${assets.length}...`
            : hasKey
              ? 'Scanning clothing item with Gemini Vision...'
              : 'Preparing image...'
        );

        const processed = await prepareAndPersistClothingImage(asset.uri, id);
        if (hasKey && processed.base64) {
          try {
            const analysis = await scanClothingPhoto({
              base64Jpeg: processed.base64,
              apiKey: settings.geminiApiKey,
              model: settings.geminiModel,
            });
            prepared.push({
              id,
              draft: { ...analysis, imageUri: processed.localUri },
            });
          } catch (err) {
            setScanError(
              err instanceof Error
                ? `${err.message} (You can still tag this item manually below.)`
                : 'Gemini scan failed. You can still tag this item manually below.'
            );
            prepared.push({
              id,
              draft: createEmptyDraft(processed.localUri),
            });
          }
        } else {
          prepared.push({
            id,
            draft: createEmptyDraft(processed.localUri),
          });
        }
      }

      setQueue((prev) => [...prev, ...prepared]);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Could not process selected photo.');
    } finally {
      setScanning(false);
      setScanStatus('');
    }
  };

  const handleTakePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Camera Permission Needed',
        'Enable Camera access for Expo Go in iPhone Settings to scan clothes directly.'
      );
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (!result.canceled && result.assets.length > 0) {
      await processPickedAssets(result.assets);
    }
  };

  const handlePickLibrary = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Photo Library Permission Needed',
        'Allow photo access so you can upload clothes you already photographed.'
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 8,
      quality: 0.85,
    });
    if (!result.canceled && result.assets.length > 0) {
      await processPickedAssets(result.assets);
    }
  };

  const handleSaveCurrent = async () => {
    if (!activePending) return;
    const trimmedName = activePending.draft.name.trim();
    if (!trimmedName) {
      Alert.alert('Add Item Name', 'Please give this clothing item a short name before saving.');
      return;
    }

    const newItem: ClothingItem = {
      ...activePending.draft,
      name: trimmedName,
      id: activePending.id,
      createdAt: Date.now(),
    };
    await addClosetItem(newItem);
    setQueue((prev) => prev.slice(1));
  };

  const handleSkipCurrent = async () => {
    if (!activePending) return;
    await deletePersistedImage(activePending.draft.imageUri);
    setQueue((prev) => prev.slice(1));
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>Scan Clothes</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Photograph or upload pieces you own ({closet.length} saved)
          </Text>
        </View>

        {!settings.geminiApiKey.trim() ? (
          <Pressable
            onPress={() => router.push('/settings')}
            style={[styles.keyNotice, { backgroundColor: theme.warningSoft }]}>
            <Ionicons name="key-outline" size={18} color={theme.warning} />
            <Text style={[styles.keyNoticeText, { color: theme.text }]}>
              No Gemini key set yet—photos will open for manual tagging until you add a key in
              Settings.
            </Text>
            <Ionicons name="chevron-forward" size={16} color={theme.textSecondary} />
          </Pressable>
        ) : null}

        <View style={styles.captureRow}>
          <Pressable
            onPress={handleTakePhoto}
            disabled={scanning}
            style={({ pressed }) => [
              styles.captureCard,
              { backgroundColor: theme.accent },
              (pressed || scanning) && { opacity: 0.85 },
            ]}>
            <Ionicons name="camera" size={26} color="#FFFFFF" />
            <Text style={styles.capturePrimaryTitle}>Take Photo</Text>
            <Text style={styles.capturePrimarySub}>Use iPhone camera</Text>
          </Pressable>

          <Pressable
            onPress={handlePickLibrary}
            disabled={scanning}
            style={({ pressed }) => [
              styles.captureCard,
              { backgroundColor: theme.backgroundElement, borderColor: theme.border, borderWidth: 1 },
              (pressed || scanning) && { opacity: 0.85 },
            ]}>
            <Ionicons name="images-outline" size={26} color={theme.accent} />
            <Text style={[styles.captureSecondaryTitle, { color: theme.text }]}>Upload Photos</Text>
            <Text style={[styles.captureSecondarySub, { color: theme.textSecondary }]}>
              Select up to 8
            </Text>
          </Pressable>
        </View>

        {scanning ? (
          <View
            style={[
              styles.loadingCard,
              { backgroundColor: theme.backgroundElement, borderColor: theme.border },
            ]}>
            <ActivityIndicator size="large" color={theme.accent} />
            <Text style={[styles.loadingText, { color: theme.text }]}>{scanStatus}</Text>
          </View>
        ) : null}

        {scanError ? (
          <View style={[styles.errorBanner, { backgroundColor: theme.dangerSoft }]}>
            <Ionicons name="alert-circle" size={18} color={theme.danger} />
            <Text style={[styles.errorText, { color: theme.danger }]}>{scanError}</Text>
          </View>
        ) : null}

        {activePending ? (
          <View
            style={[
              styles.editorCard,
              { backgroundColor: theme.backgroundElement, borderColor: theme.border },
            ]}>
            <View style={styles.editorHeader}>
              <Text style={[styles.editorTitle, { color: theme.text }]}>Review Scanned Item</Text>
              {queue.length > 1 ? (
                <View style={[styles.queueBadge, { backgroundColor: theme.accentSoft }]}>
                  <Text style={[styles.queueBadgeText, { color: theme.accentText }]}>
                    {queue.length} left
                  </Text>
                </View>
              ) : null}
            </View>

            <ClothingEditor
              draft={activePending.draft}
              onChange={(next) =>
                setQueue((prev) =>
                  prev.map((entry, idx) => (idx === 0 ? { ...entry, draft: next } : entry))
                )
              }
              primaryLabel="Save to Closet"
              onPrimary={handleSaveCurrent}
              secondaryLabel="Skip"
              onSecondary={handleSkipCurrent}
            />
          </View>
        ) : !scanning ? (
          <View
            style={[
              styles.tipsCard,
              { backgroundColor: theme.backgroundElement, borderColor: theme.border },
            ]}>
            <Text style={[styles.tipsTitle, { color: theme.text }]}>Tips for Best Outfit Picks</Text>
            <Text style={[styles.tipLine, { color: theme.textSecondary }]}>
              • Lay items flat or hang them in bright light for accurate color & fabric detection.
            </Text>
            <Text style={[styles.tipLine, { color: theme.textSecondary }]}>
              • Add a mix of tops, bottoms, outerwear, and shoes so outfits stay varied.
            </Text>
            <Text style={[styles.tipLine, { color: theme.textSecondary }]}>
              • All photos stay stored privately on your iPhone.
            </Text>
          </View>
        ) : null}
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
  keyNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
  },
  keyNoticeText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  captureRow: {
    flexDirection: 'row',
    gap: 12,
  },
  captureCard: {
    flex: 1,
    borderRadius: 18,
    padding: 18,
    gap: 6,
  },
  capturePrimaryTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4,
  },
  capturePrimarySub: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 12,
  },
  captureSecondaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4,
  },
  captureSecondarySub: {
    fontSize: 12,
  },
  loadingCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  errorBanner: {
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
  editorCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  editorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  editorTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  queueBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  queueBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  tipsCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  tipsTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  tipLine: {
    fontSize: 13,
    lineHeight: 19,
  },
});
