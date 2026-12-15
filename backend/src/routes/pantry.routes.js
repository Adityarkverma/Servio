import { Router } from "express";
import {
  scanPantryImage,
  saveToPantry,
  addPantryItem,
  getPantryItems,
  updatePantryItem,
  deletePantryItem,
} from "../controllers/pantry.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

// All pantry endpoints require a valid logged-in user
router.use(requireAuth);

router.get("/", getPantryItems);
router.post("/", addPantryItem);
router.post("/bulk", saveToPantry);
router.post("/scan", scanPantryImage);
router.patch("/:id", updatePantryItem);
router.delete("/:id", deletePantryItem);

export default router;
