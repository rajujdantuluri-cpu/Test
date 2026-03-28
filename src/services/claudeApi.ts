import Anthropic from '@anthropic-ai/sdk';
import { FitnessGoals, MealPlan, ShoppingList, Recipe } from '../types';

function getClient(apiKey: string) {
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
}

export async function generateMealPlan(
  goals: FitnessGoals,
  recentFoods: string[],
  apiKey: string
): Promise<{ mealPlan: MealPlan; shoppingList: ShoppingList }> {
  const client = getClient(apiKey);

  const weekOf = getMonday(new Date()).toISOString().split('T')[0];

  const systemPrompt = `You are a professional nutritionist and meal planner. Generate practical, delicious weekly meal plans tailored to the user's fitness goals. Always respond with valid JSON only, no markdown, no explanation.`;

  const userPrompt = `Create a detailed 7-day meal plan for someone with these fitness goals:
- Goal: ${goals.goal} (${goals.goalDescription})
- Daily calories target: ${goals.dailyCalories} kcal
- Protein: ${goals.proteinGrams}g | Carbs: ${goals.carbsGrams}g | Fat: ${goals.fatGrams}g
- Dietary preferences: ${goals.dietaryPreferences?.join(', ') || 'none'}
- Foods they like/have scanned recently: ${recentFoods.slice(0, 10).join(', ') || 'various'}

Respond ONLY with this JSON structure (no markdown):
{
  "days": [
    {
      "day": "Monday",
      "meals": [
        {
          "id": "mon-breakfast",
          "type": "breakfast",
          "name": "Meal name",
          "description": "Brief description",
          "calories": 400,
          "protein": 25,
          "carbs": 45,
          "fat": 12,
          "prepTime": "10 min",
          "recipe": {
            "servings": 1,
            "ingredients": [
              { "item": "ingredient name", "amount": "1 cup", "category": "produce" }
            ],
            "steps": [
              "Step 1 instruction",
              "Step 2 instruction"
            ],
            "tips": "Optional cooking tip"
          }
        }
      ],
      "totalCalories": 1800,
      "totalProtein": 140,
      "totalCarbs": 200,
      "totalFat": 55
    }
  ]
}
Include breakfast, lunch, dinner, and 1 snack for each of the 7 days (Monday through Sunday).`;

  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 8192,
    messages: [{ role: 'user', content: userPrompt }],
    system: systemPrompt,
  });

  const text = (message.content[0] as any).text;
  const parsed = JSON.parse(text);

  const mealPlan: MealPlan = {
    id: `plan-${Date.now()}`,
    weekOf,
    days: parsed.days,
    generatedAt: new Date().toISOString(),
  };

  const shoppingList = buildShoppingList(mealPlan);
  return { mealPlan, shoppingList };
}

export async function generateRecipeDetail(
  mealName: string,
  macros: { calories: number; protein: number; carbs: number; fat: number },
  goals: FitnessGoals,
  apiKey: string
): Promise<Recipe> {
  const client = getClient(apiKey);

  const prompt = `Create a detailed recipe for "${mealName}" with approximately ${macros.calories} calories, ${macros.protein}g protein, ${macros.carbs}g carbs, ${macros.fat}g fat.

Respond ONLY with this JSON (no markdown):
{
  "name": "${mealName}",
  "servings": 1,
  "prepTime": "X min",
  "cookTime": "X min",
  "difficulty": "Easy|Medium|Hard",
  "ingredients": [
    { "item": "ingredient", "amount": "quantity", "category": "produce|protein|dairy|grains|pantry|frozen" }
  ],
  "steps": ["Step 1...", "Step 2..."],
  "nutrition": { "calories": ${macros.calories}, "protein": ${macros.protein}, "carbs": ${macros.carbs}, "fat": ${macros.fat} },
  "tips": "Helpful tip",
  "mealPrep": "Meal prep instructions if applicable"
}`;

  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 2048,
    messages: [{ role: 'user', content: prompt }],
  });

  const text = (message.content[0] as any).text;
  return JSON.parse(text);
}

function buildShoppingList(mealPlan: MealPlan): ShoppingList {
  const itemMap = new Map<string, { id: string; name: string; amount: string; category: string; checked: boolean; recipes: string[] }>();

  for (const day of mealPlan.days) {
    for (const meal of day.meals) {
      if (!meal.recipe?.ingredients) continue;
      for (const ing of meal.recipe.ingredients) {
        const key = ing.item.toLowerCase().trim();
        if (itemMap.has(key)) {
          const existing = itemMap.get(key)!;
          if (!existing.recipes.includes(meal.name)) {
            existing.recipes.push(meal.name);
          }
        } else {
          itemMap.set(key, {
            id: `item-${Date.now()}-${Math.random()}`,
            name: ing.item,
            amount: ing.amount,
            category: ing.category || 'other',
            checked: false,
            recipes: [meal.name],
          });
        }
      }
    }
  }

  const items = Array.from(itemMap.values()).sort((a, b) =>
    a.category.localeCompare(b.category) || a.name.localeCompare(b.name)
  );

  return {
    id: `list-${Date.now()}`,
    weekOf: mealPlan.weekOf,
    items,
    mealPlanId: mealPlan.id,
    generatedAt: new Date().toISOString(),
  };
}

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d;
}
