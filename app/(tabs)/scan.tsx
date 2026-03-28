import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, SafeAreaView,
  TextInput, FlatList, Image, ActivityIndicator, Modal, ScrollView, Alert,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { fetchProductByBarcode, searchProducts, Product } from '../../src/services/nutritionApi';
import { useApp } from '../../src/context/AppContext';
import { FoodLogEntry } from '../../src/types';

type Mode = 'scanner' | 'search';

export default function ScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState<Mode>('scanner');
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [mealType, setMealType] = useState<FoodLogEntry['mealType']>('lunch');
  const [servings, setServings] = useState('1');
  const { addFoodEntry, addRecentProduct, state } = useApp();
  const router = useRouter();
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!permission?.granted) requestPermission();
  }, []);

  const handleBarcode = async ({ data }: { data: string }) => {
    if (scanned || loading) return;
    setScanned(true);
    setLoading(true);
    try {
      const product = await fetchProductByBarcode(data);
      if (product) {
        await addRecentProduct(product);
        setSelectedProduct(product);
      } else {
        Alert.alert('Not Found', 'Product not found in database. Try searching by name.', [
          { text: 'Search', onPress: () => { setMode('search'); setScanned(false); } },
          { text: 'Scan Again', onPress: () => setScanned(false) },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (q: string) => {
    setSearchQuery(q);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    if (q.trim().length < 2) { setSearchResults([]); return; }
    searchTimeout.current = setTimeout(async () => {
      setSearching(true);
      const results = await searchProducts(q);
      setSearchResults(results);
      setSearching(false);
    }, 600);
  };

  const handleAddToLog = async () => {
    if (!selectedProduct) return;
    const entry: FoodLogEntry = {
      id: `${Date.now()}-${Math.random()}`,
      timestamp: new Date().toISOString(),
      productName: selectedProduct.name,
      brand: selectedProduct.brand,
      barcode: selectedProduct.barcode,
      imageUrl: selectedProduct.imageUrl,
      nutrition: selectedProduct.nutrition,
      servings: parseFloat(servings) || 1,
      mealType,
    };
    await addFoodEntry(entry);
    setSelectedProduct(null);
    setScanned(false);
    Alert.alert('Added!', `${selectedProduct.name} added to ${mealType}.`, [
      { text: 'OK' },
      { text: 'View Today', onPress: () => router.push('/') },
    ]);
  };

  const getMealTime = (): FoodLogEntry['mealType'] => {
    const h = new Date().getHours();
    if (h < 10) return 'breakfast';
    if (h < 14) return 'lunch';
    if (h < 19) return 'dinner';
    return 'snack';
  };

  useEffect(() => { setMealType(getMealTime()); }, []);

  if (!permission) return <View style={styles.safe} />;

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Food Scanner</Text>
        <View style={styles.tabs}>
          <TouchableOpacity style={[styles.tab, mode === 'scanner' && styles.activeTab]} onPress={() => setMode('scanner')}>
            <Ionicons name="barcode-outline" size={18} color={mode === 'scanner' ? '#22c55e' : '#64748b'} />
            <Text style={[styles.tabText, mode === 'scanner' && styles.activeTabText]}>Scan</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.tab, mode === 'search' && styles.activeTab]} onPress={() => setMode('search')}>
            <Ionicons name="search-outline" size={18} color={mode === 'search' ? '#22c55e' : '#64748b'} />
            <Text style={[styles.tabText, mode === 'search' && styles.activeTabText]}>Search</Text>
          </TouchableOpacity>
        </View>
      </View>

      {mode === 'scanner' ? (
        <View style={styles.scannerContainer}>
          {permission.granted ? (
            <>
              <CameraView
                style={styles.camera}
                facing="back"
                onBarcodeScanned={scanned ? undefined : handleBarcode}
                barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'qr'] }}
              />
              <View style={styles.overlay}>
                <View style={styles.scanFrame} />
                <Text style={styles.scanHint}>Point camera at product barcode</Text>
              </View>
              {loading && (
                <View style={styles.loadingOverlay}>
                  <ActivityIndicator size="large" color="#22c55e" />
                  <Text style={styles.loadingText}>Looking up product...</Text>
                </View>
              )}
              {scanned && !loading && !selectedProduct && (
                <TouchableOpacity style={styles.rescanBtn} onPress={() => setScanned(false)}>
                  <Ionicons name="refresh-outline" size={20} color="#fff" />
                  <Text style={styles.rescanText}>Scan Again</Text>
                </TouchableOpacity>
              )}
            </>
          ) : (
            <View style={styles.permDenied}>
              <Ionicons name="camera-outline" size={48} color="#475569" />
              <Text style={styles.permText}>Camera access needed to scan barcodes</Text>
              <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
                <Text style={styles.permBtnText}>Grant Permission</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Recent Products */}
          {state.recentProducts.length > 0 && (
            <View style={styles.recentSection}>
              <Text style={styles.recentTitle}>Recently Scanned</Text>
              <FlatList
                horizontal
                data={state.recentProducts.slice(0, 10)}
                keyExtractor={(item) => item.barcode}
                showsHorizontalScrollIndicator={false}
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.recentItem} onPress={() => setSelectedProduct(item)}>
                    {item.imageUrl ? (
                      <Image source={{ uri: item.imageUrl }} style={styles.recentImg} />
                    ) : (
                      <View style={[styles.recentImg, styles.recentImgEmpty]}>
                        <Ionicons name="fast-food-outline" size={20} color="#475569" />
                      </View>
                    )}
                    <Text style={styles.recentName} numberOfLines={2}>{item.name}</Text>
                  </TouchableOpacity>
                )}
                contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
              />
            </View>
          )}
        </View>
      ) : (
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Ionicons name="search-outline" size={20} color="#64748b" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search for food..."
              placeholderTextColor="#475569"
              value={searchQuery}
              onChangeText={handleSearch}
              autoFocus
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => { setSearchQuery(''); setSearchResults([]); }}>
                <Ionicons name="close-circle" size={20} color="#475569" />
              </TouchableOpacity>
            )}
          </View>
          {searching ? (
            <ActivityIndicator style={{ marginTop: 40 }} color="#22c55e" />
          ) : (
            <FlatList
              data={searchResults}
              keyExtractor={(item, i) => item.barcode || String(i)}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.searchResult} onPress={() => { setSelectedProduct(item); addRecentProduct(item); }}>
                  {item.imageUrl ? (
                    <Image source={{ uri: item.imageUrl }} style={styles.resultImg} />
                  ) : (
                    <View style={[styles.resultImg, styles.resultImgEmpty]}>
                      <Ionicons name="fast-food-outline" size={22} color="#475569" />
                    </View>
                  )}
                  <View style={styles.resultInfo}>
                    <Text style={styles.resultName} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.resultBrand}>{item.brand || 'Unknown brand'}</Text>
                    <View style={styles.resultMacros}>
                      <Text style={styles.calBadge}>{item.nutrition.calories} kcal</Text>
                      <Text style={styles.macroBadge}>P {item.nutrition.protein}g</Text>
                      <Text style={styles.macroBadge}>C {item.nutrition.carbs}g</Text>
                      <Text style={styles.macroBadge}>F {item.nutrition.fat}g</Text>
                    </View>
                  </View>
                  <Ionicons name="add-circle-outline" size={24} color="#22c55e" />
                </TouchableOpacity>
              )}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingTop: 8 }}
            />
          )}
        </View>
      )}

      {/* Add to Log Modal */}
      <Modal visible={!!selectedProduct} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => { setSelectedProduct(null); setScanned(false); }}>
        {selectedProduct && (
          <AddToLogSheet
            product={selectedProduct}
            mealType={mealType}
            servings={servings}
            onMealTypeChange={setMealType}
            onServingsChange={setServings}
            onAdd={handleAddToLog}
            onClose={() => { setSelectedProduct(null); setScanned(false); }}
          />
        )}
      </Modal>
    </SafeAreaView>
  );
}

interface AddToLogSheetProps {
  product: Product;
  mealType: FoodLogEntry['mealType'];
  servings: string;
  onMealTypeChange: (t: FoodLogEntry['mealType']) => void;
  onServingsChange: (s: string) => void;
  onAdd: () => void;
  onClose: () => void;
}

function AddToLogSheet({ product, mealType, servings, onMealTypeChange, onServingsChange, onAdd, onClose }: AddToLogSheetProps) {
  const sv = parseFloat(servings) || 1;
  const n = product.nutrition;
  const MEAL_TYPES: FoodLogEntry['mealType'][] = ['breakfast', 'lunch', 'dinner', 'snack'];

  return (
    <SafeAreaView style={styles.sheet}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.sheetHeader}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color="#94a3b8" />
          </TouchableOpacity>
          <Text style={styles.sheetTitle}>Add to Food Log</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Product Info */}
        <View style={styles.productCard}>
          {product.imageUrl ? (
            <Image source={{ uri: product.imageUrl }} style={styles.productImg} />
          ) : (
            <View style={[styles.productImg, styles.productImgEmpty]}>
              <Ionicons name="fast-food-outline" size={40} color="#475569" />
            </View>
          )}
          <View style={styles.productInfo}>
            <Text style={styles.productName}>{product.name}</Text>
            {product.brand && <Text style={styles.productBrand}>{product.brand}</Text>}
            <Text style={styles.productPer}>Per 100g</Text>
          </View>
        </View>

        {/* Nutrition Grid */}
        <View style={styles.nutritionGrid}>
          <NutriTile label="Calories" value={Math.round(n.calories * sv)} unit="kcal" color="#22c55e" big />
          <NutriTile label="Protein" value={Math.round(n.protein * sv * 10) / 10} unit="g" color="#3b82f6" />
          <NutriTile label="Carbs" value={Math.round(n.carbs * sv * 10) / 10} unit="g" color="#f59e0b" />
          <NutriTile label="Fat" value={Math.round(n.fat * sv * 10) / 10} unit="g" color="#ec4899" />
          <NutriTile label="Fiber" value={Math.round(n.fiber * sv * 10) / 10} unit="g" color="#8b5cf6" />
          <NutriTile label="Sugar" value={Math.round(n.sugar * sv * 10) / 10} unit="g" color="#f97316" />
          <NutriTile label="Sodium" value={Math.round(n.sodium * sv * 10) / 10} unit="mg" color="#ef4444" />
        </View>

        {/* Servings */}
        <View style={styles.servingsRow}>
          <Text style={styles.servingsLabel}>Servings</Text>
          <View style={styles.servingsControl}>
            <TouchableOpacity style={styles.servBtn} onPress={() => onServingsChange(String(Math.max(0.5, sv - 0.5)))}>
              <Ionicons name="remove" size={20} color="#f1f5f9" />
            </TouchableOpacity>
            <TextInput
              style={styles.servInput}
              value={servings}
              onChangeText={onServingsChange}
              keyboardType="decimal-pad"
            />
            <TouchableOpacity style={styles.servBtn} onPress={() => onServingsChange(String(sv + 0.5))}>
              <Ionicons name="add" size={20} color="#f1f5f9" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Meal Type */}
        <View style={styles.mealTypeSection}>
          <Text style={styles.servingsLabel}>Meal</Text>
          <View style={styles.mealTypeRow}>
            {MEAL_TYPES.map((t) => (
              <TouchableOpacity
                key={t}
                style={[styles.mealTypeBtn, mealType === t && styles.mealTypeBtnActive]}
                onPress={() => onMealTypeChange(t)}
              >
                <Text style={[styles.mealTypeBtnText, mealType === t && styles.mealTypeBtnTextActive]}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <TouchableOpacity style={styles.addBtn} onPress={onAdd}>
          <Ionicons name="add-circle-outline" size={22} color="#fff" />
          <Text style={styles.addBtnText}>Add to Log</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function NutriTile({ label, value, unit, color, big }: { label: string; value: number; unit: string; color: string; big?: boolean }) {
  return (
    <View style={[styles.nutriTile, big && styles.nutriTileBig]}>
      <Text style={[styles.nutriValue, { color }, big && styles.nutriValueBig]}>{value}</Text>
      <Text style={styles.nutriUnit}>{unit}</Text>
      <Text style={styles.nutriLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0f172a' },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  title: { fontSize: 26, fontWeight: '700', color: '#f1f5f9', marginBottom: 12 },
  tabs: { flexDirection: 'row', backgroundColor: '#1e293b', borderRadius: 10, padding: 3 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, borderRadius: 8 },
  activeTab: { backgroundColor: '#0f172a' },
  tabText: { fontSize: 14, fontWeight: '600', color: '#64748b' },
  activeTabText: { color: '#22c55e' },
  scannerContainer: { flex: 1 },
  camera: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  scanFrame: { width: 250, height: 160, borderWidth: 2, borderColor: '#22c55e', borderRadius: 12, backgroundColor: 'transparent' },
  scanHint: { position: 'absolute', bottom: 120, color: '#fff', fontSize: 14, textShadowColor: '#000', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  loadingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,23,42,0.85)', alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: '#94a3b8', fontSize: 16 },
  rescanBtn: { position: 'absolute', bottom: 40, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#22c55e', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 25 },
  rescanText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  permDenied: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 40 },
  permText: { color: '#94a3b8', fontSize: 16, textAlign: 'center' },
  permBtn: { backgroundColor: '#22c55e', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  permBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  recentSection: { backgroundColor: '#0f172a', paddingVertical: 12 },
  recentTitle: { fontSize: 13, fontWeight: '600', color: '#475569', paddingHorizontal: 20, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  recentItem: { width: 80, alignItems: 'center', gap: 6 },
  recentImg: { width: 60, height: 60, borderRadius: 10 },
  recentImgEmpty: { backgroundColor: '#1e293b', alignItems: 'center', justifyContent: 'center' },
  recentName: { fontSize: 11, color: '#64748b', textAlign: 'center' },
  searchContainer: { flex: 1, paddingHorizontal: 16 },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1e293b', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, gap: 10, marginVertical: 8 },
  searchInput: { flex: 1, fontSize: 16, color: '#f1f5f9' },
  searchResult: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1e293b', borderRadius: 12, padding: 12, marginBottom: 8, gap: 12 },
  resultImg: { width: 50, height: 50, borderRadius: 8 },
  resultImgEmpty: { backgroundColor: '#0f172a', alignItems: 'center', justifyContent: 'center' },
  resultInfo: { flex: 1, gap: 2 },
  resultName: { fontSize: 14, fontWeight: '600', color: '#f1f5f9' },
  resultBrand: { fontSize: 12, color: '#64748b' },
  resultMacros: { flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' },
  calBadge: { fontSize: 12, color: '#22c55e', fontWeight: '700' },
  macroBadge: { fontSize: 11, color: '#64748b', backgroundColor: '#0f172a', paddingHorizontal: 5, paddingVertical: 2, borderRadius: 4 },
  // Sheet
  sheet: { flex: 1, backgroundColor: '#0f172a' },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  closeBtn: { padding: 4 },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: '#f1f5f9' },
  productCard: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 16, paddingVertical: 12 },
  productImg: { width: 80, height: 80, borderRadius: 12 },
  productImgEmpty: { backgroundColor: '#1e293b', alignItems: 'center', justifyContent: 'center' },
  productInfo: { flex: 1, gap: 4 },
  productName: { fontSize: 16, fontWeight: '700', color: '#f1f5f9' },
  productBrand: { fontSize: 14, color: '#64748b' },
  productPer: { fontSize: 12, color: '#475569' },
  nutritionGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, gap: 8, marginBottom: 16 },
  nutriTile: { backgroundColor: '#1e293b', borderRadius: 12, padding: 12, alignItems: 'center', minWidth: '28%', flex: 1 },
  nutriTileBig: { minWidth: '100%', flexDirection: 'row', justifyContent: 'center', alignItems: 'baseline', gap: 4 },
  nutriValue: { fontSize: 22, fontWeight: '700' },
  nutriValueBig: { fontSize: 32 },
  nutriUnit: { fontSize: 12, color: '#64748b' },
  nutriLabel: { fontSize: 11, color: '#64748b', marginTop: 2 },
  servingsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 16 },
  servingsLabel: { fontSize: 15, fontWeight: '600', color: '#f1f5f9' },
  servingsControl: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  servBtn: { backgroundColor: '#1e293b', width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  servInput: { backgroundColor: '#1e293b', color: '#f1f5f9', fontSize: 18, fontWeight: '700', textAlign: 'center', width: 60, height: 42, borderRadius: 10 },
  mealTypeSection: { paddingHorizontal: 16, marginBottom: 20 },
  mealTypeRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  mealTypeBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: '#1e293b', alignItems: 'center' },
  mealTypeBtnActive: { backgroundColor: '#22c55e' },
  mealTypeBtnText: { fontSize: 13, fontWeight: '600', color: '#64748b' },
  mealTypeBtnTextActive: { color: '#fff' },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#22c55e', marginHorizontal: 16, paddingVertical: 16, borderRadius: 14, marginBottom: 20 },
  addBtnText: { fontSize: 17, fontWeight: '700', color: '#fff' },
});
