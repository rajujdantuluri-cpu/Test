import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  SafeAreaView, ActivityIndicator, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useApp } from '../../src/context/AppContext';
import { generateMealPlan } from '../../src/services/claudeApi';
import { Meal } from '../../src/types';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MEAL_COLORS: Record<string, string> = {
  breakfast: '#f59e0b',
  lunch: '#3b82f6',
  dinner: '#8b5cf6',
  snack: '#22c55e',
};
const MEAL_ICONS: Record<string, string> = {
  breakfast: '🌅', lunch: '☀️', dinner: '🌙', snack: '🍎',
};

export default function MealPlanScreen() {
  const { state, saveMealPlan, saveShoppingList } = useApp();
  const router = useRouter();
  const [generating, setGenerating] = useState(false);
  const [selectedDay, setSelectedDay] = useState(0);

  const plan = state.currentMealPlan;
  const goals = state.goals;

  const handleGenerate = async () => {
    if (!goals) {
      Alert.alert('Setup Required', 'Please set your fitness goals first.', [
        { text: 'Set Goals', onPress: () => router.push('/goals') },
        { text: 'Cancel', style: 'cancel' },
      ]);
      return;
    }

    if (!goals.apiKey) {
      Alert.alert('API Key Required', 'Add your Anthropic API key in Goals to enable AI meal planning.', [
        { text: 'Go to Goals', onPress: () => router.push('/goals') },
        { text: 'Cancel', style: 'cancel' },
      ]);
      return;
    }

    Alert.alert(
      'Generate Meal Plan',
      `Create a personalized 7-day meal plan for ${goals.dailyCalories} kcal/day?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Generate',
          onPress: async () => {
            setGenerating(true);
            try {
              const recentFoods = state.recentProducts.map((p) => p.name);
              const { mealPlan, shoppingList } = await generateMealPlan(goals, recentFoods, goals.apiKey!);
              await saveMealPlan(mealPlan);
              await saveShoppingList(shoppingList);
              Alert.alert('Done!', 'Your meal plan and shopping list are ready!');
            } catch (e: any) {
              Alert.alert('Error', e.message || 'Failed to generate meal plan. Check your API key.');
            } finally {
              setGenerating(false);
            }
          },
        },
      ]
    );
  };

  const currentDay = plan?.days[selectedDay];

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Meal Plan</Text>
          {plan && <Text style={styles.subtitle}>Week of {formatDate(plan.weekOf)}</Text>}
        </View>
        <TouchableOpacity
          style={[styles.genBtn, generating && styles.genBtnDisabled]}
          onPress={handleGenerate}
          disabled={generating}
        >
          {generating ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Ionicons name="sparkles-outline" size={18} color="#fff" />
              <Text style={styles.genBtnText}>{plan ? 'Regen' : 'Generate'}</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {generating && (
        <View style={styles.generatingBanner}>
          <ActivityIndicator color="#22c55e" />
          <Text style={styles.generatingText}>AI is crafting your personalized meal plan...</Text>
        </View>
      )}

      {!plan && !generating ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🍽️</Text>
          <Text style={styles.emptyTitle}>No Meal Plan Yet</Text>
          <Text style={styles.emptySub}>
            {goals
              ? 'Tap Generate to create your personalized 7-day meal plan with AI'
              : 'Set up your fitness goals first, then generate your meal plan'}
          </Text>
          <TouchableOpacity
            style={styles.emptyBtn}
            onPress={goals ? handleGenerate : () => router.push('/goals')}
          >
            <Ionicons name={goals ? 'sparkles-outline' : 'settings-outline'} size={20} color="#fff" />
            <Text style={styles.emptyBtnText}>{goals ? 'Generate Meal Plan' : 'Set Fitness Goals'}</Text>
          </TouchableOpacity>
        </View>
      ) : plan ? (
        <>
          {/* Day Selector */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dayScroll}
          >
            {DAYS.map((day, i) => {
              const dayPlan = plan.days[i];
              return (
                <TouchableOpacity
                  key={day}
                  style={[styles.dayTab, selectedDay === i && styles.dayTabActive]}
                  onPress={() => setSelectedDay(i)}
                >
                  <Text style={[styles.dayLabel, selectedDay === i && styles.dayLabelActive]}>
                    {day.slice(0, 3)}
                  </Text>
                  {dayPlan && (
                    <Text style={styles.dayCals}>{dayPlan.totalCalories}</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Day Summary */}
          {currentDay && (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
              <View style={styles.daySummary}>
                <Text style={styles.dayName}>{currentDay.day}</Text>
                <View style={styles.summaryMacros}>
                  <SummaryPill label="Calories" value={currentDay.totalCalories} unit="kcal" color="#22c55e" />
                  <SummaryPill label="Protein" value={currentDay.totalProtein} unit="g" color="#3b82f6" />
                  <SummaryPill label="Carbs" value={currentDay.totalCarbs} unit="g" color="#f59e0b" />
                  <SummaryPill label="Fat" value={currentDay.totalFat} unit="g" color="#ec4899" />
                </View>
              </View>

              {currentDay.meals.map((meal) => (
                <MealCard
                  key={meal.id}
                  meal={meal}
                  onPress={() => router.push(`/recipe/${encodeURIComponent(meal.id)}?planId=${plan.id}&day=${selectedDay}`)}
                />
              ))}
              <View style={{ height: 20 }} />
            </ScrollView>
          )}
        </>
      ) : null}
    </SafeAreaView>
  );
}

function MealCard({ meal, onPress }: { meal: Meal; onPress: () => void }) {
  const color = MEAL_COLORS[meal.type] || '#22c55e';
  return (
    <TouchableOpacity style={styles.mealCard} onPress={onPress} activeOpacity={0.8}>
      <View style={[styles.mealTypeTag, { backgroundColor: color + '20' }]}>
        <Text style={styles.mealTypeEmoji}>{MEAL_ICONS[meal.type]}</Text>
        <Text style={[styles.mealTypeText, { color }]}>{meal.type}</Text>
      </View>
      <Text style={styles.mealName}>{meal.name}</Text>
      <Text style={styles.mealDesc} numberOfLines={2}>{meal.description}</Text>

      <View style={styles.mealFooter}>
        <View style={styles.mealMacros}>
          <MacroBadge value={meal.calories} unit="kcal" color="#22c55e" />
          <MacroBadge value={meal.protein} unit="P" color="#3b82f6" />
          <MacroBadge value={meal.carbs} unit="C" color="#f59e0b" />
          <MacroBadge value={meal.fat} unit="F" color="#ec4899" />
        </View>
        <View style={styles.prepTime}>
          <Ionicons name="time-outline" size={14} color="#64748b" />
          <Text style={styles.prepTimeText}>{meal.prepTime}</Text>
        </View>
      </View>

      <View style={styles.viewRecipe}>
        <Text style={styles.viewRecipeText}>View Recipe</Text>
        <Ionicons name="chevron-forward" size={16} color="#22c55e" />
      </View>
    </TouchableOpacity>
  );
}

function MacroBadge({ value, unit, color }: { value: number; unit: string; color: string }) {
  return (
    <View style={styles.macroBadge}>
      <Text style={[styles.macroBadgeValue, { color }]}>{value}</Text>
      <Text style={styles.macroBadgeUnit}>{unit}</Text>
    </View>
  );
}

function SummaryPill({ label, value, unit, color }: { label: string; value: number; unit: string; color: string }) {
  return (
    <View style={styles.summaryPill}>
      <Text style={[styles.summaryValue, { color }]}>{value}</Text>
      <Text style={styles.summaryUnit}>{unit}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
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
  genBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#7c3aed', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12 },
  genBtnDisabled: { opacity: 0.6 },
  genBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  generatingBanner: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#1e293b', marginHorizontal: 16, borderRadius: 12, padding: 12, marginBottom: 8 },
  generatingText: { fontSize: 14, color: '#94a3b8', flex: 1 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, gap: 16 },
  emptyIcon: { fontSize: 64 },
  emptyTitle: { fontSize: 22, fontWeight: '700', color: '#f1f5f9' },
  emptySub: { fontSize: 15, color: '#64748b', textAlign: 'center', lineHeight: 22 },
  emptyBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#7c3aed', paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14 },
  emptyBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },
  dayScroll: { paddingHorizontal: 16, paddingBottom: 8, gap: 8 },
  dayTab: { alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, backgroundColor: '#1e293b', minWidth: 60 },
  dayTabActive: { backgroundColor: '#7c3aed' },
  dayLabel: { fontSize: 14, fontWeight: '700', color: '#64748b' },
  dayLabelActive: { color: '#fff' },
  dayCals: { fontSize: 10, color: '#475569', marginTop: 2 },
  scroll: { paddingHorizontal: 16, paddingTop: 8 },
  daySummary: { backgroundColor: '#1e293b', borderRadius: 16, padding: 16, marginBottom: 12 },
  dayName: { fontSize: 20, fontWeight: '700', color: '#f1f5f9', marginBottom: 12 },
  summaryMacros: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryPill: { alignItems: 'center' },
  summaryValue: { fontSize: 18, fontWeight: '700' },
  summaryUnit: { fontSize: 11, color: '#64748b' },
  summaryLabel: { fontSize: 11, color: '#64748b', marginTop: 2 },
  mealCard: { backgroundColor: '#1e293b', borderRadius: 16, padding: 16, marginBottom: 12 },
  mealTypeTag: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, marginBottom: 8 },
  mealTypeEmoji: { fontSize: 14 },
  mealTypeText: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  mealName: { fontSize: 17, fontWeight: '700', color: '#f1f5f9', marginBottom: 4 },
  mealDesc: { fontSize: 13, color: '#64748b', lineHeight: 18, marginBottom: 12 },
  mealFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  mealMacros: { flexDirection: 'row', gap: 8 },
  macroBadge: { alignItems: 'center' },
  macroBadgeValue: { fontSize: 14, fontWeight: '700' },
  macroBadgeUnit: { fontSize: 10, color: '#64748b' },
  prepTime: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  prepTimeText: { fontSize: 12, color: '#64748b' },
  viewRecipe: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, borderTopWidth: 1, borderTopColor: '#0f172a', paddingTop: 10 },
  viewRecipeText: { fontSize: 13, color: '#22c55e', fontWeight: '600' },
});
