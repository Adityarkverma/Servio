import "dotenv/config";
import { and, desc, eq } from "drizzle-orm";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { db } from "../config/db.js";
import { pantryItems } from "../db/schema.js";

const getGeminiModel = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing in backend/.env");
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({ model: "gemini-3.5-flash-lite" });
};

/**
 * Extracts raw base64 data and mimeType from either a data URL
 * ("data:image/jpeg;base64,...") or separate fields.
 */
const parseImagePayload = (body = {}) => {
  if (typeof body.image === "string" && body.image.startsWith("data:")) {
    const match = body.image.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) return null;
    return { mimeType: match[1], data: match[2] };
  }

  if (typeof body.imageBase64 === "string" && body.imageBase64.trim()) {
    return {
      mimeType: body.mimeType || "image/jpeg",
      data: body.imageBase64.trim(),
    };
  }

  return null;
};

/**
 * POST /api/pantry/scan
 * Scan a pantry/fridge photo using Gemini Vision and return detected ingredients.
 */
export const scanPantryImage = async (req, res) => {
  try {
    const imagePayload = parseImagePayload(req.body);
    if (!imagePayload) {
      return res.status(400).json({
        success: false,
        message: "A base64 image or data URL is required",
      });
    }

    const model = getGeminiModel();

    const prompt = `
You are a professional chef and ingredient recognition expert. Analyze this image of a pantry/fridge and identify all visible food ingredients.

Return ONLY a valid JSON array with this exact structure (no markdown, no explanations):
[
  {
    "name": "ingredient name",
    "quantity": "estimated quantity with unit",
    "confidence": 0.95
  }
]

Rules:
- Only identify food ingredients (not containers, utensils, or packaging)
- Be specific (e.g., "Cheddar Cheese" not just "Cheese")
- Estimate realistic quantities (e.g., "3 eggs", "1 cup milk", "2 tomatoes")
- Confidence should be 0.7-1.0 (omit items below 0.7)
- Maximum 20 items
- Common pantry staples are acceptable (salt, pepper, oil)
`;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          mimeType: imagePayload.mimeType,
          data: imagePayload.data,
        },
      },
    ]);

    const text = result.response.text();

    let ingredients;
    try {
      const cleanText = text
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();
      ingredients = JSON.parse(cleanText);
    } catch {
      console.error("Failed to parse Gemini response:", text);
      return res.status(502).json({
        success: false,
        message: "Failed to parse ingredients from AI response. Please try again.",
      });
    }

    if (!Array.isArray(ingredients) || ingredients.length === 0) {
      return res.status(422).json({
        success: false,
        message: "No ingredients detected in the image. Please try a clearer photo.",
      });
    }

    const limited = ingredients.slice(0, 20);
    return res.status(200).json({
      success: true,
      ingredients: limited,
      message: `Found ${limited.length} ingredients!`,
    });
  } catch (error) {
    console.error("Error scanning pantry:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to scan image",
    });
  }
};

/**
 * POST /api/pantry/bulk
 * Save multiple scanned ingredients to the user's pantry in one batch insert.
 */
export const saveToPantry = async (req, res) => {
  try {
    const { ingredients } = req.body;

    if (!Array.isArray(ingredients) || ingredients.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Ingredients array is required",
      });
    }

    const rows = ingredients
      .filter((item) => typeof item?.name === "string" && item.name.trim())
      .map((item) => ({
        name: item.name.trim(),
        quantity: typeof item.quantity === "string" ? item.quantity.trim() : "",
        imageUrl: typeof item.imageUrl === "string" ? item.imageUrl.trim() : "",
        owner: req.user.id,
      }));

    if (rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid ingredients to save",
      });
    }

    const savedItems = await db
      .insert(pantryItems)
      .values(rows)
      .returning();

    return res.status(201).json({
      success: true,
      savedItems,
      message: `Saved ${savedItems.length} items to your pantry!`,
    });
  } catch (error) {
    console.error("Error saving to pantry:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to save items",
    });
  }
};

/**
 * POST /api/pantry
 * Add a single pantry item manually.
 */
export const addPantryItem = async (req, res) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const quantity =
      typeof req.body?.quantity === "string" ? req.body.quantity.trim() : "";
    const imageUrl =
      typeof req.body?.imageUrl === "string" ? req.body.imageUrl.trim() : "";

    if (!name || !quantity) {
      return res.status(400).json({
        success: false,
        message: "Name and quantity are required",
      });
    }

    const [item] = await db
      .insert(pantryItems)
      .values({
        name,
        quantity,
        imageUrl,
        owner: req.user.id,
      })
      .returning();

    return res.status(201).json({
      success: true,
      item,
      message: "Item added successfully!",
    });
  } catch (error) {
    console.error("Error adding item manually:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to add item",
    });
  }
};

/**
 * GET /api/pantry
 * Get all pantry items belonging to the logged-in user.
 */
export const getPantryItems = async (req, res) => {
  try {
    const items = await db
      .select()
      .from(pantryItems)
      .where(eq(pantryItems.owner, req.user.id))
      .orderBy(desc(pantryItems.createdAt));

    return res.status(200).json({
      success: true,
      items,
    });
  } catch (error) {
    console.error("Error fetching pantry:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to load pantry",
    });
  }
};

/**
 * PATCH /api/pantry/:id
 * Update a pantry item owned by the logged-in user.
 */
export const updatePantryItem = async (req, res) => {
  try {
    const { id } = req.params;
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const quantity =
      typeof req.body?.quantity === "string" ? req.body.quantity.trim() : "";

    if (!name || !quantity) {
      return res.status(400).json({
        success: false,
        message: "Name and quantity are required",
      });
    }

    const [updated] = await db
      .update(pantryItems)
      .set({
        name,
        quantity,
        updatedAt: new Date(),
      })
      .where(and(eq(pantryItems.id, id), eq(pantryItems.owner, req.user.id)))
      .returning();

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Pantry item not found",
      });
    }

    return res.status(200).json({
      success: true,
      item: updated,
      message: "Item updated successfully",
    });
  } catch (error) {
    console.error("Error updating item:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update item",
    });
  }
};

/**
 * DELETE /api/pantry/:id
 * Delete a pantry item owned by the logged-in user.
 */
export const deletePantryItem = async (req, res) => {
  try {
    const { id } = req.params;

    const [deleted] = await db
      .delete(pantryItems)
      .where(and(eq(pantryItems.id, id), eq(pantryItems.owner, req.user.id)))
      .returning();

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Pantry item not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Item removed from pantry",
    });
  } catch (error) {
    console.error("Error deleting item:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to delete item",
    });
  }
};
