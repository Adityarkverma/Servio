const API_URL =
  typeof window !== "undefined"
    ? ""
    : process.env.NEXT_PUBLIC_API_URL || "https://servio-g4i9.onrender.com";

const recipeRequest = async (path = "", options = {}) => {
  const response = await fetch(`${API_URL}/api/recipes${path}`, {
    credentials: "include",
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "Recipe request failed");
  }

  return data;
};

// Get a recipe from the DB, or generate it with AI if it doesn't exist yet.
// Accepts FormData (with "recipeName") or a plain string.
export const getOrGenerateRecipe = (input) => {
  const recipeName =
    input instanceof FormData ? input.get("recipeName") : input;

  return recipeRequest("/get-or-generate", {
    method: "POST",
    body: JSON.stringify({ recipeName }),
  });
};

// Bookmark a recipe. Accepts FormData (with "recipeId") or a plain id string.
export const saveRecipeToCollection = (input) => {
  const recipeId = input instanceof FormData ? input.get("recipeId") : input;

  return recipeRequest(`/${encodeURIComponent(recipeId)}/save`, {
    method: "POST",
  });
};

// Remove a bookmark. Accepts FormData (with "recipeId") or a plain id string.
export const removeRecipeFromCollection = (input) => {
  const recipeId = input instanceof FormData ? input.get("recipeId") : input;

  return recipeRequest(`/${encodeURIComponent(recipeId)}/save`, {
    method: "DELETE",
  });
};

// Suggest recipes from the logged-in user's pantry items.
export const getRecipesByPantryIngredients = () =>
  recipeRequest("/pantry-suggestions", {
    method: "POST",
  });

// Get the logged-in user's saved recipes.
export const getSavedRecipes = () => recipeRequest("/saved");