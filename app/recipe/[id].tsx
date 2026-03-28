import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  SafeAreaView, ActivityIndicator, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useApp } from '../../src/context/AppContext';
import { generateRecipeDetail } from '../../src/services/claudeApi';
import { Recipe, Meal } from '../../src/types';

const CATEGORY_ICONS: Record<string, string> = {
  produce: '🥦', protein: '🥩', dairy: '🧀',
  grains: '🌾', pantry: '🫙', frozen: '🧊', other: '📦',
};

export default function RecipeScreen() {
  const { id, planId, day } = useLocalSearchParams<{ id: string; planId: string; day: string }>();
  const { state } = useApp();
  const router = useRouter();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeStep, setActiveStep] = useState(-1);

  const plan = state.currentMealPlan;
  const dayIndex = parseInt(day || '0');
  const dayPlan = plan?.days[dayIndex];
  const meal = dayPlan?.meals.find((m) => m.id === decodeURIComponent(id || ''));

  useEffect(() => {
    if (!meal) return;
    if (meal.recipe) {
      setRecipe(meal.recipe as Recipe);
    } else if (state.goals?.apiKey) {
      fetchRecipe();
    }
  }, [meal]);

  const fetchRecipe = async () => {
    if (!meal || !state.goals?.apiKey) return;
    setLoading(true);
    try {
      const r = await generateRecipeDetail(
        meal.name,
        { calories: meal.calories, protein: meal.protein, carbs: meal.carbs, fat: meal.fat },
        state.goals,
        state.goals.apiKey
      );
      setRecipe(r);
    } catch (e: any) {
      Alert.alert('Error', 'Could not load recipe details.');
    } finally {
      setLoading(false);
    }
  };

  if (!meal) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={styles.error}>Recipe not found.</Text>
      </SafeAreaView>
    );
  }

  const currentRecipe = recipe;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.mealTypeBadge}>
            <Text style={styles.mealTypeBadgeText}>{meal.type.toUpperCase()}</Text>
          </View>
          <Text style={styles.mealName}>{meal.name}</Text>
          <Text style={styles.mealDesc}>{meal.description}</Text>
        </View>

        {/* Macros */}
        <View style={styles.macroRow}>
          <MacroTile value={meal.calories} unit="kcal" label="Calories" color="#22c55e" />
          <MacroTile value={meal.protein} unit="g" label="Protein" color="#3b82f6" />
          <MacroTile value={meal.carbs} unit="g" label="Carbs" color="#f59e0b" />
          <MacroTile value={meal.fat} unit="g" label="Fat" color="#ec4899" />
        </View>

        {/* Prep Info */}
        {currentRecipe && (
          <View style={styles.prepRow}>
            <PrepInfo icon="time-outline" label="Prep" value={currentRecipe.prepTime} />
            <PrepInfo icon="flame-outline" label="Cook" value={currentRecipe.cookTime} />
            <PrepInfo icon="people-outline" label="Serves" value={String(currentRecipe.servings)} />
            <PrepInfo icon="bar-chart-outline" label="Level" value={currentRecipe.difficulty} />
          </View>
        )}

        {loading ? (
          <View style={styles.loadingSection}>
            <ActivityIndicator color="#22c55e" size="large" />
            <Text style={styles.loadingText}>Generating recipe with AI...</Text>
          </View>
        ) : currentRecipe ? (
          <>
            {/* Ingredients */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Ingredients</Text>
              {groupIngredients(currentRecipe.ingredients).map(([cat, items]) => (
                <View key={cat} style={styles.ingredientGroup}>
                  <Text style={styles.ingredientCat}>
                    {CATEGORY_ICONS[cat] || '📦'} {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </Text>
                  {items.map((ing, i) => (
                    <View key={i} style={styles.ingredient}>
                      <View style={styles.ingredientDot} />
                      <Text style={styles.ingredientAmount}>{ing.amount}</Text>
                      <Text style={styles.ingredientName}>{ing.item}</Text>
                    </View>
                  ))}
                </View>
              ))}
            </View>

            {/* Instructions */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Instructions</Text>
              {currentRecipe.steps.map((step, i) => (
                <TouchableOpacity
                  key={i}
                  style={[styles.step, activeStep === i && styles.stepActive]}
                  onPress={() => setActiveStep(activeStep === i ? -1 : i)}
                >
                  <View style={[styles.stepNum, activeStep === i && styles.stepNumActive]}>
                    <Text style={[styles.stepNumText, activeStep === i && styles.stepNumTextActive]}>
                      {activeStep === i ? '✓' : i + 1}
                    </Text>
                  </View>
                  <Text style={[styles.stepText, activeStep === i && styles.stepTextActive]}>{step}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Tips & Meal Prep */}
            {currentRecipe.tips && (
              <View style={styles.tipCard}>
                <View style={styles.tipHeader}>
                  <Ionicons name="bulb-outline" size={20} color="#f59e0b" />
                  <Text style={styles.tipTitle}>Chef's Tip</Text>
                </View>
                <Text style={styles.tipText}>{currentRecipe.tips}</Text>
              </View>
            )}

            {currentRecipe.mealPrep && (
              <View style={styles.mealPrepCard}>
                <View style={styles.tipHeader}>
                  <Ionicons name="time-outline" size={20} color="#3b82f6" />
                  <Text style={[styles.tipTitle, { color: '#3b82f6' }]}>Meal Prep</Text>
                </View>
                <Text style={styles.tipText}>{currentRecipe.mealPrep}</Text>
              </View>
            )}
          </>
        ) : (
          <View style={styles.noRecipe}>
            {!state.goals?.apiKey ? (
              <>
                <Ionicons name="lock-closed-outline" size={40} color="#475569" />
                <Text style={styles.noRecipeTitle}>AI Recipe Details</Text>
                <Text style={styles.noRecipeText}>Add your Anthropic API key in Goals to get detailed recipes with ingredients and step-by-step instructions.</Text>
                <TouchableOpacity style={styles.noRecipeBtn} onPress={() => router.push('/goals')}>
                  <Text style={styles.noRecipeBtnText}>Add API Key</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity style={styles.noRecipeBtn} onPress={fetchRecipe}>
                  <Ionicons name="sparkles-outline" size={18} color="#fff" />
                  <Text style={styles.noRecipeBtnText}>Generate Recipe</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function groupIngredients(ingredients: Recipe['ingredients']): [string, Recipe['ingredients']][] {
  const map: Record<string, Recipe['ingredients']> = {};
  for (const ing of ingredients) {
    const cat = ing.category || 'other';
    if (!map[cat]) map[cat] = [];
    map[cat].push(ing);
  }
  return Object.entries(map);
}

function MacroTile({ value, unit, label, color }: { value: number; unit: string; label: string; color: string }) {
  return (
    <View style={styles.macroTile}>
      <Text style={[styles.macroValue, { color }]}>{value}</Text>
      <Text style={styles.macroUnit}>{unit}</Text>
      <Text style={styles.macroLabel}>{label}</Text>
    </View>
  );
}

function PrepInfo({ icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <View style={styles.prepInfo}>
      <Ionicons name={icon} size={18} color="#64748b" />
      <Text style={styles.prepLabel}>{label}</Text>
      <Text style={styles.prepValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0f172a' },
  scroll: { paddingBottom: 20 },
  error: { color: '#ef4444', padding: 20, fontSize: 16 },
  hero: { padding: 20, paddingBottom: 16 },
  mealTypeBadge: { backgroundColor: '#7c3aed33', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, alignSelf: 'flex-start', marginBottom: 10 },
  mealTypeBadgeText: { color: '#a78bfa', fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  mealName: { fontSize: 26, fontWeight: '800', color: '#f1f5f9', lineHeight: 32, marginBottom: 8 },
  mealDesc: { fontSize: 15, color: '#64748b', lineHeight: 22 },
  macroRow: { flexDirection: 'row', marginHorizontal: 16, backgroundColor: '#1e293b', borderRadius: 16, padding: 16, gap: 8, marginBottom: 12 },
  macroTile: { flex: 1, alignItems: 'center' },
  macroValue: { fontSize: 20, fontWeight: '800' },
  macroUnit: { fontSize: 10, color: '#64748b' },
  macroLabel: { fontSize: 11, color: '#64748b', marginTop: 2 },
  prepRow: { flexDirection: 'row', marginHorizontal: 16, backgroundColor: '#1e293b', borderRadius: 14, padding: 14, marginBottom: 16 },
  prepInfo: { flex: 1, alignItems: 'center', gap: 4 },
  prepLabel: { fontSize: 10, color: '#475569', textTransform: 'uppercase' },
  prepValue: { fontSize: 13, fontWeight: '600', color: '#e2e8f0' },
  section: { marginHorizontal: 16, marginBottom: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#f1f5f9', marginBottom: 12 },
  ingredientGroup: { marginBottom: 12 },
  ingredientCat: { fontSize: 13, fontWeight: '600', color: '#64748b', marginBottom: 8 },
  ingredient: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#1e293b' },
  ingredientDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#334155' },
  ingredientAmount: { fontSize: 14, fontWeight: '600', color: '#94a3b8', width: 70 },
  ingredientName: { flex: 1, fontSize: 15, color: '#f1f5f9' },
  step: { flexDirection: 'row', gap: 12, backgroundColor: '#1e293b', borderRadius: 14, padding: 14, marginBottom: 8 },
  stepActive: { backgroundColor: '#0f2010', borderWidth: 1, borderColor: '#22c55e' },
  stepNum: { width: 28, height: 28, borderRadius: 8, backgroundColor: '#334155', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  stepNumActive: { backgroundColor: '#22c55e' },
  stepNumText: { fontSize: 13, fontWeight: '700', color: '#94a3b8' },
  stepNumTextActive: { color: '#fff' },
  stepText: { flex: 1, fontSize: 15, color: '#94a3b8', lineHeight: 22 },
  stepTextActive: { color: '#f1f5f9' },
  tipCard: { marginHorizontal: 16, backgroundColor: '#1c1a0e', borderWidth: 1, borderColor: '#854d0e', borderRadius: 14, padding: 16, marginBottom: 12 },
  mealPrepCard: { marginHorizontal: 16, backgroundColor: '#0d1929', borderWidth: 1, borderColor: '#1e3a5f', borderRadius: 14, padding: 16, marginBottom: 12 },
  tipHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  tipTitle: { fontSize: 14, fontWeight: '700', color: '#f59e0b' },
  tipText: { fontSize: 14, color: '#94a3b8', lineHeight: 20 },
  loadingSection: { alignItems: 'center', padding: 40, gap: 16 },
  loadingText: { color: '#64748b', fontSize: 15 },
  noRecipe: { alignItems: 'center', padding: 40, gap: 12 },
  noRecipeTitle: { fontSize: 18, fontWeight: '700', color: '#f1f5f9' },
  noRecipeText: { fontSize: 14, color: '#64748b', textAlign: 'center', lineHeight: 20 },
  noRecipeBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#7c3aed', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 },
  noRecipeBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
