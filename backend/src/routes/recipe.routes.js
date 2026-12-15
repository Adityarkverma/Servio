import { Router } from "express";
import {
  getOrGenerateRecipe,
  saveRecipeToCollection,
  removeRecipeFromCollection,
  getRecipesByPantryIngredients,
  getSavedRecipes,
} from "../controllers/recipe.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

// All recipe endpoints require a valid logged-in user
router.use(requireAuth);

// Static paths first, so "/saved" is never treated as an ":id"
router.get("/saved", getSavedRecipes);
router.post("/get-or-generate", getOrGenerateRecipe);
router.post("/pantry-suggestions", getRecipesByPantryIngredients);

router.post("/:id/save", saveRecipeToCollection);
router.delete("/:id/save", removeRecipeFromCollection);

export default router;