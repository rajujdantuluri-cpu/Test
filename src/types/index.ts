import { NutritionInfo } from '../services/nutritionApi';

export interface FoodLogEntry {
  id: string;
  timestamp: string;
  productName: string;
  brand: string;
  barcode: string;
  imageUrl: string;
  nutrition: NutritionInfo;
  servings: number;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
}

export interface FitnessGoals {
  goal: 'lose_weight' | 'maintain' | 'gain_muscle' | 'bulk';
  goalDescription: string;
  dailyCalories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  dietaryPreferences: string[];
  age?: number;
  weight?: number;
  weightUnit?: 'kg' | 'lbs';
  height?: number;
  heightUnit?: 'cm' | 'ft';
  activityLevel?: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
  apiKey?: string;
}

export interface MealIngredient {
  item: string;
  amount: string;
  category: string;
}

export interface Recipe {
  name: string;
  servings: number;
  prepTime: string;
  cookTime: string;
  difficulty: string;
  ingredients: MealIngredient[];
  steps: string[];
  nutrition: { calories: number; protein: number; carbs: number; fat: number };
  tips?: string;
  mealPrep?: string;
}

export interface Meal {
  id: string;
  type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  name: string;
  description: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  prepTime: string;
  recipe?: Recipe;
}

export interface DayPlan {
  day: string;
  meals: Meal[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
}

export interface MealPlan {
  id: string;
  weekOf: string;
  days: DayPlan[];
  generatedAt: string;
}

export interface ShoppingItem {
  id: string;
  name: string;
  amount: string;
  category: string;
  checked: boolean;
  recipes: string[];
}

export interface ShoppingList {
  id: string;
  weekOf: string;
  items: ShoppingItem[];
  mealPlanId: string;
  generatedAt: string;
}
