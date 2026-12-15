import { Router } from "express";
import {
  getRecipeOfTheDay,
  getCategories,
  getAreas,
  getMealsByCategory,
  getMealsByArea,
} from "../controllers/mealdb.controller.js";

const router = Router();

router.get("/recipe-of-the-day", getRecipeOfTheDay);
router.get("/categories", getCategories);
router.get("/areas", getAreas);
router.get("/category/:category", getMealsByCategory);
router.get("/area/:area", getMealsByArea);

export default router;
