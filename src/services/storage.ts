import AsyncStorage from '@react-native-async-storage/async-storage';
import { FoodLogEntry, FitnessGoals, MealPlan, ShoppingList } from '../types';

const KEYS = {
  FOOD_LOG: 'food_log',
  FITNESS_GOALS: 'fitness_goals',
  MEAL_PLANS: 'meal_plans',
  SHOPPING_LISTS: 'shopping_lists',
  RECENT_PRODUCTS: 'recent_products',
};

// Food Log
export async function getFoodLog(): Promise<FoodLogEntry[]> {
  const raw = await AsyncStorage.getItem(KEYS.FOOD_LOG);
  return raw ? JSON.parse(raw) : [];
}

export async function addFoodLogEntry(entry: FoodLogEntry): Promise<void> {
  const log = await getFoodLog();
  log.unshift(entry);
  await AsyncStorage.setItem(KEYS.FOOD_LOG, JSON.stringify(log.slice(0, 500)));
}

export async function removeFoodLogEntry(id: string): Promise<void> {
  const log = await getFoodLog();
  await AsyncStorage.setItem(
    KEYS.FOOD_LOG,
    JSON.stringify(log.filter((e) => e.id !== id))
  );
}

export async function getTodayLog(): Promise<FoodLogEntry[]> {
  const log = await getFoodLog();
  const today = new Date().toDateString();
  return log.filter((e) => new Date(e.timestamp).toDateString() === today);
}

// Fitness Goals
export async function getFitnessGoals(): Promise<FitnessGoals | null> {
  const raw = await AsyncStorage.getItem(KEYS.FITNESS_GOALS);
  return raw ? JSON.parse(raw) : null;
}

export async function saveFitnessGoals(goals: FitnessGoals): Promise<void> {
  await AsyncStorage.setItem(KEYS.FITNESS_GOALS, JSON.stringify(goals));
}

// Meal Plans
export async function getMealPlans(): Promise<MealPlan[]> {
  const raw = await AsyncStorage.getItem(KEYS.MEAL_PLANS);
  return raw ? JSON.parse(raw) : [];
}

export async function saveMealPlan(plan: MealPlan): Promise<void> {
  const plans = await getMealPlans();
  const idx = plans.findIndex((p) => p.weekOf === plan.weekOf);
  if (idx >= 0) plans[idx] = plan;
  else plans.unshift(plan);
  await AsyncStorage.setItem(KEYS.MEAL_PLANS, JSON.stringify(plans.slice(0, 10)));
}

// Shopping Lists
export async function getShoppingLists(): Promise<ShoppingList[]> {
  const raw = await AsyncStorage.getItem(KEYS.SHOPPING_LISTS);
  return raw ? JSON.parse(raw) : [];
}

export async function saveShoppingList(list: ShoppingList): Promise<void> {
  const lists = await getShoppingLists();
  const idx = lists.findIndex((l) => l.weekOf === list.weekOf);
  if (idx >= 0) lists[idx] = list;
  else lists.unshift(list);
  await AsyncStorage.setItem(KEYS.SHOPPING_LISTS, JSON.stringify(lists.slice(0, 10)));
}

export async function toggleShoppingItem(weekOf: string, itemId: string): Promise<void> {
  const lists = await getShoppingLists();
  const list = lists.find((l) => l.weekOf === weekOf);
  if (!list) return;
  const item = list.items.find((i) => i.id === itemId);
  if (item) item.checked = !item.checked;
  await AsyncStorage.setItem(KEYS.SHOPPING_LISTS, JSON.stringify(lists));
}

// Recent products
export async function getRecentProducts(): Promise<any[]> {
  const raw = await AsyncStorage.getItem(KEYS.RECENT_PRODUCTS);
  return raw ? JSON.parse(raw) : [];
}

export async function addRecentProduct(product: any): Promise<void> {
  const recent = await getRecentProducts();
  const filtered = recent.filter((p) => p.barcode !== product.barcode);
  filtered.unshift(product);
  await AsyncStorage.setItem(KEYS.RECENT_PRODUCTS, JSON.stringify(filtered.slice(0, 20)));
}
