import { sql } from "drizzle-orm";
import { db } from "../config/db.js";
import { recipes } from "../db/schema.js";

const MEALDB_BASE = "https://www.themealdb.com/api/json/v1/1";
const DUMMYJSON_RECIPES_URL = "https://dummyjson.com/recipes?limit=100";
const FORKIFY_BASE = "https://forkify-api.herokuapp.com/api/v2/recipes";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const ONE_WEEK_MS = 7 * ONE_DAY_MS;

// Simple in-memory TTL cache (replicates Next.js `revalidate` caching in Express)
const cache = new Map();

// Signature dish/keyword queries to surface uncommon veg & non-veg recipes from Forkify
const AREA_SEARCH_TERMS = {
  indian: [
    "indian",
    "curry",
    "masala",
    "tikka",
    "biryani",
    "dosa",
    "dal",
    "chana",
    "korma",
    "tandoori",
    "sambar",
    "chutney",
  ],
  italian: ["italian", "risotto", "lasagna", "pasta"],
  mexican: ["mexican", "taco", "enchilada", "quesadilla"],
  chinese: ["chinese", "dumpling", "szechuan", "noodle"],
  japanese: ["japanese", "ramen", "sushi", "teriyaki"],
  thai: ["thai", "pad thai", "curry"],
  french: ["french", "crepe", "ratatouille"],
  greek: ["greek", "moussaka", "souvlaki"],
  spanish: ["spanish", "paella", "tapas"],
  moroccan: ["moroccan", "tagine", "couscous"],
  turkish: ["turkish", "kebab", "baklava"],
  korean: ["korean", "kimchi", "bibimbap"],
  vietnamese: ["vietnamese", "pho", "banh mi"],
};

const CATEGORY_SEARCH_TERMS = {
  vegetarian: ["vegetarian", "lentil", "chickpea", "masala", "tofu"],
  vegan: ["vegan", "lentil", "chickpea", "quinoa"],
  chicken: ["chicken", "tikka", "curry"],
  beef: ["beef", "steak", "burger"],
  seafood: ["seafood", "salmon", "shrimp"],
  pasta: ["pasta", "spaghetti", "lasagna"],
  breakfast: ["breakfast", "pancake", "omelette", "toast"],
  dessert: ["dessert", "cake", "brownie", "pudding"],
  starter: ["appetizer", "salad", "soup", "chutney"],
  side: ["rice", "salad", "potato"],
  miscellaneous: ["curry", "bowl", "stir fry"],
};

const AREA_EXCLUDED_PATTERNS = {
  indian: [
    "african curried coconut soup",
    "slow cooker curried chicken with ginger and yogurt",
    "slowed cooker curried chicken with ginger and yogurt",
    "african",
    "thai",
    "jamaican",
    "caribbean",
    "japanese",
    "korean",
    "moroccan",
    "fruity curry chicken salad",
  ],
};

const isExcludedForArea = (areaKey, title = "") => {
  const patterns = AREA_EXCLUDED_PATTERNS[areaKey];
  if (!patterns) return false;
  const normalized = title.toLowerCase().replace(/[-_]+/g, " ").replace(/\s+/g, " ");
  return patterns.some((pattern) => normalized.includes(pattern));
};

const decodeHtmlEntities = (str = "") =>
  str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

const normalizeLabel = (value = "") =>
  value
    .trim()
    .replace(/-/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const toHttpsUrl = (url = "") =>
  typeof url === "string" ? url.replace(/^http:\/\//i, "https://") : "";

const fetchJsonCached = async (cacheKey, url, ttlMs) => {
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }

  const data = await response.json();
  cache.set(cacheKey, { data, expiresAt: Date.now() + ttlMs });
  return data;
};

const getDummyJsonMeals = async (type, label) => {
  try {
    const data = await fetchJsonCached(
      "dummyjson:all",
      DUMMYJSON_RECIPES_URL,
      ONE_WEEK_MS
    );
    const list = Array.isArray(data?.recipes) ? data.recipes : [];
    const target = label.trim().toLowerCase();

    const matched = list.filter((item) => {
      if (type === "area") {
        return item.cuisine?.toLowerCase() === target;
      }
      const mealTypes = (item.mealType || []).map((m) => m.toLowerCase());
      const tags = (item.tags || []).map((t) => t.toLowerCase());
      return mealTypes.includes(target) || tags.includes(target);
    });

    return matched.map((item) => ({
      idMeal: `dj-${item.id}`,
      strMeal: item.name,
      strMealThumb: toHttpsUrl(item.image),
    }));
  } catch (error) {
    console.error(`DummyJSON lookup failed for ${type} "${label}":`, error);
    return [];
  }
};

const getForkifyMeals = async (type, label) => {
  try {
    const key = label.trim().toLowerCase();
    const queries =
      type === "area"
        ? AREA_SEARCH_TERMS[key] || [key]
        : CATEGORY_SEARCH_TERMS[key] || [key];

    const responses = await Promise.all(
      queries.map((q) =>
        fetchJsonCached(
          `forkify:${q}`,
          `${FORKIFY_BASE}?search=${encodeURIComponent(q)}`,
          ONE_DAY_MS
        ).catch(() => ({ data: { recipes: [] } }))
      )
    );

    const meals = [];
    for (const res of responses) {
      const items = res?.data?.recipes;
      if (!Array.isArray(items)) continue;
      for (const item of items) {
        if (!item?.id || !item?.title) continue;
        const cleanTitle = decodeHtmlEntities(item.title.trim());
        if (type === "area" && isExcludedForArea(key, cleanTitle)) continue;
        meals.push({
          idMeal: `fk-${item.id}`,
          strMeal: cleanTitle,
          strMealThumb: toHttpsUrl(item.image_url),
        });
      }
    }
    return meals;
  } catch (error) {
    console.error(`Forkify lookup failed for ${type} "${label}":`, error);
    return [];
  }
};

const getDbMeals = async (type, label) => {
  try {
    const normalized = label.trim().toLowerCase();
    const column = type === "area" ? recipes.cuisine : recipes.category;
    const rows = await db
      .select({
        id: recipes.id,
        title: recipes.title,
        imageUrl: recipes.imageUrl,
      })
      .from(recipes)
      .where(sql`lower(${column}::text) = ${normalized}`);

    return rows.map((r) => ({
      idMeal: `db-${r.id}`,
      strMeal: r.title,
      strMealThumb: r.imageUrl || "",
    }));
  } catch (error) {
    console.error(`DB lookup failed for ${type} "${label}":`, error);
    return [];
  }
};

const mergeUniqueMeals = (...lists) => {
  const seenIds = new Set();
  const seenTitles = new Set();
  const merged = [];

  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const meal of list) {
      const titleKey = meal?.strMeal?.trim().toLowerCase();
      if (!meal?.idMeal || !titleKey) continue;
      if (seenIds.has(meal.idMeal) || seenTitles.has(titleKey)) continue;
      seenIds.add(meal.idMeal);
      seenTitles.add(titleKey);
      merged.push(meal);
    }
  }
  return merged;
};

/**
 * Fetches a MealDB endpoint with in-memory TTL caching.
 */
const fetchMealDb = async (path, ttlMs) => {
  const cached = cache.get(path);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const response = await fetch(`${MEALDB_BASE}${path}`);
  if (!response.ok) {
    throw new Error(`MealDB request failed (${response.status})`);
  }

  const data = await response.json();
  if (Array.isArray(data?.meals) && data.meals.length > 0) {
    cache.set(path, { data, expiresAt: Date.now() + ttlMs });
  }
  return data;
};

/**
 * GET /api/meals/recipe-of-the-day
 * Returns a random recipe cached for 24 hours.
 */
export const getRecipeOfTheDay = async (req, res) => {
  try {
    const data = await fetchMealDb("/random.php", ONE_DAY_MS);
    return res.status(200).json({
      success: true,
      recipe: data.meals?.[0] || null,
    });
  } catch (error) {
    console.error("Error fetching recipe of the day:", error);
    return res.status(502).json({
      success: false,
      message: error.message || "Failed to load recipe of the day",
    });
  }
};

/**
 * GET /api/meals/categories
 * Returns all meal categories cached for 1 week.
 */
export const getCategories = async (req, res) => {
  try {
    const data = await fetchMealDb("/list.php?c=list", ONE_WEEK_MS);
    return res.status(200).json({
      success: true,
      categories: data.meals || [],
    });
  } catch (error) {
    console.error("Error fetching categories:", error);
    return res.status(502).json({
      success: false,
      message: error.message || "Failed to load categories",
    });
  }
};

/**
 * GET /api/meals/areas
 * Returns all meal areas/cuisines cached for 1 week.
 */
export const getAreas = async (req, res) => {
  try {
    const data = await fetchMealDb("/list.php?a=list", ONE_WEEK_MS);
    return res.status(200).json({
      success: true,
      areas: data.meals || [],
    });
  } catch (error) {
    console.error("Error fetching areas:", error);
    return res.status(502).json({
      success: false,
      message: error.message || "Failed to load areas",
    });
  }
};

/**
 * GET /api/meals/category/:category
 * Returns meals filtered by category cached for 24 hours.
 */
export const getMealsByCategory = async (req, res) => {
  try {
    const category = normalizeLabel(req.params.category || "");
    if (!category) {
      return res.status(400).json({
        success: false,
        message: "Category parameter is required",
      });
    }

    const [mealdbRes, dummyMeals, forkifyMeals, dbMeals] = await Promise.all([
      fetchMealDb(`/filter.php?c=${encodeURIComponent(category)}`, ONE_DAY_MS).catch(
        () => ({ meals: [] })
      ),
      getDummyJsonMeals("category", category),
      getForkifyMeals("category", category),
      getDbMeals("category", category),
    ]);

    const meals = mergeUniqueMeals(
      mealdbRes?.meals,
      dummyMeals,
      forkifyMeals,
      dbMeals
    );

    return res.status(200).json({
      success: true,
      meals,
      category,
    });
  } catch (error) {
    console.error("Error fetching meals by category:", error);
    return res.status(502).json({
      success: false,
      message: error.message || "Failed to load meals by category",
    });
  }
};

/**
 * GET /api/meals/area/:area
 * Returns meals filtered by area/cuisine cached for 24 hours.
 * TheMealDB v1 stores some cuisines under `strArea` (e.g. "Italian") and others
 * under `strCountry` (e.g. "India", "United States", "Saudi Arabia"), so we
 * query both and merge unique meals by `idMeal`.
 */
export const getMealsByArea = async (req, res) => {
  try {
    const area = normalizeLabel(req.params.area || "");
    if (!area) {
      return res.status(400).json({
        success: false,
        message: "Area parameter is required",
      });
    }

    const areasData = await fetchMealDb("/list.php?a=list", ONE_WEEK_MS).catch(
      () => ({ meals: [] })
    );
    const areaList = Array.isArray(areasData?.meals) ? areasData.meals : [];
    const matchedArea = areaList.find(
      (item) =>
        item.strArea?.toLowerCase() === area.toLowerCase() ||
        item.strCountry?.toLowerCase() === area.toLowerCase()
    );

    const queryValues = [
      ...new Set(
        [matchedArea?.strArea || area, matchedArea?.strCountry].filter(Boolean)
      ),
    ];

    const displayArea = matchedArea?.strArea || area;

    const [responses, dummyMeals, forkifyMeals, dbMeals] = await Promise.all([
      Promise.all(
        queryValues.map((val) =>
          fetchMealDb(
            `/filter.php?a=${encodeURIComponent(val)}`,
            ONE_DAY_MS
          ).catch(() => ({ meals: [] }))
        )
      ),
      getDummyJsonMeals("area", displayArea),
      getForkifyMeals("area", displayArea),
      getDbMeals("area", displayArea),
    ]);

    const meals = mergeUniqueMeals(
      ...responses.map((r) => r?.meals),
      dummyMeals,
      forkifyMeals,
      dbMeals
    ).filter((meal) => !isExcludedForArea(displayArea.toLowerCase(), meal.strMeal));

    return res.status(200).json({
      success: true,
      meals,
      area: matchedArea?.strArea || area,
    });
  } catch (error) {
    console.error("Error fetching meals by area:", error);
    return res.status(502).json({
      success: false,
      message: error.message || "Failed to load meals by area",
    });
  }
};
