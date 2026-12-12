import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ClothingEditor, type ClothingDraft } from '@/components/clothing-editor';
import { Colors } from '@/constants/theme';
import { useWardrobe } from '@/context/wardrobe-context';
import { CATEGORIES, type ClothingCategory, type ClothingItem } from '@/types/wardrobe';

export default function ClosetScreen() {
  const scheme = useColorScheme();
  const theme = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const router = useRouter();
  const { closet, updateClosetItem, deleteClosetItem } = useWardrobe();

  const [selectedCategory, setSelectedCategory] = useState<'all' | ClothingCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingItem, setEditingItem] = useState<ClothingItem | null>(null);
  const [draft, setDraft] = useState<ClothingDraft | null>(null);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return closet.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const haystack = [item.name, item.subCategory, ...item.colors, ...item.styles, item.notes]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [closet, selectedCategory, searchQuery]);

  const openEditor = (item: ClothingItem) => {
    setEditingItem(item);
    setDraft({
      isClothing: item.isClothing,
      name: item.name,
      category: item.category,
      subCategory: item.subCategory,
      colors: item.colors,
      warmth: item.warmth,
      styles: item.styles,
      waterResistant: item.waterResistant,
      notes: item.notes,
      imageUri: item.imageUri,
    });
  };

  const closeEditor = () => {
    setEditingItem(null);
    setDraft(null);
  };

  const handleSaveEdit = async () => {
    if (!editingItem || !draft) return;
    if (!draft.name.trim()) {
      Alert.alert('Name Required', 'Please enter a name for this item.');
      return;
    }
    await updateClosetItem({
      ...editingItem,
      ...draft,
      name: draft.name.trim(),
    });
    closeEditor();
  };

  const handleDelete = () => {
    if (!editingItem) return;
    Alert.alert('Remove Item', `Remove "${editingItem.name}" from your closet?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          const targetId = editingItem.id;
          closeEditor();
          await deleteClosetItem(targetId);
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>My Closet</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {closet.length} {closet.length === 1 ? 'uploaded item' : 'uploaded items'}
            </Text>
          </View>
          <Pressable
            onPress={() => router.push('/scan')}
            style={[styles.addBtn, { backgroundColor: theme.accent }]}>
            <Ionicons name="camera-outline" size={16} color="#FFFFFF" />
            <Text style={styles.addBtnText}>Scan</Text>
          </Pressable>
        </View>

        <View
          style={[
            styles.searchBox,
            { backgroundColor: theme.backgroundElement, borderColor: theme.border },
          ]}>
          <Ionicons name="search" size={17} color={theme.textSecondary} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search by item, color, or style..."
            placeholderTextColor={theme.textSecondary}
            style={[styles.searchInput, { color: theme.text }]}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={17} color={theme.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}>
          <Pressable
            onPress={() => setSelectedCategory('all')}
            style={[
              styles.filterChip,
              {
                backgroundColor:
                  selectedCategory === 'all' ? theme.accent : theme.backgroundElement,
                borderColor: selectedCategory === 'all' ? theme.accent : theme.border,
              },
            ]}>
            <Text
              style={[
                styles.filterText,
                { color: selectedCategory === 'all' ? '#FFFFFF' : theme.text },
              ]}>
              All ({closet.length})
            </Text>
          </Pressable>

          {CATEGORIES.map((cat) => {
            const count = closet.filter((i) => i.category === cat.id).length;
            const selected = selectedCategory === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedCategory(cat.id)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: selected ? theme.accent : theme.backgroundElement,
                    borderColor: selected ? theme.accent : theme.border,
                  },
                ]}>
                <Text style={[styles.filterText, { color: selected ? '#FFFFFF' : theme.text }]}>
                  {cat.plural} ({count})
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {filteredItems.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.backgroundElement, borderColor: theme.border },
            ]}>
            <Ionicons name="shirt-outline" size={34} color={theme.textSecondary} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              {closet.length === 0 ? 'Your closet is empty' : 'No matching items'}
            </Text>
            <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
              {closet.length === 0
                ? 'Tap Scan above to photograph or upload your clothes.'
                : 'Try clearing your search or picking another category.'}
            </Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {filteredItems.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => openEditor(item)}
                style={({ pressed }) => [
                  styles.itemCard,
                  { backgroundColor: theme.backgroundElement, borderColor: theme.border },
                  pressed && { opacity: 0.85 },
                ]}>
                <Image
                  source={{ uri: item.imageUri }}
                  style={styles.itemImage}
                  contentFit="cover"
                />
                <View style={styles.itemInfo}>
                  <Text style={[styles.itemName, { color: theme.text }]} numberOfLines={2}>
                    {item.name}
                  </Text>
                  <Text style={[styles.itemMeta, { color: theme.textSecondary }]} numberOfLines={1}>
                    {item.category} • {item.warmth}
                    {item.colors[0] ? ` • ${item.colors[0]}` : ''}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>

      <Modal
        visible={Boolean(editingItem && draft)}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={closeEditor}>
        <SafeAreaView style={[styles.modalSafe, { backgroundColor: theme.backgroundElement }]}>
          <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Edit Clothing Item</Text>
            <Pressable onPress={closeEditor} hitSlop={10}>
              <Ionicons name="close" size={24} color={theme.text} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            {draft ? (
              <ClothingEditor
                draft={draft}
                onChange={setDraft}
                primaryLabel="Save Changes"
                onPrimary={handleSaveEdit}
                secondaryLabel="Cancel"
                onSecondary={closeEditor}
                dangerLabel="Remove from Closet"
                onDanger={handleDelete}
              />
            ) : null}
          </ScrollView>
        </SafeAreaView>
      </Modal>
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
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  filterRow: {
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
  },
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  itemCard: {
    width: '48%',
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  itemImage: {
    width: '100%',
    height: 165,
  },
  itemInfo: {
    padding: 10,
    gap: 3,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 18,
  },
  itemMeta: {
    fontSize: 12,
    textTransform: 'capitalize',
  },
  modalSafe: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalScroll: {
    padding: 18,
    paddingBottom: 36,
  },
});
