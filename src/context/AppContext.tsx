import React, { createContext, useContext, useEffect, useReducer } from 'react';
import { FoodLogEntry, FitnessGoals, MealPlan, ShoppingList } from '../types';
import * as storage from '../services/storage';

interface AppState {
  todayLog: FoodLogEntry[];
  goals: FitnessGoals | null;
  currentMealPlan: MealPlan | null;
  currentShoppingList: ShoppingList | null;
  recentProducts: any[];
  isLoading: boolean;
}

type Action =
  | { type: 'SET_TODAY_LOG'; payload: FoodLogEntry[] }
  | { type: 'SET_GOALS'; payload: FitnessGoals }
  | { type: 'SET_MEAL_PLAN'; payload: MealPlan }
  | { type: 'SET_SHOPPING_LIST'; payload: ShoppingList }
  | { type: 'SET_RECENT_PRODUCTS'; payload: any[] }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'ADD_LOG_ENTRY'; payload: FoodLogEntry }
  | { type: 'REMOVE_LOG_ENTRY'; payload: string };

const initialState: AppState = {
  todayLog: [],
  goals: null,
  currentMealPlan: null,
  currentShoppingList: null,
  recentProducts: [],
  isLoading: true,
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_TODAY_LOG':
      return { ...state, todayLog: action.payload };
    case 'SET_GOALS':
      return { ...state, goals: action.payload };
    case 'SET_MEAL_PLAN':
      return { ...state, currentMealPlan: action.payload };
    case 'SET_SHOPPING_LIST':
      return { ...state, currentShoppingList: action.payload };
    case 'SET_RECENT_PRODUCTS':
      return { ...state, recentProducts: action.payload };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'ADD_LOG_ENTRY':
      return { ...state, todayLog: [action.payload, ...state.todayLog] };
    case 'REMOVE_LOG_ENTRY':
      return { ...state, todayLog: state.todayLog.filter((e) => e.id !== action.payload) };
    default:
      return state;
  }
}

interface AppContextValue {
  state: AppState;
  addFoodEntry: (entry: FoodLogEntry) => Promise<void>;
  removeFoodEntry: (id: string) => Promise<void>;
  saveGoals: (goals: FitnessGoals) => Promise<void>;
  saveMealPlan: (plan: MealPlan) => Promise<void>;
  saveShoppingList: (list: ShoppingList) => Promise<void>;
  toggleShoppingItem: (itemId: string) => Promise<void>;
  addRecentProduct: (product: any) => Promise<void>;
  refresh: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const load = async () => {
    dispatch({ type: 'SET_LOADING', payload: true });
    const [todayLog, goals, plans, lists, recent] = await Promise.all([
      storage.getTodayLog(),
      storage.getFitnessGoals(),
      storage.getMealPlans(),
      storage.getShoppingLists(),
      storage.getRecentProducts(),
    ]);
    if (todayLog) dispatch({ type: 'SET_TODAY_LOG', payload: todayLog });
    if (goals) dispatch({ type: 'SET_GOALS', payload: goals });
    if (plans.length > 0) dispatch({ type: 'SET_MEAL_PLAN', payload: plans[0] });
    if (lists.length > 0) dispatch({ type: 'SET_SHOPPING_LIST', payload: lists[0] });
    dispatch({ type: 'SET_RECENT_PRODUCTS', payload: recent });
    dispatch({ type: 'SET_LOADING', payload: false });
  };

  useEffect(() => { load(); }, []);

  const addFoodEntry = async (entry: FoodLogEntry) => {
    await storage.addFoodLogEntry(entry);
    dispatch({ type: 'ADD_LOG_ENTRY', payload: entry });
  };

  const removeFoodEntry = async (id: string) => {
    await storage.removeFoodLogEntry(id);
    dispatch({ type: 'REMOVE_LOG_ENTRY', payload: id });
  };

  const saveGoals = async (goals: FitnessGoals) => {
    await storage.saveFitnessGoals(goals);
    dispatch({ type: 'SET_GOALS', payload: goals });
  };

  const saveMealPlan = async (plan: MealPlan) => {
    await storage.saveMealPlan(plan);
    dispatch({ type: 'SET_MEAL_PLAN', payload: plan });
  };

  const saveShoppingList = async (list: ShoppingList) => {
    await storage.saveShoppingList(list);
    dispatch({ type: 'SET_SHOPPING_LIST', payload: list });
  };

  const toggleShoppingItem = async (itemId: string) => {
    if (!state.currentShoppingList) return;
    await storage.toggleShoppingItem(state.currentShoppingList.weekOf, itemId);
    const updated = {
      ...state.currentShoppingList,
      items: state.currentShoppingList.items.map((i) =>
        i.id === itemId ? { ...i, checked: !i.checked } : i
      ),
    };
    dispatch({ type: 'SET_SHOPPING_LIST', payload: updated });
  };

  const addRecentProduct = async (product: any) => {
    await storage.addRecentProduct(product);
    dispatch({ type: 'SET_RECENT_PRODUCTS', payload: [product, ...state.recentProducts.filter((p) => p.barcode !== product.barcode)].slice(0, 20) });
  };

  return (
    <AppContext.Provider value={{ state, addFoodEntry, removeFoodEntry, saveGoals, saveMealPlan, saveShoppingList, toggleShoppingItem, addRecentProduct, refresh: load }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
