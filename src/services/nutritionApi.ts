export interface NutritionInfo {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
  servingSize: string;
  servingUnit: string;
}

export interface Product {
  barcode: string;
  name: string;
  brand: string;
  imageUrl: string;
  nutrition: NutritionInfo;
  ingredients: string;
  categories: string;
}

const OPEN_FOOD_FACTS_URL = 'https://world.openfoodfacts.org/api/v2/product';

export async function fetchProductByBarcode(barcode: string): Promise<Product | null> {
  try {
    const res = await fetch(`${OPEN_FOOD_FACTS_URL}/${barcode}.json`);
    const data = await res.json();

    if (data.status !== 1 || !data.product) return null;

    const p = data.product;
    const n = p.nutriments || {};

    return {
      barcode,
      name: p.product_name || p.product_name_en || 'Unknown Product',
      brand: p.brands || '',
      imageUrl: p.image_front_url || p.image_url || '',
      ingredients: p.ingredients_text || '',
      categories: p.categories || '',
      nutrition: {
        calories: Math.round(n['energy-kcal_100g'] || n['energy-kcal'] || 0),
        protein: Math.round((n.proteins_100g || 0) * 10) / 10,
        carbs: Math.round((n.carbohydrates_100g || 0) * 10) / 10,
        fat: Math.round((n.fat_100g || 0) * 10) / 10,
        fiber: Math.round((n.fiber_100g || 0) * 10) / 10,
        sugar: Math.round((n.sugars_100g || 0) * 10) / 10,
        sodium: Math.round((n.sodium_100g || 0) * 1000) / 10,
        servingSize: p.serving_size || '100',
        servingUnit: 'g',
      },
    };
  } catch (e) {
    console.error('fetchProductByBarcode error:', e);
    return null;
  }
}

export async function searchProducts(query: string): Promise<Product[]> {
  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&page_size=20`
    );
    const data = await res.json();

    if (!data.products) return [];

    return data.products
      .filter((p: any) => p.product_name && p.nutriments)
      .slice(0, 15)
      .map((p: any) => {
        const n = p.nutriments || {};
        return {
          barcode: p.code || '',
          name: p.product_name || 'Unknown',
          brand: p.brands || '',
          imageUrl: p.image_front_url || '',
          ingredients: p.ingredients_text || '',
          categories: p.categories || '',
          nutrition: {
            calories: Math.round(n['energy-kcal_100g'] || 0),
            protein: Math.round((n.proteins_100g || 0) * 10) / 10,
            carbs: Math.round((n.carbohydrates_100g || 0) * 10) / 10,
            fat: Math.round((n.fat_100g || 0) * 10) / 10,
            fiber: Math.round((n.fiber_100g || 0) * 10) / 10,
            sugar: Math.round((n.sugars_100g || 0) * 10) / 10,
            sodium: Math.round((n.sodium_100g || 0) * 1000) / 10,
            servingSize: p.serving_size || '100',
            servingUnit: 'g',
          },
        };
      });
  } catch (e) {
    console.error('searchProducts error:', e);
    return [];
  }
}
