import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Image,
  SafeAreaView, ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { fetchProductByBarcode, Product } from '../../src/services/nutritionApi';
import MacroBar from '../../src/components/MacroBar';

export default function ProductDetailScreen() {
  const { barcode } = useLocalSearchParams<{ barcode: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (barcode) {
      fetchProductByBarcode(barcode).then((p) => {
        setProduct(p);
        setLoading(false);
      });
    }
  }, [barcode]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator style={{ flex: 1 }} color="#22c55e" />
      </SafeAreaView>
    );
  }

  if (!product) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={styles.notFound}>Product not found</Text>
      </SafeAreaView>
    );
  }

  const n = product.nutrition;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {product.imageUrl ? (
          <Image source={{ uri: product.imageUrl }} style={styles.image} resizeMode="contain" />
        ) : (
          <View style={styles.imagePlaceholder} />
        )}

        <View style={styles.content}>
          <Text style={styles.name}>{product.name}</Text>
          {product.brand && <Text style={styles.brand}>{product.brand}</Text>}

          <View style={styles.calCard}>
            <Text style={styles.calValue}>{n.calories}</Text>
            <Text style={styles.calLabel}>kcal per 100g</Text>
          </View>

          <Text style={styles.sectionTitle}>Nutritional Info (per 100g)</Text>
          <View style={styles.macrosCard}>
            <MacroBar label="Protein" value={n.protein} target={50} color="#3b82f6" />
            <MacroBar label="Carbohydrates" value={n.carbs} target={250} color="#f59e0b" />
            <MacroBar label="Fat" value={n.fat} target={65} color="#ec4899" />
            <MacroBar label="Fiber" value={n.fiber} target={30} color="#8b5cf6" />
            <MacroBar label="Sugar" value={n.sugar} target={50} color="#f97316" />
          </View>

          <View style={styles.nutriGrid}>
            <NutriRow label="Protein" value={`${n.protein}g`} />
            <NutriRow label="Carbohydrates" value={`${n.carbs}g`} />
            <NutriRow label="Fat" value={`${n.fat}g`} />
            <NutriRow label="Fiber" value={`${n.fiber}g`} />
            <NutriRow label="Sugar" value={`${n.sugar}g`} />
            <NutriRow label="Sodium" value={`${n.sodium}mg`} />
          </View>

          {product.ingredients && (
            <>
              <Text style={styles.sectionTitle}>Ingredients</Text>
              <Text style={styles.ingredients}>{product.ingredients}</Text>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function NutriRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.nutriRow}>
      <Text style={styles.nutriLabel}>{label}</Text>
      <Text style={styles.nutriValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0f172a' },
  scroll: { paddingBottom: 40 },
  image: { width: '100%', height: 220, backgroundColor: '#fff' },
  imagePlaceholder: { height: 180, backgroundColor: '#1e293b' },
  content: { padding: 20 },
  name: { fontSize: 22, fontWeight: '700', color: '#f1f5f9', marginBottom: 4 },
  brand: { fontSize: 15, color: '#64748b', marginBottom: 16 },
  calCard: { backgroundColor: '#1e293b', borderRadius: 16, padding: 20, alignItems: 'center', marginBottom: 20 },
  calValue: { fontSize: 48, fontWeight: '800', color: '#22c55e' },
  calLabel: { fontSize: 14, color: '#64748b' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#f1f5f9', marginBottom: 12, marginTop: 8 },
  macrosCard: { backgroundColor: '#1e293b', borderRadius: 16, padding: 16, marginBottom: 16 },
  nutriGrid: { backgroundColor: '#1e293b', borderRadius: 16, overflow: 'hidden', marginBottom: 16 },
  nutriRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#0f172a' },
  nutriLabel: { fontSize: 15, color: '#94a3b8' },
  nutriValue: { fontSize: 15, fontWeight: '600', color: '#f1f5f9' },
  ingredients: { fontSize: 13, color: '#64748b', lineHeight: 20, backgroundColor: '#1e293b', padding: 14, borderRadius: 12 },
  notFound: { padding: 20, color: '#ef4444', fontSize: 16 },
});
