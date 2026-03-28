# NutriScan — iPhone Nutrition Tracker & Meal Planner

A React Native (Expo) app for scanning products, tracking nutrition, and getting AI-powered meal plans with shopping lists.

## Features

### Barcode Scanner
- Scan any product barcode with your iPhone camera
- Instantly see calories, protein, carbs, fat, fiber, sugar, and sodium
- Falls back to text search if barcode isn't found
- Recently scanned products saved locally

### Food Diary
- Log food to Breakfast, Lunch, Dinner, or Snack
- Adjustable serving sizes
- Daily calorie ring with macro progress bars
- Visual breakdown of today's intake

### Fitness Goals
- Choose your goal: Lose Weight / Maintain / Gain Muscle / Bulk
- Auto-calculate calorie & macro targets from age, weight, height, activity level
- Dietary preferences (Vegetarian, Vegan, Keto, etc.)
- Mifflin-St Jeor TDEE calculation

### AI Meal Planning (Powered by Claude)
- Generate a personalized 7-day meal plan based on your goals
- Each day has Breakfast, Lunch, Dinner, and a Snack
- View detailed recipes with ingredients, step-by-step instructions, tips, and meal prep notes
- Tap each step to mark it done while cooking

### Shopping List
- Auto-generated from your weekly meal plan
- Organized by category (Produce, Protein, Dairy, Grains, Pantry, Frozen)
- Check off items as you shop
- Progress bar showing completion

## Tech Stack

- **Framework**: React Native + Expo (SDK 51)
- **Navigation**: Expo Router (file-based)
- **Nutrition Data**: [Open Food Facts](https://world.openfoodfacts.org/) (free, no API key needed)
- **AI**: Claude Sonnet 4.6 via `@anthropic-ai/sdk`
- **Storage**: AsyncStorage (local, private)
- **Barcode**: `expo-camera` with built-in barcode scanning

## Getting Started

### Prerequisites
- Node.js 18+
- Expo Go app on your iPhone (for development)

### Install

```bash
npm install
```

### Run

```bash
npx expo start
```

Scan the QR code with your iPhone's Camera app (or Expo Go).

### API Key Setup

1. Get an Anthropic API key at [console.anthropic.com](https://console.anthropic.com)
2. Open the app → tap the settings icon on the Today tab
3. Scroll to "AI Meal Planning" and paste your key
4. Tap "Save Goals"

Your API key is stored locally on your device only.

## Project Structure

```
app/
├── (tabs)/
│   ├── _layout.tsx       # Tab navigator
│   ├── index.tsx         # Today's diary + macro ring
│   ├── scan.tsx          # Barcode scanner + search
│   ├── mealplan.tsx      # 7-day AI meal plan
│   └── shopping.tsx      # Weekly shopping list
├── goals.tsx             # Fitness goals setup
├── product/[barcode].tsx # Product detail page
├── recipe/[id].tsx       # Recipe detail with steps
└── _layout.tsx           # Root layout + providers

src/
├── context/
│   └── AppContext.tsx     # Global state
├── services/
│   ├── nutritionApi.ts    # Open Food Facts API
│   ├── claudeApi.ts       # Claude AI meal plan generation
│   └── storage.ts         # AsyncStorage helpers
├── components/
│   ├── MacroCircle.tsx    # SVG calorie ring
│   └── MacroBar.tsx       # Macro progress bars
└── types/
    └── index.ts           # TypeScript types
```

## How It Works

1. **Scan a barcode** — fetches product from Open Food Facts API, shows full nutrition
2. **Log food** — pick meal type & servings, saves to AsyncStorage
3. **Set goals** — enters body info, auto-calculates daily calorie/macro targets
4. **Generate meal plan** — sends goals + recently scanned foods to Claude API, Claude returns a structured 7-day plan with full recipes
5. **Shopping list** — auto-built from all recipe ingredients, deduplicated and grouped by category
