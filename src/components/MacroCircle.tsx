import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

interface MacroCircleProps {
  calories: number;
  target: number;
  protein: number;
  carbs: number;
  fat: number;
}

export default function MacroCircle({ calories, target, protein, carbs, fat }: MacroCircleProps) {
  const size = 160;
  const radius = 65;
  const circumference = 2 * Math.PI * radius;
  const pct = target > 0 ? Math.min(calories / target, 1) : 0;
  const strokeDashoffset = circumference * (1 - pct);
  const remaining = Math.max(target - calories, 0);

  return (
    <View style={styles.wrapper}>
      <View style={styles.circleContainer}>
        <Svg width={size} height={size}>
          <Circle
            cx={size / 2} cy={size / 2} r={radius}
            stroke="#1e293b" strokeWidth={12} fill="none"
          />
          <Circle
            cx={size / 2} cy={size / 2} r={radius}
            stroke={pct >= 1 ? '#ef4444' : '#22c55e'}
            strokeWidth={12} fill="none"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
          />
        </Svg>
        <View style={styles.centerText}>
          <Text style={styles.calNumber}>{calories}</Text>
          <Text style={styles.calLabel}>kcal</Text>
          <Text style={styles.remaining}>{remaining} left</Text>
        </View>
      </View>

      <View style={styles.macros}>
        <MacroPill label="Protein" value={protein} color="#3b82f6" />
        <MacroPill label="Carbs" value={carbs} color="#f59e0b" />
        <MacroPill label="Fat" value={fat} color="#ec4899" />
      </View>
    </View>
  );
}

function MacroPill({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={styles.pill}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.pillValue}>{value}g</Text>
      <Text style={styles.pillLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', paddingVertical: 8 },
  circleContainer: { position: 'relative', alignItems: 'center', justifyContent: 'center' },
  centerText: { position: 'absolute', alignItems: 'center' },
  calNumber: { fontSize: 28, fontWeight: '700', color: '#f1f5f9' },
  calLabel: { fontSize: 12, color: '#64748b', marginTop: -2 },
  remaining: { fontSize: 11, color: '#64748b', marginTop: 2 },
  macros: { flexDirection: 'row', gap: 20, marginTop: 16 },
  pill: { alignItems: 'center', gap: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  pillValue: { fontSize: 15, fontWeight: '700', color: '#f1f5f9' },
  pillLabel: { fontSize: 11, color: '#64748b' },
});
