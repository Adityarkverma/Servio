import "dotenv/config";
import { and, desc, eq, sql } from "drizzle-orm";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { db } from "../config/db.js";
import { pantryItems, recipes, savedRecipes } from "../db/schema.js";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const UNSPLASH_ACCESS_KEY = process.env.UNSPLASH_ACCESS_KEY;

const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

// Helper function to normalize recipe title
function normalizeTitle(title) {
  return title
    .trim()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

// Helper function to fetch image from Unsplash
async function fetchRecipeImage(recipeName) {
  try {
    if (!UNSPLASH_ACCESS_KEY) {
      console.warn("⚠️ UNSPLASH_ACCESS_KEY not set, skipping image fetch");
      return "";
    }

    const searchQuery = `${recipeName}`;
    const response = await fetch(
      `https://api.unsplash.com/search/photos?query=${encodeURIComponent(
        searchQuery
      )}&per_page=1&orientation=landscape`,
      {
        headers: {
          Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}`,
        },
      }
    );

    if (!response.ok) {
      console.error("❌ Unsplash API error:", response.statusText);
      return "";
    }

    const data = await response.json();

    if (data.results && data.results.length > 0) {
      const photo = data.results[0];
      console.log("✅ Found Unsplash image:", photo.urls.regular);
      return photo.urls.regular;
    }

    console.log("ℹ️ No Unsplash image found for:", recipeName);
    return "";
  } catch (error) {
    console.error("❌ Error fetching Unsplash image:", error);
    return "";
  }
}

// Guards against invalid ids reaching Postgres (uuid columns)
const isUuid = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

/**
 * POST /api/recipes/get-or-generate
 * Body: { recipeName }
 * Get recipe from DB or generate it with Gemini and store it.
 */
export const getOrGenerateRecipe = async (req, res) => {
  try {
    const user = req.user;

    const recipeName = req.body?.recipeName;
    if (!recipeName || typeof recipeName !== "string" || !recipeName.trim()) {
      return res.status(400).json({
        success: false,
        message: "Recipe name is required",
      });
    }

    // Normalize the title (e.g., "apple cake" → "Apple Cake")
    const normalizedTitle = normalizeTitle(recipeName);
    console.log("🔍 Searching for recipe:", normalizedTitle);

    // Step 1: Check if recipe already exists in DB (case-insensitive search)
    const [existingRecipe] = await db
      .select()
      .from(recipes)
      .where(sql`lower(${recipes.title}) = ${normalizedTitle.toLowerCase()}`)
      .limit(1);

    if (existingRecipe) {
      console.log("✅ Recipe found in database:", existingRecipe.id);

      // Check if user has saved this recipe
      const [savedRecipe] = await db
        .select()
        .from(savedRecipes)
        .where(
          and(
            eq(savedRecipes.user, user.id),
            eq(savedRecipes.recipe, existingRecipe.id)
          )
        )
        .limit(1);

      return res.status(200).json({
        success: true,
        recipe: existingRecipe,
        recipeId: existingRecipe.id,
        isSaved: Boolean(savedRecipe),
        fromDatabase: true,
        message: "Recipe loaded from database",
      });
    }

    // Step 2: Recipe doesn't exist, generate with Gemini
    console.log("🤖 Recipe not found, generating with Gemini...");

    const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });

    const prompt = `
You are a professional chef and recipe expert. Generate a detailed recipe for: "${normalizedTitle}"

CRITICAL: The "title" field MUST be EXACTLY: "${normalizedTitle}" (no changes, no additions like "Classic" or "Easy")

Return ONLY a valid JSON object with this exact structure (no markdown, no explanations):
{
  "title": "${normalizedTitle}",
  "description": "Brief 2-3 sentence description of the dish",
  "category": "Must be ONE of these EXACT values: breakfast, lunch, dinner, snack, dessert",
  "cuisine": "Must be ONE of these EXACT values: italian, chinese, mexican, indian, american, thai, japanese, mediterranean, french, korean, vietnamese, spanish, greek, turkish, moroccan, brazilian, caribbean, middle eastern, british, german, portuguese, other",
  "prepTime": "Time in minutes (number only)",
  "cookTime": "Time in minutes (number only)",
  "servings": "Number of servings (number only)",
  "ingredients": [
    {
      "item": "ingredient name",
      "amount": "quantity with unit",
      "category": "Protein|Vegetable|Spice|Dairy|Grain|Other"
    }
  ],
  "instructions": [
    {
      "step": 1,
      "title": "Brief step title",
      "instruction": "Detailed step instruction",
      "tip": "Optional cooking tip for this step"
    }
  ],
  "nutrition": {
    "calories": "calories per serving",
    "protein": "grams",
    "carbs": "grams",
    "fat": "grams"
  },
  "tips": [
    "General cooking tip 1",
    "General cooking tip 2",
    "General cooking tip 3"
  ],
  "substitutions": [
    {
      "original": "ingredient name",
      "alternatives": ["substitute 1", "substitute 2"]
    }
  ]
}

IMPORTANT RULES FOR CATEGORY:
- Breakfast items (pancakes, eggs, cereal, etc.) → "breakfast"
- Main meals for midday (sandwiches, salads, pasta, etc.) → "lunch"
- Main meals for evening (heavier dishes, roasts, etc.) → "dinner"
- Light items between meals (chips, crackers, fruit, etc.) → "snack"
- Sweet treats (cakes, cookies, ice cream, etc.) → "dessert"

IMPORTANT RULES FOR CUISINE:
- Use lowercase only
- Pick the closest match from the allowed values
- If uncertain, use "other"

Guidelines:
- Make ingredients realistic and commonly available
- Instructions should be clear and beginner-friendly
- Include 6-10 detailed steps
- Provide practical cooking tips
- Estimate realistic cooking times
- Keep total instructions under 12 steps
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Parse JSON response
    let recipeData;
    try {
      const cleanText = text
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();
      recipeData = JSON.parse(cleanText);
    } catch (parseError) {
      console.error("Failed to parse Gemini response:", text);
      return res.status(502).json({
        success: false,
        message: "Failed to generate recipe. Please try again.",
      });
    }

    // FORCE the title to be our normalized version
    recipeData.title = normalizedTitle;

    // Validate and sanitize category
    const validCategories = [
      "breakfast",
      "lunch",
      "dinner",
      "snack",
      "dessert",
    ];
    const category = validCategories.includes(
      recipeData.category?.toLowerCase()
    )
      ? recipeData.category.toLowerCase()
      : "dinner";

    // Validate and sanitize cuisine
    const validCuisines = [
      "italian",
      "chinese",
      "mexican",
      "indian",
      "american",
      "thai",
      "japanese",
      "mediterranean",
      "french",
      "korean",
      "vietnamese",
      "spanish",
      "greek",
      "turkish",
      "moroccan",
      "brazilian",
      "caribbean",
      "middle eastern",
      "british",
      "german",
      "portuguese",
      "other",
    ];
    const normalizedCuisine = recipeData.cuisine
      ?.toLowerCase()
      .replace("middle-eastern", "middle eastern");
    const cuisine = validCuisines.includes(normalizedCuisine)
      ? normalizedCuisine
      : "other";

    // Step 3: Fetch image from Unsplash
    console.log("🖼️ Fetching image from Unsplash...");
    const imageUrl = await fetchRecipeImage(normalizedTitle);

    // Step 4: Save generated recipe to database
    console.log(
      "📤 Saving new recipe to database with title:",
      normalizedTitle
    );

    const prepTime = Number(recipeData.prepTime);
    const cookTime = Number(recipeData.cookTime);
    const servings = Number(recipeData.servings);

    const [createdRecipe] = await db
      .insert(recipes)
      .values({
        title: normalizedTitle,
        description: recipeData.description,
        cuisine,
        category,
        ingredients: recipeData.ingredients,
        instructions: recipeData.instructions,
        prepTime: Number.isNaN(prepTime) ? null : prepTime,
        cookTime: Number.isNaN(cookTime) ? null : cookTime,
        servings: Number.isNaN(servings) ? null : servings,
        nutrition: recipeData.nutrition,
        tips: recipeData.tips,
        substitutions: recipeData.substitutions,
        imageUrl: imageUrl || "",
        isPublic: true,
        author: user.id,
      })
      .returning();

    console.log("✅ Recipe saved to database:", createdRecipe.id);

    return res.status(201).json({
      success: true,
      recipe: {
        ...recipeData,
        title: normalizedTitle,
        category,
        cuisine,
        imageUrl: imageUrl || "",
      },
      recipeId: createdRecipe.id,
      isSaved: false,
      fromDatabase: false,
      message: "Recipe generated and saved successfully!",
    });
  } catch (error) {
    console.error("❌ Error in getOrGenerateRecipe:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to load recipe",
    });
  }
};

/**
 * POST /api/recipes/:id/save
 * Save recipe to user's collection (bookmark).
 */
export const saveRecipeToCollection = async (req, res) => {
  try {
    const user = req.user;

    const recipeId = req.params.id;
    if (!isUuid(recipeId)) {
      return res.status(400).json({
        success: false,
        message: "Recipe ID is required",
      });
    }

    // Ensure the recipe exists before bookmarking
    const [recipeExists] = await db
      .select({ id: recipes.id })
      .from(recipes)
      .where(eq(recipes.id, recipeId))
      .limit(1);

    if (!recipeExists) {
      return res.status(404).json({
        success: false,
        message: "Recipe not found",
      });
    }

    // Check if already saved
    const [existing] = await db
      .select()
      .from(savedRecipes)
      .where(
        and(eq(savedRecipes.user, user.id), eq(savedRecipes.recipe, recipeId))
      )
      .limit(1);

    if (existing) {
      return res.status(200).json({
        success: true,
        alreadySaved: true,
        message: "Recipe is already in your collection",
      });
    }

    // Create saved recipe relation
    const [savedRecipe] = await db
      .insert(savedRecipes)
      .values({
        user: user.id,
        recipe: recipeId,
        savedAt: new Date(),
      })
      .returning();

    console.log("✅ Recipe saved to user collection:", savedRecipe.id);

    return res.status(201).json({
      success: true,
      alreadySaved: false,
      savedRecipe,
      message: "Recipe saved to your collection!",
    });
  } catch (error) {
    console.error("❌ Error saving recipe to collection:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to save recipe",
    });
  }
};

/**
 * DELETE /api/recipes/:id/save
 * Remove recipe from user's collection (unbookmark).
 */
export const removeRecipeFromCollection = async (req, res) => {
  try {
    const user = req.user;

    const recipeId = req.params.id;
    if (!isUuid(recipeId)) {
      return res.status(400).json({
        success: false,
        message: "Recipe ID is required",
      });
    }

    // Ensure the recipe exists before bookmarking
    const [recipeExists] = await db
      .select({ id: recipes.id })
      .from(recipes)
      .where(eq(recipes.id, recipeId))
      .limit(1);

    if (!recipeExists) {
      return res.status(404).json({
        success: false,
        message: "Recipe not found",
      });
    }

    // Find saved recipe relation
    const [savedRecipe] = await db
      .select()
      .from(savedRecipes)
      .where(
        and(eq(savedRecipes.user, user.id), eq(savedRecipes.recipe, recipeId))
      )
      .limit(1);

    if (!savedRecipe) {
      return res.status(200).json({
        success: true,
        message: "Recipe was not in your collection",
      });
    }

    // Delete saved recipe relation
    await db.delete(savedRecipes).where(eq(savedRecipes.id, savedRecipe.id));

    console.log("✅ Recipe removed from user collection");

    return res.status(200).json({
      success: true,
      message: "Recipe removed from your collection",
    });
  } catch (error) {
    console.error("❌ Error removing recipe from collection:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to remove recipe",
    });
  }
};

/**
 * POST /api/recipes/pantry-suggestions
 * Get recipes based on pantry ingredients.
 */
export const getRecipesByPantryIngredients = async (req, res) => {
  try {
    const user = req.user;

    // Get user's pantry items
    const pantryData = await db
      .select()
      .from(pantryItems)
      .where(eq(pantryItems.owner, user.id));

    if (!pantryData || pantryData.length === 0) {
      return res.status(200).json({
        success: false,
        message: "Your pantry is empty. Add ingredients first!",
      });
    }

    const ingredients = pantryData.map((item) => item.name).join(", ");

    console.log("🥘 Finding recipes for ingredients:", ingredients);

    const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });

    const prompt = `
You are a professional chef. Given these available ingredients: ${ingredients}

Suggest 5 recipes that can be made primarily with these ingredients. It's okay if the recipes need 1-2 common pantry staples (salt, pepper, oil, etc.) that aren't listed.

Return ONLY a valid JSON array (no markdown, no explanations):
[
  {
    "title": "Recipe name",
    "description": "Brief 1-2 sentence description",
    "matchPercentage": 85,
    "missingIngredients": ["ingredient1", "ingredient2"],
    "category": "breakfast|lunch|dinner|snack|dessert",
    "cuisine": "italian|chinese|mexican|etc",
    "prepTime": 20,
    "cookTime": 30,
    "servings": 4
  }
]

Rules:
- matchPercentage should be 70-100% (how many listed ingredients are used)
- missingIngredients should be common items or optional additions
- Sort by matchPercentage descending
- Make recipes realistic and delicious
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    let recipeSuggestions;
    try {
      const cleanText = text
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();
      recipeSuggestions = JSON.parse(cleanText);
    } catch (parseError) {
      console.error("Failed to parse Gemini response:", text);
      return res.status(502).json({
        success: false,
        message: "Failed to generate recipe suggestions. Please try again.",
      });
    }

    return res.status(200).json({
      success: true,
      recipes: recipeSuggestions,
      ingredientsUsed: ingredients,
      message: `Found ${recipeSuggestions.length} recipes you can make!`,
    });
  } catch (error) {
    console.error("❌ Error in getRecipesByPantryIngredients:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to get recipe suggestions",
    });
  }
};

/**
 * GET /api/recipes/saved
 * Get user's saved recipes.
 */
export const getSavedRecipes = async (req, res) => {
  try {
    const user = req.user;

    // Fetch saved recipes with recipe data
    const rows = await db
      .select({ recipe: recipes })
      .from(savedRecipes)
      .innerJoin(recipes, eq(savedRecipes.recipe, recipes.id))
      .where(eq(savedRecipes.user, user.id))
      .orderBy(desc(savedRecipes.savedAt));

    // Extract recipes from saved-recipes relations
    const list = rows.map((row) => row.recipe).filter(Boolean);

    return res.status(200).json({
      success: true,
      recipes: list,
      count: list.length,
    });
  } catch (error) {
    console.error("Error fetching saved recipes:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to load saved recipes",
    });
  }
};