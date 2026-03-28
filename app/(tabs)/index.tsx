import React, { useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  SafeAreaView, Alert, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useApp } from '../../src/context/AppContext';
import MacroCircle from '../../src/components/MacroCircle';
import MacroBar from '../../src/components/MacroBar';
import { FoodLogEntry } from '../../src/types';

const MEAL_ORDER = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
const MEAL_ICONS: Record<string, string> = {
  breakfast: '🌅', lunch: '☀️', dinner: '🌙', snack: '🍎',
};

export default function TodayScreen() {
  const { state, removeFoodEntry } = useApp();
  const router = useRouter();
  const goals = state.goals;

  const totals = useMemo(() => {
    return state.todayLog.reduce(
      (acc, e) => ({
        calories: acc.calories + Math.round(e.nutrition.calories * e.servings),
        protein: acc.protein + Math.round(e.nutrition.protein * e.servings * 10) / 10,
        carbs: acc.carbs + Math.round(e.nutrition.carbs * e.servings * 10) / 10,
        fat: acc.fat + Math.round(e.nutrition.fat * e.servings * 10) / 10,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [state.todayLog]);

  const grouped = useMemo(() => {
    const g: Record<string, FoodLogEntry[]> = { breakfast: [], lunch: [], dinner: [], snack: [] };
    for (const e of state.todayLog) g[e.mealType]?.push(e);
    return g;
  }, [state.todayLog]);

  const handleDelete = (entry: FoodLogEntry) => {
    Alert.alert('Remove Item', `Remove ${entry.productName}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeFoodEntry(entry.id) },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Today</Text>
          <Text style={styles.date}>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</Text>
        </View>
        <TouchableOpacity style={styles.goalBtn} onPress={() => router.push('/goals')}>
          <Ionicons name="settings-outline" size={22} color="#64748b" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Calorie Ring */}
        <View style={styles.card}>
          <MacroCircle
            calories={totals.calories}
            target={goals?.dailyCalories || 2000}
            protein={totals.protein}
            carbs={totals.carbs}
            fat={totals.fat}
          />
        </View>

        {/* Macro Bars */}
        {goals && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Macros</Text>
            <MacroBar label="Protein" value={totals.protein} target={goals.proteinGrams} color="#3b82f6" />
            <MacroBar label="Carbohydrates" value={totals.carbs} target={goals.carbsGrams} color="#f59e0b" />
            <MacroBar label="Fat" value={totals.fat} target={goals.fatGrams} color="#ec4899" />
          </View>
        )}

        {!goals && (
          <TouchableOpacity style={styles.setupCard} onPress={() => router.push('/goals')}>
            <Ionicons name="flag-outline" size={28} color="#22c55e" />
            <Text style={styles.setupTitle}>Set Your Fitness Goals</Text>
            <Text style={styles.setupSub}>Get personalized calorie and macro targets</Text>
          </TouchableOpacity>
        )}

        {/* Food Log by Meal */}
        {MEAL_ORDER.map((mealType) => (
          <View key={mealType} style={styles.mealSection}>
            <View style={styles.mealHeader}>
              <Text style={styles.mealIcon}>{MEAL_ICONS[mealType]}</Text>
              <Text style={styles.mealTitle}>{mealType.charAt(0).toUpperCase() + mealType.slice(1)}</Text>
              <Text style={styles.mealCals}>
                {grouped[mealType].reduce((s, e) => s + Math.round(e.nutrition.calories * e.servings), 0)} kcal
              </Text>
            </View>
            {grouped[mealType].length === 0 ? (
              <TouchableOpacity style={styles.emptyMeal} onPress={() => router.push('/scan')}>
                <Ionicons name="add-circle-outline" size={20} color="#334155" />
                <Text style={styles.emptyMealText}>Add food</Text>
              </TouchableOpacity>
            ) : (
              grouped[mealType].map((entry) => (
                <FoodLogItem key={entry.id} entry={entry} onDelete={() => handleDelete(entry)} />
              ))
            )}
          </View>
        ))}

        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function FoodLogItem({ entry, onDelete }: { entry: FoodLogEntry; onDelete: () => void }) {
  const cals = Math.round(entry.nutrition.calories * entry.servings);
  return (
    <View style={styles.logItem}>
      {entry.imageUrl ? (
        <Image source={{ uri: entry.imageUrl }} style={styles.logImg} />
      ) : (
        <View style={[styles.logImg, styles.logImgPlaceholder]}>
          <Ionicons name="fast-food-outline" size={18} color="#475569" />
        </View>
      )}
      <View style={styles.logInfo}>
        <Text style={styles.logName} numberOfLines={1}>{entry.productName}</Text>
        <Text style={styles.logBrand} numberOfLines={1}>{entry.brand || `${entry.servings} serving(s)`}</Text>
        <View style={styles.logMacros}>
          <Text style={styles.macroChip}>P: {Math.round(entry.nutrition.protein * entry.servings)}g</Text>
          <Text style={styles.macroChip}>C: {Math.round(entry.nutrition.carbs * entry.servings)}g</Text>
          <Text style={styles.macroChip}>F: {Math.round(entry.nutrition.fat * entry.servings)}g</Text>
        </View>
      </View>
      <View style={styles.logRight}>
        <Text style={styles.logCals}>{cals}</Text>
        <Text style={styles.logKcal}>kcal</Text>
        <TouchableOpacity onPress={onDelete} style={styles.deleteBtn}>
          <Ionicons name="trash-outline" size={16} color="#475569" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0f172a' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  title: { fontSize: 26, fontWeight: '700', color: '#f1f5f9' },
  date: { fontSize: 13, color: '#64748b', marginTop: 2 },
  goalBtn: { padding: 8 },
  scroll: { paddingHorizontal: 16, paddingTop: 8 },
  card: { backgroundColor: '#1e293b', borderRadius: 16, padding: 16, marginBottom: 12 },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: '#94a3b8', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  setupCard: { backgroundColor: '#1e293b', borderRadius: 16, padding: 20, marginBottom: 12, alignItems: 'center', gap: 8 },
  setupTitle: { fontSize: 16, fontWeight: '700', color: '#f1f5f9' },
  setupSub: { fontSize: 13, color: '#64748b', textAlign: 'center' },
  mealSection: { marginBottom: 12 },
  mealHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4, marginBottom: 6 },
  mealIcon: { fontSize: 16 },
  mealTitle: { fontSize: 15, fontWeight: '600', color: '#94a3b8', flex: 1 },
  mealCals: { fontSize: 13, color: '#64748b' },
  emptyMeal: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#1e293b', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#1e293b', borderStyle: 'dashed' },
  emptyMealText: { color: '#334155', fontSize: 14 },
  logItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1e293b', borderRadius: 12, padding: 12, marginBottom: 6, gap: 12 },
  logImg: { width: 44, height: 44, borderRadius: 10 },
  logImgPlaceholder: { backgroundColor: '#0f172a', alignItems: 'center', justifyContent: 'center' },
  logInfo: { flex: 1, gap: 2 },
  logName: { fontSize: 14, fontWeight: '600', color: '#f1f5f9' },
  logBrand: { fontSize: 12, color: '#64748b' },
  logMacros: { flexDirection: 'row', gap: 6, marginTop: 3 },
  macroChip: { fontSize: 11, color: '#64748b', backgroundColor: '#0f172a', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  logRight: { alignItems: 'flex-end', gap: 2 },
  logCals: { fontSize: 17, fontWeight: '700', color: '#22c55e' },
  logKcal: { fontSize: 10, color: '#64748b' },
  deleteBtn: { padding: 4, marginTop: 4 },
});
