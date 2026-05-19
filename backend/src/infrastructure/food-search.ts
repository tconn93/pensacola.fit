/**
 * Open Food Facts API integration (free, no API key required).
 * Uses OFF API v3 for food search and barcode lookup.
 *
 * API docs: https://openfoodfacts.github.io/openfoodfacts-server/api/
 */
import pino from 'pino';

const logger = pino({ level: process.env.LOG_LEVEL || 'info', name: 'food-search' });

const OFF_BASE = 'https://world.openfoodfacts.org/api/v3';

export interface FoodResult {
  /** Open Food Facts product code (barcode) */
  barcode: string;
  /** Product name */
  foodName: string;
  /** Brand name */
  brandName?: string;
  /** Serving quantity (e.g., 100) */
  servingQty?: number;
  /** Serving unit (e.g., "g", "ml") */
  servingUnit?: string;
  /** Calories per serving */
  calories?: number;
  /** Macronutrient breakdown per serving in grams */
  macros?: {
    proteinG: number;
    carbsG: number;
    fatG: number;
    fiberG?: number;
    sugarG?: number;
  };
  /** Thumbnail image URL */
  imageUrl?: string;
  /** Raw source for attribution */
  source: 'open_food_facts';
  /** Micronutrients per serving (when available from OFF) */
  micronutrients?: {
    fiberG?: number;
    sugarG?: number;
    saturatedFatG?: number;
    cholesterolMg?: number;
    sodiumMg?: number;
    vitaminA_IU?: number;
    vitaminC_mg?: number;
    vitaminD_IU?: number;
    calcium_mg?: number;
    iron_mg?: number;
    potassium_mg?: number;
  };
}

export interface FoodSearchResponse {
  items: FoodResult[];
  totalHits: number;
  page: number;
  pageCount: number;
}

interface OFFProduct {
  code: string;
  product_name?: string;
  brands?: string;
  serving_quantity?: string;
  serving_size?: string;
  nutriments?: {
    'energy-kcal_100g'?: number;
    'energy-kcal_serving'?: number;
    proteins_100g?: number;
    proteins_serving?: number;
    carbohydrates_100g?: number;
    carbohydrates_serving?: number;
    fat_100g?: number;
    fat_serving?: number;
    fiber_100g?: number;
    fiber_serving?: number;
    sugars_100g?: number;
    sugars_serving?: number;
    [key: string]: number | undefined;
  };
  image_url?: string;
  selected_images?: {
    front?: {
      display?: { [key: string]: string };
      small?: { [key: string]: string };
      thumb?: { [key: string]: string };
    };
  };
}

interface OFFSearchResponse {
  products: OFFProduct[];
  count: number;
  page: number;
  page_count: number;
}

interface OFFProductResponse {
  product?: OFFProduct;
  status?: number;
  status_verbose?: string;
}

/**
 * Normalize a serving quantity from the API response.
 * The serving_quantity field is often a string like "100" or "100g".
 */
function parseServingQty(quantity?: string): number | undefined {
  if (!quantity) return undefined;
  const num = parseFloat(quantity);
  return Number.isFinite(num) ? num : undefined;
}

/**
 * Extract the best available image URL from an OFF product.
 */
function extractImageUrl(product: OFFProduct): string | undefined {
  if (product.selected_images?.front?.display) {
    const langs = Object.keys(product.selected_images.front.display);
    if (langs.length > 0) return product.selected_images.front.display[langs[0]];
  }
  if (product.selected_images?.front?.thumb) {
    const langs = Object.keys(product.selected_images.front.thumb);
    if (langs.length > 0) return product.selected_images.front.thumb[langs[0]];
  }
  return product.image_url || undefined;
}

/**
 * Determine serving unit from OFF product data.
 */
function determineServingUnit(product: OFFProduct): string | undefined {
  // Extract unit from serving_size string (e.g., "100g" -> "g", "250ml" -> "ml")
  if (product.serving_size) {
    const match = product.serving_size.match(/([a-z]+)$/i);
    if (match) return match[1].toLowerCase();
  }
  // Default based on product category
  return undefined;
}

/**
 * Map an Open Food Facts product to our FoodResult format.
 * Uses per-serving nutrition when available, falls back to per-100g.
 */
function mapProduct(product: OFFProduct): FoodResult {
  const servingQty = parseServingQty(product.serving_quantity) || 100;

  // OFF stores nutriments both per 100g and per serving
  const nutriments = product.nutriments || {};

  const calories = nutriments['energy-kcal_serving'] ?? nutriments['energy-kcal_100g'];
  const protein = nutriments['proteins_serving'] ?? nutriments['proteins_100g'];
  const carbs = nutriments['carbohydrates_serving'] ?? nutriments['carbohydrates_100g'];
  const fat = nutriments['fat_serving'] ?? nutriments['fat_100g'];
  const fiber = nutriments['fiber_serving'] ?? nutriments['fiber_100g'];
  const sugar = nutriments['sugars_serving'] ?? nutriments['sugars_100g'];

  const result: FoodResult = {
    barcode: product.code,
    foodName: product.product_name || 'Unknown Product',
    brandName: product.brands || undefined,
    servingQty,
    servingUnit: determineServingUnit(product),
    calories: calories != null ? Math.round(calories * 10) / 10 : undefined,
    source: 'open_food_facts',
  };

  // Only include macros if we have meaningful data
  const hasMacros = protein != null || carbs != null || fat != null;
  if (hasMacros) {
    result.macros = {
      proteinG: protein != null ? Math.round(protein * 10) / 10 : 0,
      carbsG: carbs != null ? Math.round(carbs * 10) / 10 : 0,
      fatG: fat != null ? Math.round(fat * 10) / 10 : 0,
      fiberG: fiber != null ? Math.round(fiber * 10) / 10 : undefined,
      sugarG: sugar != null ? Math.round(sugar * 10) / 10 : undefined,
    };
  }

  // Extract micronutrients when available from OFF
  const saturatedFat = nutriments['saturated-fat_serving'] ?? nutriments['saturated-fat_100g'];
  const sodium = nutriments['sodium_serving'] ?? nutriments['sodium_100g'];
  const cholesterol = nutriments['cholesterol_serving'] ?? nutriments['cholesterol_100g'];
  const vitaminA = nutriments['vitamin-a_serving'] ?? nutriments['vitamin-a_100g'];
  const vitaminC = nutriments['vitamin-c_serving'] ?? nutriments['vitamin-c_100g'];
  const vitaminD = nutriments['vitamin-d_serving'] ?? nutriments['vitamin-d_100g'];
  const calcium = nutriments['calcium_serving'] ?? nutriments['calcium_100g'];
  const iron = nutriments['iron_serving'] ?? nutriments['iron_100g'];
  const potassium = nutriments['potassium_serving'] ?? nutriments['potassium_100g'];

  const hasMicros = saturatedFat != null || sodium != null || cholesterol != null || fiber != null || sugar != null
    || vitaminA != null || vitaminC != null || vitaminD != null || calcium != null || iron != null || potassium != null;

  if (hasMicros) {
    result.micronutrients = {
      fiberG: fiber != null ? Math.round(fiber * 10) / 10 : undefined,
      sugarG: sugar != null ? Math.round(sugar * 10) / 10 : undefined,
      saturatedFatG: saturatedFat != null ? Math.round(saturatedFat * 10) / 10 : undefined,
      cholesterolMg: cholesterol != null ? Math.round(cholesterol * 10) / 10 : undefined,
      sodiumMg: sodium != null ? Math.round(sodium * 1000 * 10) / 10 : undefined, // OFF stores sodium in grams, convert to mg
      vitaminA_IU: vitaminA != null ? Math.round(vitaminA * 10) / 10 : undefined,
      vitaminC_mg: vitaminC != null ? Math.round(vitaminC * 10) / 10 : undefined,
      vitaminD_IU: vitaminD != null ? Math.round(vitaminD * 10) / 10 : undefined,
      calcium_mg: calcium != null ? Math.round(calcium * 10) / 10 : undefined,
      iron_mg: iron != null ? Math.round(iron * 10) / 10 : undefined,
      potassium_mg: potassium != null ? Math.round(potassium * 10) / 10 : undefined,
    };
  }

  const imageUrl = extractImageUrl(product);
  if (imageUrl) result.imageUrl = imageUrl;

  return result;
}

/**
 * Search foods by name query using the Open Food Facts API.
 *
 * @param query - Search query string (e.g., "chicken breast")
 * @param page - Page number for paginated results (1-based, default 1)
 * @returns Paginated food search results
 */
export async function searchFoods(
  query: string,
  page: number = 1,
): Promise<FoodSearchResponse> {
  const params = new URLSearchParams({
    search_terms: query,
    page: String(page),
    page_size: '20',
    sort_by: 'popularity',
    fields: 'code,product_name,brands,serving_quantity,serving_size,nutriments,image_url,selected_images',
  });

  const url = `${OFF_BASE}/search?${params.toString()}`;
  logger.debug({ url }, 'Searching Open Food Facts');

  const response = await fetch(url, {
    headers: {
      'User-Agent': 'PensacolaFit/1.0 (https://pensacola.fit; food-search)',
      'Accept': 'application/json',
    },
  });

  if (!response.ok) {
    logger.error({ status: response.status, url }, 'Open Food Facts search failed');
    throw new Error(`Food search API returned ${response.status}`);
  }

  const data = (await response.json()) as OFFSearchResponse;

  return {
    items: data.products.map(mapProduct).filter((p) => p.foodName !== 'Unknown Product'),
    totalHits: data.count,
    page: data.page,
    pageCount: data.page_count,
  };
}

/**
 * Look up a food product by barcode (EAN/UPC) using the Open Food Facts API.
 *
 * @param barcode - Barcode string (e.g., "3017620422003")
 * @returns FoodResult or null if not found
 */
export async function getFoodByBarcode(barcode: string): Promise<FoodResult | null> {
  const url = `${OFF_BASE}/product/${encodeURIComponent(barcode)}`;
  logger.debug({ url, barcode }, 'Looking up barcode');

  const response = await fetch(url, {
    headers: {
      'User-Agent': 'PensacolaFit/1.0 (https://pensacola.fit; food-search)',
      'Accept': 'application/json',
    },
  });

  if (!response.ok) {
    logger.error({ status: response.status, barcode }, 'Barcode lookup failed');
    throw new Error(`Barcode lookup API returned ${response.status}`);
  }

  const data = (await response.json()) as OFFProductResponse;

  if (!data.product || data.status === 0) {
    return null;
  }

  return mapProduct(data.product);
}
