import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  SafeAreaView, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useApp } from '../../src/context/AppContext';
import { ShoppingItem } from '../../src/types';

const CATEGORY_ICONS: Record<string, string> = {
  produce: '🥦',
  protein: '🥩',
  dairy: '🧀',
  grains: '🌾',
  pantry: '🫙',
  frozen: '🧊',
  other: '🛒',
};

const CATEGORY_COLORS: Record<string, string> = {
  produce: '#22c55e',
  protein: '#ef4444',
  dairy: '#f59e0b',
  grains: '#d97706',
  pantry: '#8b5cf6',
  frozen: '#3b82f6',
  other: '#64748b',
};

export default function ShoppingScreen() {
  const { state, toggleShoppingItem } = useApp();
  const router = useRouter();
  const list = state.currentShoppingList;
  const [filter, setFilter] = useState<'all' | 'pending' | 'checked'>('all');

  const grouped = useMemo(() => {
    if (!list) return {};
    const items = list.items.filter((item) => {
      if (filter === 'pending') return !item.checked;
      if (filter === 'checked') return item.checked;
      return true;
    });

    return items.reduce<Record<string, ShoppingItem[]>>((acc, item) => {
      const cat = item.category || 'other';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(item);
      return acc;
    }, {});
  }, [list, filter]);

  const stats = useMemo(() => {
    if (!list) return { total: 0, checked: 0 };
    const checked = list.items.filter((i) => i.checked).length;
    return { total: list.items.length, checked };
  }, [list]);

  const uncheckAll = () => {
    Alert.alert('Reset List', 'Uncheck all items?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', onPress: async () => {
        if (!list) return;
        for (const item of list.items.filter((i) => i.checked)) {
          await toggleShoppingItem(item.id);
        }
      }},
    ]);
  };

  if (!list) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Text style={styles.title}>Shopping List</Text>
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🛒</Text>
          <Text style={styles.emptyTitle}>No Shopping List</Text>
          <Text style={styles.emptySub}>Generate a meal plan first to automatically create your weekly shopping list</Text>
          <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/mealplan')}>
            <Ionicons name="calendar-outline" size={20} color="#fff" />
            <Text style={styles.emptyBtnText}>Go to Meal Plan</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const categories = Object.keys(grouped).sort();
  const pct = stats.total > 0 ? stats.checked / stats.total : 0;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Shopping List</Text>
          <Text style={styles.subtitle}>Week of {formatDate(list.weekOf)}</Text>
        </View>
        <TouchableOpacity onPress={uncheckAll}>
          <Ionicons name="refresh-outline" size={22} color="#64748b" />
        </TouchableOpacity>
      </View>

      {/* Progress */}
      <View style={styles.progressCard}>
        <View style={styles.progressInfo}>
          <Text style={styles.progressText}>
            <Text style={styles.progressDone}>{stats.checked}</Text> / {stats.total} items
          </Text>
          <Text style={styles.progressPct}>{Math.round(pct * 100)}%</Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${pct * 100}%` }]} />
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterRow}>
        {(['all', 'pending', 'checked'] as const).map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterTab, filter === f && styles.filterTabActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {categories.length === 0 ? (
          <Text style={styles.noItems}>No items in this view</Text>
        ) : (
          categories.map((cat) => (
            <View key={cat} style={styles.categorySection}>
              <View style={styles.categoryHeader}>
                <Text style={styles.categoryIcon}>{CATEGORY_ICONS[cat] || '🛒'}</Text>
                <Text style={[styles.categoryName, { color: CATEGORY_COLORS[cat] || '#64748b' }]}>
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </Text>
                <Text style={styles.categoryCount}>{grouped[cat].length}</Text>
              </View>
              {grouped[cat].map((item) => (
                <ShoppingItemRow
                  key={item.id}
                  item={item}
                  color={CATEGORY_COLORS[cat] || '#64748b'}
                  onToggle={() => toggleShoppingItem(item.id)}
                />
              ))}
            </View>
          ))
        )}
        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function ShoppingItemRow({ item, color, onToggle }: { item: ShoppingItem; color: string; onToggle: () => void }) {
  return (
    <TouchableOpacity style={styles.itemRow} onPress={onToggle} activeOpacity={0.7}>
      <View style={[styles.checkbox, item.checked && { backgroundColor: color, borderColor: color }]}>
        {item.checked && <Ionicons name="checkmark" size={14} color="#fff" />}
      </View>
      <View style={styles.itemInfo}>
        <Text style={[styles.itemName, item.checked && styles.itemChecked]}>{item.name}</Text>
        <Text style={styles.itemAmount}>{item.amount}</Text>
        {item.recipes.length > 0 && (
          <Text style={styles.itemRecipes} numberOfLines={1}>
            For: {item.recipes.slice(0, 2).join(', ')}{item.recipes.length > 2 ? ` +${item.recipes.length - 2}` : ''}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

function formatDate(iso: string) {
  return new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0f172a' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  title: { fontSize: 26, fontWeight: '700', color: '#f1f5f9' },
  subtitle: { fontSize: 13, color: '#64748b', marginTop: 2 },
  progressCard: { marginHorizontal: 16, backgroundColor: '#1e293b', borderRadius: 14, padding: 14, marginBottom: 10 },
  progressInfo: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progressText: { fontSize: 14, color: '#94a3b8' },
  progressDone: { fontWeight: '700', color: '#22c55e' },
  progressPct: { fontSize: 14, fontWeight: '700', color: '#22c55e' },
  progressTrack: { height: 8, backgroundColor: '#0f172a', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#22c55e', borderRadius: 4 },
  filterRow: { flexDirection: 'row', marginHorizontal: 16, backgroundColor: '#1e293b', borderRadius: 10, padding: 3, marginBottom: 10 },
  filterTab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  filterTabActive: { backgroundColor: '#0f172a' },
  filterText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  filterTextActive: { color: '#f1f5f9' },
  scroll: { paddingHorizontal: 16 },
  noItems: { textAlign: 'center', color: '#475569', marginTop: 40, fontSize: 15 },
  categorySection: { marginBottom: 16 },
  categoryHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  categoryIcon: { fontSize: 18 },
  categoryName: { fontSize: 14, fontWeight: '700', flex: 1, textTransform: 'uppercase', letterSpacing: 0.5 },
  categoryCount: { fontSize: 12, color: '#475569', backgroundColor: '#1e293b', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  itemRow: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#1e293b', borderRadius: 12, padding: 12, marginBottom: 6, gap: 12 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#334155', alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 15, fontWeight: '600', color: '#f1f5f9' },
  itemChecked: { textDecorationLine: 'line-through', color: '#475569' },
  itemAmount: { fontSize: 13, color: '#64748b', marginTop: 2 },
  itemRecipes: { fontSize: 11, color: '#334155', marginTop: 3 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, gap: 16 },
  emptyIcon: { fontSize: 64 },
  emptyTitle: { fontSize: 22, fontWeight: '700', color: '#f1f5f9' },
  emptySub: { fontSize: 15, color: '#64748b', textAlign: 'center', lineHeight: 22 },
  emptyBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#7c3aed', paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14 },
  emptyBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },
});
