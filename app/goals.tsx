import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  SafeAreaView, TextInput, Alert, Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useApp } from '../src/context/AppContext';
import { FitnessGoals } from '../src/types';

const GOALS = [
  { id: 'lose_weight', label: 'Lose Weight', icon: '🔥', desc: 'Caloric deficit to shed fat' },
  { id: 'maintain', label: 'Maintain', icon: '⚖️', desc: 'Stay at current weight' },
  { id: 'gain_muscle', label: 'Gain Muscle', icon: '💪', desc: 'Build lean muscle mass' },
  { id: 'bulk', label: 'Bulk', icon: '🏋️', desc: 'Aggressive muscle gain' },
] as const;

const ACTIVITY = [
  { id: 'sedentary', label: 'Sedentary', desc: 'Little or no exercise' },
  { id: 'light', label: 'Light', desc: '1-3 days/week' },
  { id: 'moderate', label: 'Moderate', desc: '3-5 days/week' },
  { id: 'active', label: 'Active', desc: '6-7 days/week' },
  { id: 'very_active', label: 'Very Active', desc: 'Hard exercise daily' },
] as const;

const DIETARY = ['Vegetarian', 'Vegan', 'Gluten-Free', 'Dairy-Free', 'Keto', 'Paleo', 'Halal', 'Kosher'];

export default function GoalsScreen() {
  const { state, saveGoals } = useApp();
  const router = useRouter();
  const existing = state.goals;

  const [goal, setGoal] = useState<FitnessGoals['goal']>(existing?.goal || 'maintain');
  const [age, setAge] = useState(existing?.age?.toString() || '');
  const [weight, setWeight] = useState(existing?.weight?.toString() || '');
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>(existing?.weightUnit || 'lbs');
  const [height, setHeight] = useState(existing?.height?.toString() || '');
  const [heightUnit, setHeightUnit] = useState<'cm' | 'ft'>(existing?.heightUnit || 'ft');
  const [activity, setActivity] = useState<FitnessGoals['activityLevel']>(existing?.activityLevel || 'moderate');
  const [dietary, setDietary] = useState<string[]>(existing?.dietaryPreferences || []);
  const [calories, setCalories] = useState(existing?.dailyCalories?.toString() || '');
  const [protein, setProtein] = useState(existing?.proteinGrams?.toString() || '');
  const [carbs, setCarbs] = useState(existing?.carbsGrams?.toString() || '');
  const [fat, setFat] = useState(existing?.fatGrams?.toString() || '');
  const [apiKey, setApiKey] = useState(existing?.apiKey || '');
  const [showApiKey, setShowApiKey] = useState(false);
  const [autoCalc, setAutoCalc] = useState(!existing?.dailyCalories);

  useEffect(() => {
    if (!autoCalc) return;
    const w = parseFloat(weight);
    const h = parseFloat(height);
    const a = parseInt(age);
    if (!w || !h || !a) return;

    const wKg = weightUnit === 'lbs' ? w * 0.453592 : w;
    const hCm = heightUnit === 'ft' ? h * 30.48 : h;

    // Mifflin-St Jeor BMR (male default, adjust if gender added)
    const bmr = 10 * wKg + 6.25 * hCm - 5 * a + 5;

    const multipliers: Record<string, number> = {
      sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9,
    };
    const tdee = Math.round(bmr * (multipliers[activity || 'moderate'] || 1.55));

    let targetCal = tdee;
    if (goal === 'lose_weight') targetCal = tdee - 500;
    else if (goal === 'gain_muscle') targetCal = tdee + 250;
    else if (goal === 'bulk') targetCal = tdee + 500;

    const proteinG = Math.round(wKg * (goal === 'gain_muscle' || goal === 'bulk' ? 2.2 : 1.8));
    const fatG = Math.round((targetCal * 0.25) / 9);
    const carbG = Math.round((targetCal - proteinG * 4 - fatG * 9) / 4);

    setCalories(String(targetCal));
    setProtein(String(proteinG));
    setCarbs(String(Math.max(carbG, 50)));
    setFat(String(fatG));
  }, [weight, weightUnit, height, heightUnit, age, activity, goal, autoCalc]);

  const toggleDietary = (item: string) => {
    setDietary((prev) => prev.includes(item) ? prev.filter((d) => d !== item) : [...prev, item]);
  };

  const handleSave = async () => {
    if (!calories || !protein || !carbs || !fat) {
      Alert.alert('Missing Info', 'Please set your calorie and macro targets.');
      return;
    }

    const selectedGoal = GOALS.find((g) => g.id === goal);
    const goals: FitnessGoals = {
      goal,
      goalDescription: selectedGoal?.desc || '',
      dailyCalories: parseInt(calories),
      proteinGrams: parseInt(protein),
      carbsGrams: parseInt(carbs),
      fatGrams: parseInt(fat),
      dietaryPreferences: dietary,
      age: parseInt(age) || undefined,
      weight: parseFloat(weight) || undefined,
      weightUnit,
      height: parseFloat(height) || undefined,
      heightUnit,
      activityLevel: activity,
      apiKey: apiKey || undefined,
    };

    await saveGoals(goals);
    Alert.alert('Saved!', 'Your fitness goals have been updated.', [
      { text: 'OK', onPress: () => router.back() },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Goal Selection */}
        <Text style={styles.sectionTitle}>My Goal</Text>
        <View style={styles.goalGrid}>
          {GOALS.map((g) => (
            <TouchableOpacity
              key={g.id}
              style={[styles.goalCard, goal === g.id && styles.goalCardActive]}
              onPress={() => setGoal(g.id)}
            >
              <Text style={styles.goalIcon}>{g.icon}</Text>
              <Text style={[styles.goalLabel, goal === g.id && styles.goalLabelActive]}>{g.label}</Text>
              <Text style={styles.goalDesc}>{g.desc}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Body Info */}
        <Text style={styles.sectionTitle}>Body Info</Text>
        <View style={styles.card}>
          <View style={styles.inputRow}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Age</Text>
              <TextInput style={styles.input} value={age} onChangeText={setAge} keyboardType="numeric" placeholder="25" placeholderTextColor="#475569" />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Weight</Text>
              <View style={styles.inputWithUnit}>
                <TextInput style={[styles.input, { flex: 1 }]} value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder="70" placeholderTextColor="#475569" />
                <TouchableOpacity style={styles.unitToggle} onPress={() => setWeightUnit(weightUnit === 'kg' ? 'lbs' : 'kg')}>
                  <Text style={styles.unitText}>{weightUnit}</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Height</Text>
              <View style={styles.inputWithUnit}>
                <TextInput style={[styles.input, { flex: 1 }]} value={height} onChangeText={setHeight} keyboardType="decimal-pad" placeholder="175" placeholderTextColor="#475569" />
                <TouchableOpacity style={styles.unitToggle} onPress={() => setHeightUnit(heightUnit === 'cm' ? 'ft' : 'cm')}>
                  <Text style={styles.unitText}>{heightUnit}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>

        {/* Activity Level */}
        <Text style={styles.sectionTitle}>Activity Level</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingBottom: 4 }}>
          {ACTIVITY.map((a) => (
            <TouchableOpacity
              key={a.id}
              style={[styles.activityBtn, activity === a.id && styles.activityBtnActive]}
              onPress={() => setActivity(a.id)}
            >
              <Text style={[styles.activityLabel, activity === a.id && styles.activityLabelActive]}>{a.label}</Text>
              <Text style={styles.activityDesc}>{a.desc}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Macros */}
        <View style={styles.macroHeader}>
          <Text style={styles.sectionTitle}>Daily Targets</Text>
          <View style={styles.autoRow}>
            <Text style={styles.autoLabel}>Auto-calculate</Text>
            <Switch value={autoCalc} onValueChange={setAutoCalc} trackColor={{ true: '#22c55e' }} thumbColor="#fff" />
          </View>
        </View>
        <View style={styles.card}>
          <View style={styles.macroGrid}>
            <MacroInput label="Calories" value={calories} onChange={setCalories} unit="kcal" color="#22c55e" disabled={autoCalc} />
            <MacroInput label="Protein" value={protein} onChange={setProtein} unit="g" color="#3b82f6" disabled={autoCalc} />
            <MacroInput label="Carbs" value={carbs} onChange={setCarbs} unit="g" color="#f59e0b" disabled={autoCalc} />
            <MacroInput label="Fat" value={fat} onChange={setFat} unit="g" color="#ec4899" disabled={autoCalc} />
          </View>
        </View>

        {/* Dietary Preferences */}
        <Text style={styles.sectionTitle}>Dietary Preferences</Text>
        <View style={styles.dietaryGrid}>
          {DIETARY.map((d) => (
            <TouchableOpacity
              key={d}
              style={[styles.dietChip, dietary.includes(d) && styles.dietChipActive]}
              onPress={() => toggleDietary(d)}
            >
              <Text style={[styles.dietChipText, dietary.includes(d) && styles.dietChipTextActive]}>{d}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Claude API Key */}
        <Text style={styles.sectionTitle}>AI Meal Planning</Text>
        <View style={styles.card}>
          <Text style={styles.apiDesc}>Enter your Anthropic API key to enable AI-powered meal recommendations and recipe generation.</Text>
          <View style={styles.apiKeyRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={apiKey}
              onChangeText={setApiKey}
              placeholder="sk-ant-..."
              placeholderTextColor="#475569"
              secureTextEntry={!showApiKey}
              autoCapitalize="none"
            />
            <TouchableOpacity onPress={() => setShowApiKey(!showApiKey)} style={styles.eyeBtn}>
              <Ionicons name={showApiKey ? 'eye-off-outline' : 'eye-outline'} size={20} color="#64748b" />
            </TouchableOpacity>
          </View>
          <Text style={styles.apiNote}>Your API key is stored locally on your device only.</Text>
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Ionicons name="checkmark-circle-outline" size={22} color="#fff" />
          <Text style={styles.saveBtnText}>Save Goals</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function MacroInput({ label, value, onChange, unit, color, disabled }: { label: string; value: string; onChange: (v: string) => void; unit: string; color: string; disabled: boolean }) {
  return (
    <View style={styles.macroInputBox}>
      <Text style={[styles.macroInputLabel, { color }]}>{label}</Text>
      <View style={styles.macroInputRow}>
        <TextInput
          style={[styles.macroInput, disabled && styles.macroInputDisabled]}
          value={value}
          onChangeText={onChange}
          keyboardType="numeric"
          editable={!disabled}
        />
        <Text style={styles.macroInputUnit}>{unit}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0f172a' },
  scroll: { padding: 16 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10, marginTop: 16, marginLeft: 4 },
  card: { backgroundColor: '#1e293b', borderRadius: 16, padding: 16, marginBottom: 4 },
  goalGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  goalCard: { width: '47%', backgroundColor: '#1e293b', borderRadius: 14, padding: 14, alignItems: 'center', gap: 6, borderWidth: 2, borderColor: 'transparent' },
  goalCardActive: { borderColor: '#22c55e', backgroundColor: '#052e16' },
  goalIcon: { fontSize: 28 },
  goalLabel: { fontSize: 15, fontWeight: '700', color: '#94a3b8' },
  goalLabelActive: { color: '#22c55e' },
  goalDesc: { fontSize: 11, color: '#475569', textAlign: 'center' },
  inputRow: { flexDirection: 'row', gap: 10 },
  inputGroup: { flex: 1 },
  inputLabel: { fontSize: 12, color: '#64748b', marginBottom: 6 },
  input: { backgroundColor: '#0f172a', borderRadius: 10, padding: 12, color: '#f1f5f9', fontSize: 15 },
  inputWithUnit: { flexDirection: 'row', gap: 4 },
  unitToggle: { backgroundColor: '#22c55e', paddingHorizontal: 10, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  unitText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  activityBtn: { backgroundColor: '#1e293b', borderRadius: 12, padding: 12, minWidth: 100, borderWidth: 2, borderColor: 'transparent' },
  activityBtnActive: { borderColor: '#22c55e', backgroundColor: '#052e16' },
  activityLabel: { fontSize: 14, fontWeight: '700', color: '#94a3b8', marginBottom: 2 },
  activityLabelActive: { color: '#22c55e' },
  activityDesc: { fontSize: 11, color: '#475569' },
  macroHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  autoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  autoLabel: { fontSize: 13, color: '#64748b' },
  macroGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  macroInputBox: { width: '47%' },
  macroInputLabel: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  macroInputRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  macroInput: { flex: 1, backgroundColor: '#0f172a', borderRadius: 10, padding: 12, color: '#f1f5f9', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  macroInputDisabled: { opacity: 0.5 },
  macroInputUnit: { fontSize: 12, color: '#475569' },
  dietaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dietChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#1e293b', borderWidth: 1, borderColor: '#1e293b' },
  dietChipActive: { backgroundColor: '#052e16', borderColor: '#22c55e' },
  dietChipText: { fontSize: 13, color: '#64748b' },
  dietChipTextActive: { color: '#22c55e' },
  apiDesc: { fontSize: 13, color: '#64748b', marginBottom: 12, lineHeight: 18 },
  apiKeyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  eyeBtn: { padding: 8 },
  apiNote: { fontSize: 11, color: '#334155', marginTop: 8 },
  saveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#22c55e', paddingVertical: 16, borderRadius: 14, marginTop: 24 },
  saveBtnText: { fontSize: 17, fontWeight: '700', color: '#fff' },
});
