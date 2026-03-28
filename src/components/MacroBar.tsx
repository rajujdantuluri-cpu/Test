import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface MacroBarProps {
  label: string;
  value: number;
  target: number;
  color: string;
  unit?: string;
}

export default function MacroBar({ label, value, target, color, unit = 'g' }: MacroBarProps) {
  const pct = target > 0 ? Math.min(value / target, 1) : 0;
  const over = value > target && target > 0;

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.value, over && styles.over]}>
          {value}{unit} / {target}{unit}
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct * 100}%`, backgroundColor: over ? '#ef4444' : color }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 10 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  label: { fontSize: 13, color: '#94a3b8', fontWeight: '500' },
  value: { fontSize: 13, color: '#e2e8f0', fontWeight: '600' },
  over: { color: '#ef4444' },
  track: { height: 6, backgroundColor: '#1e293b', borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
});
